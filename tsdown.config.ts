/**
 * Independent tsdown preset for the dsh-input-traffic client plugin, mirroring
 * deepseek-harness/packages/client/tsdown.client.ts semantics:
 *
 * - node half: lib/types/index.js -> lib/index.js (ESM, node)
 * - browser half: src/client/index.ts -> lib/client.js (CJS, browser) with the
 *   __ModuleLoader__.load closure-factory banner, inline CSS Modules, and the
 *   platform externals table.
 *
 * The browser bundle is served by dsh-client-modules at
 * /plugins/dsh-input-traffic/client.js; every @deepseek-ai/* value import must
 * be a platform module (external) or an inline-safe wire layer —anything else
 * fails the purity gate below.
 */
import { readFile } from 'node:fs/promises'
import { existsSync, realpathSync } from 'node:fs'
import { basename, dirname, resolve as resolvePath, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { UserConfig } from 'tsdown'
import { transform } from 'lightningcss'

/** Plugin id stamped into the loader handoff and the injected style tags. */
const PLUGIN_ID = 'dsh-input-traffic'

/** The module specifiers the shell shares into the frozen module table. */
const PLATFORM_MODULES = [
  'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-web-react',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-attachment',
  '@deepseek-ai/dsh-client-schema-form',
] as const

/** Externals resolved from the loader module table. */
const CLIENT_EXTERNALS: readonly string[] = [...PLATFORM_MODULES]

/** Wire/type layers a client bundle may inline (no shared runtime identity). */
const INLINE_SAFE = /^@deepseek-ai\/dsh-(host-apiproxy|session|llm|tools|brand)(\/|$)/

/** Vendored framework libraries without cross-plugin runtime identity. */
const VENDORED_LIBRARY = /^@deepseek-ai\/(cosmokit|schemastery)(\/|$)/

/** Generated descriptor/codec contribution with no shared runtime identity. */
const GENERATED_REMOTE = /^@deepseek-ai\/dsh-[a-z0-9]+(?:-[a-z0-9]+)*\/remote$/

/** Virtual-id wrapper keeping module CSS away from tsdown's own css pipeline. */
const CSS_VIRTUAL_PREFIX = '\0dsh-css:'
const CSS_VIRTUAL_SUFFIX = '.mjs'

const REPOSITORY_ROOT = fileURLToPath(new URL('./', import.meta.url))

/** Rebase a physical lib-relative source onto a browser URL mirroring the repository layout. */
function browserSourcePath(source: string, sourcemapPath: string): string {
  if (!source.startsWith('.')) return source
  const physicalSource = resolvePath(dirname(sourcemapPath), source)
  const repositoryPath = relativeToRoot(physicalSource)
  return repositoryPath.startsWith('src/') ? repositoryPath : source
}

function relativeToRoot(physicalSource: string): string {
  const relative = physicalSource.slice(REPOSITORY_ROOT.length).split(sep).join('/')
  return relative
}

const nodeConfig: UserConfig = {
  name: PLUGIN_ID,
  entry: ['lib/types/index.js'],
  outDir: 'lib',
  format: ['esm'],
  platform: 'node',
  target: 'es2024',
  fixedExtension: false,
  dts: false,
  clean: false,
}

const clientConfig: UserConfig = {
  name: `${PLUGIN_ID}/client`,
  entry: { client: 'src/client/index.ts' },
  // Browser bundle lands next to the node half (single lib/ artifact dir).
  outDir: 'lib',
  format: 'cjs',
  platform: 'browser',
  dts: false,
  sourcemap: true,
  clean: false,
  external: [...CLIENT_EXTERNALS],
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
    'import.meta.env.MODE': JSON.stringify(process.env.NODE_ENV ?? 'production'),
    'import.meta.env': JSON.stringify({ MODE: process.env.NODE_ENV ?? 'production' }),
  },
  noExternal: (id: string) => (CLIENT_EXTERNALS.includes(id) ? undefined : true),
  plugins: [{
    name: 'dsh-client-bundle-purity',
    resolveId(source: string) {
      if (!source.startsWith('@deepseek-ai/')) return null
      if (CLIENT_EXTERNALS.includes(source)) return null
      if (VENDORED_LIBRARY.test(source)) return null
      if (INLINE_SAFE.test(source) || GENERATED_REMOTE.test(source)) return null
      throw new Error(
        `client bundle purity: "${source}" is not a platform module, an inline-safe wire layer, `
        + 'or a generated /remote contribution —cross-plugin value imports are forbidden; '
        + 'collaborate through cordis services (type-only imports are erased and never reach this gate)',
      )
    },
  }, {
    name: 'dsh-css-modules-inline',
    resolveId(source: string, importer: string | undefined) {
      if (!source.endsWith('.module.css')) return null
      const raw = importer !== undefined ? sourceAssetPath(source, importer) : source
      // Repository-relative, never absolute: the virtual id is echoed into the
      // bundle's `//#region` comments and into the sourcemap, so an absolute
      // spelling would ship the build machine's directory layout inside a
      // published artifact.
      return CSS_VIRTUAL_PREFIX + relativeToRoot(canonicalPath(raw)) + CSS_VIRTUAL_SUFFIX
    },
    async load(virtualId: string) {
      if (!virtualId.startsWith(CSS_VIRTUAL_PREFIX)) return null
      const fileId = resolvePath(REPOSITORY_ROOT, virtualId.slice(CSS_VIRTUAL_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length))
      this.addWatchFile(fileId)
      const source = await readFile(fileId)
      const { code, exports: cssExports } = transform({
        // Hash the repository-relative spelling: lightningcss derives the CSS
        // module `[hash]` from this string, so an absolute filename would make
        // every generated class depend on where the repo happens to live.
        filename: relativeToRoot(fileId),
        code: source,
        cssModules: { pattern: '[hash]_[local]' },
        minify: true,
      })
      const classMap: Record<string, string> = {}
      // lightningcss hands `exports` back from a Rust hash map whose iteration
      // order is re-seeded per process, so an unsorted emit shuffles these keys
      // on every build — same sources, different bytes. Sorting keeps the bundle
      // byte-stable, which is what lets the package gate compare artifacts at
      // all (dsh-tidy-display's tools/client-build.js does the same).
      const byLocal = (a: [string, { name: string }], b: [string, { name: string }]): number =>
        a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
      for (const [local, exp] of Object.entries(cssExports ?? {}).sort(byLocal)) classMap[local] = exp.name
      return [
        `const css = ${JSON.stringify(code.toString())};`,
        `const tagId = ${JSON.stringify(`${PLUGIN_ID}/${basename(fileId)}`)};`,
        'if (typeof document !== \'undefined\' && document.querySelector(\'style[data-plugin-css=\' + JSON.stringify(tagId) + \']\') === null) {',
        '  const tag = document.createElement(\'style\');',
        `  tag.dataset.plugin = ${JSON.stringify(PLUGIN_ID)};`,
        '  tag.dataset.pluginCss = tagId;',
        '  tag.textContent = css;',
        '  document.head.appendChild(tag);',
        '}',
        `export default ${JSON.stringify(classMap)};`,
      ].join('\n')
    },
  }],
  outputOptions: {
    entryFileNames: 'client.js',
    sourcemapPathTransform: browserSourcePath,
    banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(PLUGIN_ID)}, factory: (require) => {`,
    footer: 'return module.exports; } });',
    intro: 'var module = { exports: {} }; var exports = module.exports;',
  },
}

/** Resolve an emitted JS asset import against its source-tree counterpart. */
function sourceAssetPath(source: string, importer: string): string {
  const emitted = resolvePath(dirname(importer), source)
  if (existsSync(emitted)) return emitted
  const marker = `${sep}lib${sep}types${sep}`
  const boundary = emitted.indexOf(marker)
  if (boundary < 0) return emitted
  return resolvePath(emitted.slice(0, boundary), 'src', emitted.slice(boundary + marker.length))
}

/**
 * Pin a path to its on-disk spelling.
 *
 * Windows hands back the drive letter in whatever case the build was invoked
 * with (`E:\…` vs `e:\…`), and lightningcss derives the `[hash]` of every
 * CSS-module class from the filename it is given — so starting the build from a
 * differently-cased cwd renamed every generated class while changing nothing
 * else. The virtual module id lands in the bundle's `//#region` comments too,
 * so this keeps the artifact byte-identical across invocations, which is the
 * only reason a committed `lib/` can be diffed at all.
 */
function canonicalPath(absolute: string): string {
  try {
    return realpathSync.native(absolute)
  } catch {
    // Unreadable path: the caller's own readFile will surface the real error,
    // and a hash derived from the unresolved spelling is still self-consistent.
    return absolute
  }
}

export default [nodeConfig, clientConfig]
