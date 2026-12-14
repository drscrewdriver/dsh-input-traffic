#!/usr/bin/env node
/**
 * gen-bdd-shadow.mjs —— BDD 镜像生成器 + 版本阶梯真源维护（自包含，零依赖）。
 *
 * 唯一映射真源是 scripts/bdd-ladder.json：1 个 src 文件 = 1 个镜像 = 1 个版本切片。
 * 镜像内容全部由源码派生，因此幂等：同样的源码 + 同样的 manifest → 同样的字节。
 *
 *   node scripts/gen-bdd-shadow.mjs --init [--base 0.1.25]  扫 src 首次写出 manifest
 *   node scripts/gen-bdd-shadow.mjs --write                 写全部镜像
 *   node scripts/gen-bdd-shadow.mjs --check                 只比对；漂移/缺/多 退码 1
 *   node scripts/gen-bdd-shadow.mjs --index 3               只处理第 3 个切片
 *   node scripts/gen-bdd-shadow.mjs --src src/client/fold.ts  只处理一个文件
 *   node scripts/gen-bdd-shadow.mjs --orphans               只列出 manifest 之外的镜像
 *
 * 镜像格式（Gherkin；锚点用 `#` 注释，供 bdd-anchors 核对测试正则解析）：
 *   # @bdd-source: src/a.ts   必须是存在的 src 文件
 *   # @bdd-anchor: <symbol>   ≥1 个，取自源码的实际导出面（最多 6 个）
 *   # @bdd-hash: <sha256/12>  源码指纹；STAR_VERSION 字面量先归一化再算，
 *                             避免 prebuild 每次发版改写该字面量导致镜像逐片漂移。
 *
 * 镜像不带版本行：切片 ↔ 版本映射只存在 manifest（764 个镜像若带版本行，
 * 1528 次发布就要重写 764 次）。
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'bdd-ladder.json');
const SRC = join(ROOT, 'src');

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const CHECK = has('--check');
const INIT = has('--init');
const ORPHANS = has('--orphans');
const WRITE = has('--write') || (!CHECK && !INIT && !ORPHANS);
const SCAN_EXT = new Set(['.ts', '.tsx', '.js', '.mjs']);

function die(message) {
  console.error(`gen-bdd-shadow: ${message}`);
  process.exit(2);
}

/* ------------------------------------------------------------------ scanning */

function listSources() {
  const out = [];
  (function walk(dir, depth) {
    if (depth > 8) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (SCAN_EXT.has(extname(e.name)) && !e.name.endsWith('.d.ts')) out.push(p);
    }
  })(SRC, 0);
  return out.map((p) => relative(ROOT, p).split('\\').join('/')).sort((a, b) => a.localeCompare(b));
}

/* ------------------------------------------------------------------- derived */

const VERSION_LITERAL = /(STAR_VERSION\s*=\s*)(['"])[^'"]*\2/g;

/** Normalize build-stamped literals so a version bump never invalidates a mirror. */
function normalize(text) {
  return text.replace(VERSION_LITERAL, (_m, head, q) => `${head}${q}<version>${q}`);
}

const ANCHOR_PATTERNS = [
  /^\s*export\s+(?:declare\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+(?:declare\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+(?:declare\s+)?(?:interface|type|enum)\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)/,
  /^\s*export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)/,
  /^\s*module\.exports\s*=\s*\{/, // handled below as a block, kept for readability
];

function extractAnchors(text) {
  const found = [];
  const seen = new Set();
  const push = (name) => {
    if (name && /^[A-Za-z_$][\w$]*$/.test(name) && !seen.has(name)) {
      seen.add(name);
      found.push(name);
    }
  };
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;

    // export { a, b as c } / export type { X }
    const reexport = line.match(/^\s*export\s+(?:type\s+)?\{([^}]*)\}/);
    if (reexport) {
      for (const part of reexport[1].split(',')) push(part.trim().split(/\s+as\s+/).pop());
      continue;
    }
    // module.exports = { a, b }  /  exports.a = ...
    const cjs = line.match(/^\s*module\.exports\s*=\s*\{([^}]*)\}/);
    if (cjs) {
      for (const part of cjs[1].split(',')) push(part.trim().split(/\s*:\s*/)[0].split(/\s+/).pop());
      continue;
    }
    const esm = line.match(/^\s*exports\.([A-Za-z_$][\w$]*)\s*=/);
    if (esm) {
      push(esm[1]);
      continue;
    }
    for (const re of ANCHOR_PATTERNS) {
      const m = line.match(re);
      if (m && m[1]) {
        push(m[1]);
        break;
      }
    }
  }
  if (found.length === 0) found.push('module');
  return found.slice(0, 6);
}

