/**
 * Bundle portability guard.
 *
 * The client bundle inlines every CSS module through a virtual module id
 * (\0dsh-css:<path>.mjs). That id is echoed verbatim into the bundle's
 * //#region comments and into the sourcemap, so an absolute spelling ships the
 * build machine's directory layout inside a published artifact — same class
 * names, a different file for every checkout. The CSS-module [hash] is derived
 * from the same string, so an absolute filename also makes the generated class
 * names depend on where the repository happens to live.
 *
 * lib/ is committed in this repository, so the artifact itself is the contract:
 * these assertions read the shipped bundle, not the build script.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/** The shipped browser bundle; vitest runs from the package root. */
const bundlePath = resolve(process.cwd(), 'lib/client.js')
const bundle = existsSync(bundlePath) ? readFileSync(bundlePath, 'utf8') : ''

/** Every virtual CSS-module id the bundle inlined. */
const virtualIds = [...bundle.matchAll(/dsh-css:([^"']+?)\.mjs/g)].map((m) => m[1])

/**
 * A Windows drive path (E:\... or E:/...) or a POSIX home directory.
 *
 * The lookbehind and lookahead reject URL schemes: https:// is a letter, a
 * colon and two separators, while a drive root is a letter, a colon and a
 * single separator followed by a path segment.
 */
const ABSOLUTE_PATH = /(?<![A-Za-z0-9+.\-/])[A-Za-z]:[\\/](?![\\/])|\/(?:Users|home)\//g

/** The checkout this spec runs from. */
const CHECKOUT = process.cwd()

describe('client bundle portability', () => {
  it('ships the built bundle', () => {
    expect(existsSync(bundlePath), 'lib/client.js missing — run npm run build').toBe(true)
    expect(bundle.length).toBeGreaterThan(0)
  })

  it('carries no absolute filesystem path from the build machine', () => {
    const hits = [...bundle.matchAll(ABSOLUTE_PATH)].map((m) => m[0])
    expect(hits, 'bundle embeds absolute paths: ' + hits.slice(0, 3).join(', ')).toEqual([])
    expect(bundle.includes(CHECKOUT)).toBe(false)
  })

  it('spells every inlined CSS module as a repository-relative id', () => {
    expect(virtualIds.length).toBeGreaterThan(0)
    for (const id of virtualIds) expect(id.startsWith('src/'), 'non-relative virtual id: ' + id).toBe(true)
  })
})
