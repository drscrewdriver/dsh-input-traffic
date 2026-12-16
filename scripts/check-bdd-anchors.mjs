#!/usr/bin/env node
/**
 * check-bdd-anchors.mjs —— BDD 镜像 / 版本阶梯 / 源码 三面核对门禁（自包含，零依赖）。
 *
 * 用普通脚本而不是测试框架文件：20 个仓的 runner 各不相同（vitest / node --test /
 * 编译式脚本 / 自研 harness），把这条门禁挂成 `npm test` 链上的一个脚本，才能
 * 一套实现处处可跑，且不会被 runner 的收集规则差异悄悄跳过。
 *
 * 四组断言：
 *   1 manifest 与 src 目录 1:1，切片版本号连续、无重复、rc 号唯一；
 *   2 每个镜像存在且结构合法（@bdd-source / @bdd-hash / ≥1 @bdd-anchor / Feature / Scenario）；
 *   3 镜像的 @bdd-source 指向真实存在的 src，且与 manifest 映射一致；
 *   4 bdd/ 下没有 manifest 之外的孤儿镜像。
 *
 *   node scripts/check-bdd-anchors.mjs         全绿退 0；任一断言失败退 1
 */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'bdd-ladder.json');

let failed = 0;
let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok ${passed}. ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`not ok. ${name}\n    ${String(error.message ?? error).split('\n').join('\n    ')}`);
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

if (!existsSync(MANIFEST)) {
  console.error('check-bdd-anchors: scripts/bdd-ladder.json missing');
  process.exit(2);
}
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const slices = manifest.slices ?? [];

const walk = (dir, out) => {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(relative(ROOT, p).split('\\').join('/'));
  }
};

function sourceFiles() {
  const out = [];
  walk(join(ROOT, 'src'), out);
  return out.filter((p) => /\.(ts|tsx|js|mjs)$/.test(p) && !p.endsWith('.d.ts')).sort((a, b) => a.localeCompare(b));
}

const mirrorText = new Map();
function readMirror(mirror) {
  if (!mirrorText.has(mirror)) {
    const path = join(ROOT, mirror);
    if (!existsSync(path)) throw new Error(`missing mirror ${mirror}`);
    mirrorText.set(mirror, readFileSync(path, 'utf8'));
  }
  return mirrorText.get(mirror);
}
const rel = (p) => relative(ROOT, p).split('\\').join('/');