function mirrorOf(src) {
  return `bdd/${src.replace(/^src\//, '').replace(/\.[^.]+$/, '')}.feature`;
}

function featureName(src) {
  return src.replace(/^src\//, '').replace(/\.[^.]+$/, '');
}

function render(slice) {
  const srcPath = join(ROOT, slice.src);
  if (!existsSync(srcPath)) die(`missing source for slice ${slice.index}: ${slice.src}`);
  const text = readFileSync(srcPath, 'utf8');
  const anchors = extractAnchors(text);
  const hash = createHash('sha256').update(normalize(text)).digest('hex').slice(0, 12);
  const name = featureName(slice.src);
  const anchorList = anchors.map((a) => `\`${a}\``).join('、');
  const lines = [
    `# @bdd-source: ${slice.src}`,
    ...anchors.map((a) => `# @bdd-anchor: ${a}`),
    `# @bdd-hash: ${hash}`,
    '',
    `Feature: ${name}`,
    `  作为本仓维护者`,
    `  我需要 ${slice.src} 的对外行为被规格化描述`,
    `  以便版本切片发布时复核该文件的外部契约是否被无意破坏`,
    '',
    `  Scenario: 【现状】${name} 的导出面与锚点一致`,
    `    Given 源码文件 "${slice.src}" 存在于当前工作树`,
    `    And 其导出面包含 ${anchorList}`,
    `    When 运行本仓门禁测试（含 bdd-anchors 核对）`,
    `    Then 镜像 ${slice.mirror} 的锚点与源码导出一一对应`,
    '',
    `  Scenario: 【现状】${name} 的外部契约未被无意破坏`,
    `    Given 镜像指纹对应源码内容（STAR_VERSION 字面量归一化后计算）`,
    `    When 该文件所属版本切片发布`,
    `    Then 镜像随同一 commit 进入发布物，且 bdd-anchors 门禁保持全绿`,
    '',
  ];
  return { content: lines.join('\n'), hash, anchors };
}

/* -------------------------------------------------------------------- --init */

function bumpPatch(version, n) {
  const parts = version.split('.').map(Number);
  if (parts.length !== 3 || parts.some((x) => !Number.isFinite(x))) die(`bad version ${version}`);
  return `${parts[0]}.${parts[1]}.${parts[2] + n}`;
}

function initManifest() {
  if (existsSync(MANIFEST)) die('scripts/bdd-ladder.json already exists; edit it by hand instead of --init');
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const base = flag('--base') ?? pkg.version;
  const sources = listSources();
  if (sources.length === 0) die('no sources under src/');
  const slices = sources.map((src, i) => {
    const version = bumpPatch(base, i + 1);
    return {
      index: i + 1,
      src,
      mirror: mirrorOf(src),
      version,
      rcVersion: `${version}-rc.1`,
      type: 'B',
      published: { rc: false, release: false },
    };
  });
  const manifest = {
    $schema: 'bdd-shadow/2',
    $comment:
      'Ordered one-src-file-per-version ladder. Single source of truth for the BDD mirror <-> npm release mapping. Generated by scripts/gen-bdd-shadow.mjs --init; only `type` and `published` are ever hand-edited (plus a skip note on a version collision).',
    repo: pkg.name,
    package: pkg.name,
    baseVersion: base,
    from: slices[0].version,
    to: slices[slices.length - 1].version,
    totalSlices: slices.length,
    versionFiles: ['package.json', 'CHANGELOG.md'],
    postVersion: existsSync(join(ROOT, 'scripts', 'star-version.mjs')) ? ['node scripts/star-version.mjs'] : [],
    gate: ['npm run typecheck', 'npm test'],
    buildCommand: 'npm run build',
    changelogFile: 'CHANGELOG.md',
    testDirs: ['tests'],
    slices,
  };
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`gen-bdd-shadow: wrote ${MANIFEST} (${slices.length} slices, ${slices[0].version} .. ${slices[slices.length - 1].version})`);
}

