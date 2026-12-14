#!/usr/bin/env node
/**
 * test-shadow.mjs —— 「每个 src 至少被一个测试引用」门禁（自包含，零依赖）。
 *
 * 口径：把 src 相对路径（去扩展名）或文件基名出现在任一测试文件文本里，即算被引用。
 * 不做 AST import 分析 —— 零依赖、跨 runner 通用、够硬（文件名写错就红）；
 * 误判（别名/间接引用）用允许清单兜底。
 *
 *   node scripts/test-shadow.mjs            列出未被引用的 src 与统计（退 0）
 *   node scripts/test-shadow.mjs --check    有未引用且不在允许清单 → 退码 1
 *
 * 允许清单 scripts/test-shadow.allow.json：{"allow":[{"file":"src/x.ts","reason":"..."}]}
 * 只放生成物、纯 re-export、纯类型声明；新增条目的理由必须能在仓库里站得住。
 */

import { readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname, relative, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'bdd-ladder.json');
const ALLOW = join(ROOT, 'scripts', 'test-shadow.allow.json');
const CHECK = process.argv.includes('--check');
const SKIP = new Set(['node_modules', '.git', 'dist', 'lib', 'coverage', '.tmp', 'test-dist', 'runtime']);

function die(message) {
  console.error(`test-shadow: ${message}`);
  process.exit(2);
}

if (!existsSync(MANIFEST)) die('scripts/bdd-ladder.json missing');
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const sources = (manifest.slices ?? []).map((s) => s.src);
if (sources.length === 0) die('manifest has no slices');

const testDirs = manifest.testDirs ?? ['test', 'tests'];
const testPattern = new RegExp(manifest.testFilePattern ?? '\\.(test|spec)\\.(ts|tsx|js|mjs|cjs)$');

function collect(dir, out) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) collect(p, out);
    else if (testPattern.test(e.name)) out.push(p);
  }
}

const testFiles = [];
for (const d of testDirs) collect(join(ROOT, d), testFiles);

// A single concatenated haystack is enough: we only ask "does the name appear anywhere".
let haystack = '';
for (const f of testFiles) haystack += `\n${readFileSync(f, 'utf8')}`;
// The anchors test itself names every src; it must not count as coverage.
haystack = haystack.replace(/^# @bdd-source: .*$/gm, '');

const allow = existsSync(ALLOW) ? JSON.parse(readFileSync(ALLOW, 'utf8')).allow ?? [] : [];
const allowSet = new Map(allow.map((a) => [a.file, a.reason ?? '']));

const unreferenced = [];
for (const src of sources) {
  const rel = src.replace(/^src\//, '');
  const stem = rel.replace(/\.[^.]+$/, '');
  const base = basename(rel);
  const baseStem = base.replace(/\.[^.]+$/, '');
  const hit =
    haystack.includes(src) ||
    haystack.includes(rel) ||
    haystack.includes(stem) ||
    (baseStem.length > 3 && new RegExp(`\\b${baseStem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(haystack));
  if (!hit && !allowSet.has(src)) unreferenced.push(src);
}

const staleAllow = [...allowSet.keys()].filter((f) => !sources.includes(f));

console.log(`test-shadow: ${sources.length} src, ${testFiles.length} test files, allowlist ${allowSet.size}`);
for (const src of unreferenced) console.log(`  unreferenced  ${src}`);
for (const f of staleAllow) console.log(`  stale-allow   ${f}`);
for (const [f, reason] of allowSet) console.log(`  allowed       ${f}  (${reason})`);

if (CHECK && (unreferenced.length > 0 || staleAllow.length > 0)) {
  console.error(
    `test-shadow --check: ${unreferenced.length} unreferenced src, ${staleAllow.length} stale allowlist entry(ies)`,
  );
  process.exit(1);
}
if (!CHECK && !existsSync(ALLOW) && unreferenced.length > 0) {
  writeFileSync(ALLOW, `${JSON.stringify({ allow: [] }, null, 2)}\n`, 'utf8');
  console.log(`test-shadow: wrote empty ${relative(ROOT, ALLOW)} for you to fill with justified entries`);
}
console.log(`test-shadow: ok (${unreferenced.length} unreferenced)`);