check('manifest 与 src 目录 1:1，且版本号连续无重复', () => {
  const srcs = sourceFiles();
  assert(slices.length > 0, 'manifest has no slices');
  // 1:1 以排序后的集合比较为准：ladder 只追加（新 src 追加新切片），不要求按路径字母序插队。
  const sliceSrcs = slices.map((s) => s.src).sort((a, b) => a.localeCompare(b));
  assert(
    sliceSrcs.join('\n') === srcs.join('\n'),
    `manifest 与 src 清单不是 1:1（manifest ${slices.length} / src ${srcs.length}：缺 ${srcs.filter((s) => !sliceSrcs.includes(s)).join(',') || '无'}；多 ${sliceSrcs.filter((s) => !srcs.includes(s)).join(',') || '无'}）`,
  );
  assert(slices.length === manifest.totalSlices, `totalSlices ${manifest.totalSlices} != ${slices.length}`);
  assert(slices[0].version === manifest.from, `from ${manifest.from} != 首片 ${slices[0].version}`);
  assert(
    slices[slices.length - 1].version === manifest.to,
    `to ${manifest.to} != 末片 ${slices[slices.length - 1].version}`,
  );

  // Patch numbers must step by exactly one except for explicitly skipped versions
  // (a release outside the ladder already consumed the number); no duplicate release or rc numbers.
  const [maj, min, patch] = slices[0].version.split('.').map(Number);
  const skipList = manifest.skippedVersions ?? [];
  const skipped = new Set(skipList);
  assert(skipped.size === skipList.length, 'skippedVersions 含重复版本号');
  for (const version of skipped) {
    const parts = version.split('.').map(Number);
    assert(parts.length === 3 && parts.every(Number.isInteger), `skippedVersions 含非法版本号: ${version}`);
    assert(parts[0] === maj && parts[1] === min, `skippedVersions 跨了小版本: ${version}`);
    assert(parts[2] >= patch, `skippedVersions 早于首片版本: ${version}`);
  }
  const seenVersion = new Set();
  const seenRc = new Set();
  let nextPatch = patch;
  let consumedSkips = 0;
  const advanceOverSkips = () => {
    while (skipped.has(`${maj}.${min}.${nextPatch}`)) {
      nextPatch += 1;
      consumedSkips += 1;
    }
  };
  slices.forEach((slice) => {
    const got = slice.version.split('.').map(Number);
    assert(got[0] === maj && got[1] === min, `切片 ${slice.index} 跨了小版本: ${slice.version}`);
    advanceOverSkips();
    assert(
      got[2] === nextPatch,
      `切片 ${slice.index} 版本号不连续: 期望 ${maj}.${min}.${nextPatch}（跳过 ${[...skipped].join(', ') || '无'}），实际 ${slice.version}`,
    );
    assert(!seenVersion.has(slice.version), `正式版号重复: ${slice.version}`);
    assert(!seenRc.has(slice.rcVersion), `rc 号重复: ${slice.rcVersion}`);
    assert(slice.rcVersion === `${slice.version}-rc.1`, `切片 ${slice.index} 的 rc 号不合规: ${slice.rcVersion}`);
    seenVersion.add(slice.version);
    seenRc.add(slice.rcVersion);
    assert(/^[ABC]$/.test(slice.type ?? ''), `切片 ${slice.index} 的 type 必须是 A/B/C: ${slice.type}`);
    assert(typeof slice.published?.rc === 'boolean' && typeof slice.published?.release === 'boolean',
      `切片 ${slice.index} 缺 published 标记`);
    nextPatch += 1;
  });
  assert(consumedSkips === skipped.size, `skippedVersions 必须落在切片版本区间内: ${[...skipped].join(', ')}`);
});

check('每个镜像存在且结构合法', () => {
  for (const slice of slices) {
    const text = readMirror(slice.mirror);
    assert(/^# @bdd-source: src\/.+$/m.test(text), `${slice.mirror} 缺 @bdd-source`);
    assert(/^# @bdd-anchor: [A-Za-z_$][\w$]*$/m.test(text), `${slice.mirror} 缺 @bdd-anchor`);
    const anchors = text.match(/^# @bdd-anchor: /gm) ?? [];
    assert(anchors.length >= 1 && anchors.length <= 6, `${slice.mirror} 的锚点数应在 1..6`);
    assert(/^# @bdd-hash: [0-9a-f]{12}$/m.test(text), `${slice.mirror} 缺合法 @bdd-hash`);
    assert(/^Feature: .+$/m.test(text), `${slice.mirror} 缺 Feature`);
    assert((text.match(/^  Scenario: /gm) ?? []).length >= 1, `${slice.mirror} 缺 Scenario`);
  }
});

check('镜像的 @bdd-source 指向真实 src 且与 manifest 映射一致', () => {
  for (const slice of slices) {
    const text = readMirror(slice.mirror);
    const m = text.match(/^# @bdd-source: (.+)$/m);
    assert(m, `${slice.mirror} 缺 @bdd-source`);
    const declared = m[1].trim();
    assert(declared === slice.src, `${slice.mirror} 的 @bdd-source (${declared}) 与 manifest (${slice.src}) 不一致`);
    assert(existsSync(join(ROOT, declared)), `${slice.mirror} 的 @bdd-source 指向不存在的文件 ${declared}`);
  }
});

check('bdd/ 下没有 manifest 之外的孤儿镜像', () => {
  const found = [];
  walk(join(ROOT, 'bdd'), found);
  const claimed = new Set(slices.map((s) => s.mirror));
  const orphans = found.filter((p) => p.endsWith('.feature') && !claimed.has(p));
  assert(orphans.length === 0, `发现孤儿镜像: ${orphans.join(', ')}`);
  assert(rel(join(ROOT, 'bdd')).startsWith('bdd'), 'bdd/ 目录不在仓库根下');
});

console.log(`check-bdd-anchors: ${passed} passed, ${failed} failed (${manifest.repo}, ${slices.length} slices)`);
if (failed > 0) process.exit(1);