/* --------------------------------------------------------------------- main */

if (INIT) {
  initManifest();
  process.exit(0);
}
if (!existsSync(MANIFEST)) die('scripts/bdd-ladder.json missing (run --init first)');

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const slices = manifest.slices ?? [];
if (slices.length === 0) die('manifest has no slices');

const wantIndex = flag('--index');
const wantSrc = flag('--src');

function selectTargets() {
  if (wantIndex !== undefined) {
    const slice = slices.find((s) => s.index === Number(wantIndex));
    if (!slice) die(`no slice with index ${wantIndex}`);
    return [slice];
  }
  if (wantSrc !== undefined) {
    const norm = wantSrc.replace(/\\/g, '/');
    const slice = slices.find((s) => s.src === norm);
    if (!slice) die(`no slice for src ${norm}`);
    return [slice];
  }
  return slices;
}

const targets = ORPHANS ? [] : selectTargets();
let written = 0;
let unchanged = 0;
let drift = 0;

for (const slice of targets) {
  const target = join(ROOT, slice.mirror);
  const { content } = render(slice);
  const existing = existsSync(target) ? readFileSync(target, 'utf8') : null;
  if (existing === content) {
    unchanged += 1;
    continue;
  }
  if (CHECK) {
    drift += 1;
    console.log(`${existing === null ? 'missing' : 'stale'} ${slice.mirror}`);
    continue;
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, 'utf8');
  written += 1;
  console.log(`${existing === null ? 'created' : 'updated'} ${slice.mirror}`);
}

// Orphan mirrors: files under bdd/ that the manifest does not claim.
const manifestMirrors = new Set(slices.map((s) => s.mirror));
const orphans = [];
(function walk(dir) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.feature')) {
      const rel = relative(ROOT, p).split('\\').join('/');
      if (!manifestMirrors.has(rel)) orphans.push(rel);
    }
  }
})(join(ROOT, 'bdd'));

if (ORPHANS) {
  for (const o of orphans) console.log(`orphan ${o}`);
  console.log(`gen-bdd-shadow: ${orphans.length} orphan mirror(s)`);
  process.exit(orphans.length ? 1 : 0);
}

// src files declared in the manifest must exist (anchor gate relies on it).
for (const slice of slices) {
  if (!existsSync(join(ROOT, slice.src))) console.error(`gen-bdd-shadow: manifest names a missing source: ${slice.src}`);
}

if (CHECK) {
  if (orphans.length) {
    for (const o of orphans) console.error(`orphan ${o}`);
  }
  if (drift > 0 || orphans.length > 0) {
    console.error(
      `gen-bdd-shadow --check: ${drift} mirror(s) out of date, ${orphans.length} orphan(s), ${unchanged} up to date`,
    );
    process.exit(1);
  }
  console.log(`gen-bdd-shadow --check: ${unchanged} mirror(s) up to date (${manifest.repo})`);
} else {
  console.log(
    `gen-bdd-shadow: ${written} written, ${unchanged} unchanged, ${orphans.length} orphan(s) (${manifest.repo})`,
  );
}