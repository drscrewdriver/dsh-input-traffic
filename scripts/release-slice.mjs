#!/usr/bin/env node
/**
 * release-slice.mjs —— 单个切片的「rc → 正式」双发循环体（自包含，零依赖）。
 *
 * 一个切片 = 一个 src 文件 = 一个 bdd 镜像 = 两个 npm 版本（<ver>-rc.1 与 <ver>）。
 * 映射真源是 scripts/bdd-ladder.json；本脚本执行一次完整的双发事务：
 *
 *   1. 目标切片：镜像校验（gen-bdd-shadow --check）
 *   2. rc 手：bump <ver>-rc.1 版本载体 → 跑 postVersion（star-version 等）→ build
 *            → CHANGELOG rc 行 → 门禁 → chore(release) commit → tag
 *            → npm view 复核未占用 → npm publish --tag rc
 *   3. 正式手：bump <ver> → postVersion → build → CHANGELOG 正式行 → 门禁（FAST 下免跑）
 *            → chore(release) commit → tag → npm view 复核 → npm publish --tag latest
 *   4. 收口：publish 期间被 prepack 重新构建的产物若有 diff，补一条 chore(build) commit
 *   5. manifest 回写 published 双标记并提交
 *
 *   node scripts/release-slice.mjs --next            下一个未发布切片（默认）
 *   node scripts/release-slice.mjs --index 3         指定切片
 *   node scripts/release-slice.mjs --next --dry-run  本地全跑，但绝不 publish
 *   node scripts/release-slice.mjs --next --skip-gate  跳门禁（只在 dry-run 演练里用）
 *   LADDER_FAST=1                                    正式手复用 rc 手门禁结果（同树）
 *
 * 发布目标固定公共 registry：脚本 preflight 会要求
 * `npm_config_registry=https://registry.npmjs.org`（镜像站是只读代理，直接发会 need auth）。
 * 任意一步失败立即中止且不做「半个版本」；rc 号永不复用，修正进下一切片。
 */

import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'bdd-ladder.json');
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const value = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};

const DRY = has('--dry-run');
const SKIP_GATE = has('--skip-gate');
const FAST = process.env.LADDER_FAST === '1';
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const pkgPath = join(ROOT, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const PKG_NAME = pkg.name;
const REGISTRY = pkg.publishConfig?.registry ?? 'https://registry.npmjs.org';

function die(message) {
  console.error(`\n[release-slice] ABORT: ${message}`);
  process.exit(1);
}

function step(label) {
  console.log(`\n=== ${label}`);
}

const q = (a) => (/[\s()&|<>^"%]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);

function run(cmd, argv, opts = {}) {
  const line = [cmd, ...argv].map(q).join(' ');
  console.log(`$ ${line}`);
  const res = spawnSync(cmd, argv, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status !== 0) {
    if (opts.allowFailure) return res.status;
    die(`command failed (${res.status}): ${line}`);
  }
  return res.status;
}

function capture(cmd, argv) {
  const res = spawnSync(cmd, argv, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' });
  return { status: res.status, out: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim() };
}

function commit(message) {
  const file = join(ROOT, '.git', 'LADDER_COMMIT_MSG');
  writeFileSync(file, `${message}\n`, 'utf8');
  try {
    const res = spawnSync('git', ['commit', '-F', file], {
      cwd: ROOT,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });
    const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
    process.stdout.write(out);
    if (res.status !== 0 && !/nothing to commit|no changes added to commit/i.test(out)) {
      die(`git commit failed (${res.status})`);
    }
  } finally {
    rmSync(file, { force: true });
  }
}

// ---------------------------------------------------------------- selection

const wantIndex = value('--index');
let slice;
if (wantIndex !== undefined) {
  slice = manifest.slices.find((s) => s.index === Number(wantIndex));
  if (!slice) die(`no slice with index ${wantIndex}`);
} else {
  slice = manifest.slices.find((s) => !s.published?.release);
  if (!slice) die('every slice is already released');
}
if (slice.published?.release && !DRY) die(`slice ${slice.index} (${slice.version}) is already released`);

const version = slice.version;
const rcVersion = slice.rcVersion;
const today = new Date().toISOString().slice(0, 10);

console.log(`repo=${manifest.repo} pkg=${PKG_NAME} slice=${slice.index}/${manifest.totalSlices}`);
console.log(`src=${slice.src}  mirror=${slice.mirror}  type=${slice.type}`);
console.log(`rc=${rcVersion}  release=${version}  dryRun=${DRY}  skipGate=${SKIP_GATE} fast=${FAST}`);

// ---------------------------------------------------------------- preflight

step('preflight');
const REQUIRED_REGISTRY = 'https://registry.npmjs.org';
const effectiveRegistry = capture('npm', ['config', 'get', 'registry']).out.trim().replace(/\/+$/, '');
if (!DRY && effectiveRegistry !== REQUIRED_REGISTRY) {
  die(
    `npm registry is ${effectiveRegistry || '(empty)'}, the ladder publishes to ${REQUIRED_REGISTRY}; ` +
      `export npm_config_registry=${REQUIRED_REGISTRY}`,
  );
}
if (DRY) {
  const base = capture('git', ['rev-parse', '--short', 'HEAD']);
  console.log(`dry-run base commit: ${base.out}`);
  console.log(
    'dry-run never publishes; undo with: git reset --hard ' + base.out + ' && git tag -d v' + rcVersion + ' v' + version,
  );
} else {
  const who = capture('npm', ['whoami', '--registry', REGISTRY]);
  if (who.status !== 0) die(`npm whoami failed (not logged in?): ${who.out}`);
  console.log(`npm user: ${who.out}`);
}
const dirty = capture('git', ['status', '--porcelain']);
if (dirty.out !== '') die(`working tree is not clean:\n${dirty.out}`);
const branch = capture('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch.out !== 'main') die(`expected branch main, got ${branch.out}`);

const LOCK = join(ROOT, '.git', 'ladder.lock');
(function acquireLock() {
  if (existsSync(LOCK)) {
    const raw = readFileSync(LOCK, 'utf8').trim();
    const [pid, stamp] = raw.split(' ');
    const age = Date.now() - Number(stamp);
    if (Number.isFinite(age) && age < 3 * 3600_000) {
      die(
        `another release-slice is already running (pid ${pid}, lock age ${Math.round(age / 60_000)}m). ` +
          `If that process is dead, delete ${LOCK} and retry.`,
      );
    }
    console.log(`[lock] stale lock taken over (${raw})`);
  }
  writeFileSync(LOCK, `${process.pid} ${Date.now()}`, 'utf8');
  const release = () => {
    try {
      if (existsSync(LOCK)) rmSync(LOCK, { force: true });
    } catch {
      /* best effort */
    }
  };
  process.on('exit', release);
  process.on('SIGINT', () => {
    release();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    release();
    process.exit(143);
  });
})();

// ---------------------------------------------------------------- helpers

function setVersion(next) {
  const previous = JSON.parse(readFileSync(pkgPath, 'utf8')).version;
  for (const rel of manifest.versionFiles) {
    const file = join(ROOT, rel);
    if (!existsSync(file)) die(`version file missing: ${rel}`);
    if (rel.endsWith('CHANGELOG.md')) continue;
    const text = readFileSync(file, 'utf8');
    const re = /("version"\s*:\s*")([^"]*)(")/;
    if (!re.test(text)) die(`no version field in ${rel}`);
    writeFileSync(file, text.replace(re, (_m, a, _old, c) => `${a}${next}${c}`), 'utf8');
  }
  const p = JSON.parse(readFileSync(pkgPath, 'utf8'));
  if (p.version !== next) die(`package.json version did not take the bump: ${p.version}`);
  console.log(`version -> ${next} in ${manifest.versionFiles.filter((f) => !f.endsWith('CHANGELOG.md')).join(', ')}`);

  // Free-standing version literals (READMEs, a VERSION constant, a RELEASE note):
  // rewrite the previous version string in place. The ladder manifest is never a
  // mention target — its versions are the mapping itself, not a stamp to move.
  if (previous !== next && previous !== '') {
    const pattern = new RegExp(`(?<![\\d.])${previous.replace(/\./g, '\\.')}(?![\\d.])`, 'g');
    const touched = [];
    for (const rel of manifest.versionMentions ?? []) {
      if (rel === 'scripts/bdd-ladder.json') die('versionMentions must not include the ladder manifest');
      const file = join(ROOT, rel);
      if (!existsSync(file)) die(`version mention file missing: ${rel}`);
      const text = readFileSync(file, 'utf8');
      if (!pattern.test(text)) continue;
      pattern.lastIndex = 0;
      writeFileSync(file, text.replace(pattern, next), 'utf8');
      touched.push(rel);
    }
    if (touched.length) console.log(`version mentions ${previous} -> ${next}: ${touched.join(', ')}`);
  }

  // Derived literals (STAR_VERSION) must be rewritten here, not left to prepack:
  // publishing happens after the commit, so a prepack-time rewrite would leave a
  // dirty tree and strand the next slice's cleanliness check.
  for (const cmd of manifest.postVersion ?? []) {
    const [bin, ...rest] = cmd.split(' ');
    run(bin, rest);
  }
}

function changelogHeader(next) {
  const file = join(ROOT, manifest.changelogFile ?? 'CHANGELOG.md');
  const text = readFileSync(file, 'utf8');
  const first = text.match(/^## .+$/m);
  // Preserve the repository's own header style: "## 1.2.3 — 2024-01-01" vs "## 1.2.3 (2024-01-01)".
  if (first && /^## \S+ — /.test(first[0])) return `## ${next} — ${today}`;
  if (first && /^## \S+ \(-/.test(first[0])) return `## ${next} - ${today}`;
  return `## ${next} (${today})`;
}

function changelogLine(next, kind) {
  const file = join(ROOT, manifest.changelogFile ?? 'CHANGELOG.md');
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const header = changelogHeader(next);
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactHeader = new RegExp(`^## ${escapeRe(next)}(?:\\s|$)`);
  if (lines.some((l) => exactHeader.test(l))) {
    console.log(`CHANGELOG already carries ${next}, keeping it`);
    return;
  }
  const bullet =
    kind === 'rc'
      ? `- 预发布：BDD 镜像 \`${slice.mirror}\` 与本切片同 commit；正式版为同构建双发。`
      : `- ${slice.type} 切片：BDD 镜像 \`${slice.mirror}\` 对应 \`${slice.src}\`；本版无额外内容提交。`;
  const block = [header, '', bullet, ''];
  const idx = lines.findIndex((l) => /^## /.test(l));
  const at = idx < 0 ? lines.length : idx;
  lines.splice(at, 0, ...block);
  writeFileSync(file, lines.join('\n'), 'utf8');
  console.log(`CHANGELOG <- ${header}`);
}

function gate(label) {
  if (FAST && label === 'release') {
    console.log('[fast] release-hand gate skipped: the rc hand already gated this tree');
    return;
  }
  if (SKIP_GATE) {
    console.log(`[skip-gate] ${label}`);
    return;
  }
  for (const cmd of manifest.gate) {
    const [bin, ...rest] = cmd.split(' ');
    const status = run(bin, rest, { allowFailure: true });
    if (status !== 0) die(`gate command failed (${status}): ${cmd}`);
  }
}

function buildArtifacts() {
  const cmd = manifest.buildCommand;
  if (!cmd) return;
  const [bin, ...rest] = cmd.split(' ');
  run(bin, rest);
}

function ensureNotPublished(v) {
  const res = capture('npm', ['view', `${PKG_NAME}@${v}`, 'version', '--registry', REGISTRY]);
  if (res.status === 0 && res.out.includes(v)) die(`version already on the registry: ${v}`);
  console.log(`npm view ${PKG_NAME}@${v} -> unoccupied (${res.out.split('\n')[0] || '404'})`);
}

const sleepSync = (ms) => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
};

function waitForVersion(v, { attempts = 40, everyMs = 30_000 } = {}) {
  for (let i = 1; i <= attempts; i += 1) {
    const res = capture('npm', ['view', `${PKG_NAME}@${v}`, 'version', '--registry', REGISTRY]);
    if (res.status === 0 && res.out.includes(v)) {
      console.log(`registry now serves ${PKG_NAME}@${v} (poll ${i}/${attempts})`);
      return;
    }
    console.log(`staged, waiting for ${v} to be promoted (poll ${i}/${attempts}, ${everyMs / 1000}s)`);
    if (i < attempts) sleepSync(everyMs);
  }
  die(
    `${v} never appeared on ${REGISTRY} within ${(attempts * everyMs) / 60_000} min. ` +
      'It may still be in the staging area: do NOT re-run the slice — check npmjs.com, then resume from the manifest.',
  );
}

function publish(tag, { wait = true } = {}) {
  if (DRY) {
    console.log(`[dry-run] would run: npm publish --tag ${tag}  (${PKG_NAME}@${currentVersion()})`);
    return;
  }
  console.log(`$ npm publish --tag ${tag} --registry ${REGISTRY}`);
  const res = spawnSync('npm', ['publish', '--tag', tag, '--registry', REGISTRY], {
    cwd: ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
  process.stdout.write(out);
  if (res.status !== 0 && !/previously (staged|published)|Cannot publish over/i.test(out)) {
    die(`npm publish failed (${res.status})`);
  }
  if (wait) waitForVersion(currentVersion());
  else console.log('publish accepted; promotion is polled separately');
}

function currentVersion() {
  return JSON.parse(readFileSync(pkgPath, 'utf8')).version;
}

/** prepack rebuilds tracked artifacts; fold that diff back into the tree so the next
 *  slice's cleanliness check does not trip. Best effort: a dirty tree is reported. */
function repairBuildArtifacts(label) {
  const status = capture('git', ['status', '--porcelain']);
  if (status.out === '') return;
  console.log(`[build] artifacts rebuilt during ${label} publish; folding them back`);
  run('git', ['add', '-A']);
  commit(`chore(build): sync the artifacts rebuilt by ${label}`);
}

function commitAndTag(next) {
  run('git', ['add', '-A']);
  commit(`chore(release): ${next}`);
  run('git', ['tag', `v${next}`]);
  const head = capture('git', ['rev-parse', '--short', 'HEAD']);
  console.log(`committed + tagged v${next} @ ${head.out}`);
}

// ---------------------------------------------------------------- resume

// An rc already live with the release hand missing: never re-publish the rc, and
// never reuse its number — finish the release hand only.
const RESUME = !DRY && slice.published?.rc === true && slice.published?.release !== true;

if (RESUME) {
  step(`resume: ${rcVersion} is already live, release hand only`);
  const chk = run('node', ['scripts/gen-bdd-shadow.mjs', '--check'], { allowFailure: true });
  if (chk !== 0) die('mirrors drifted before the release hand');
} else {
  step(`rc hand: ${rcVersion}`);
  const wrote = run('node', ['scripts/gen-bdd-shadow.mjs', '--index', String(slice.index)], { allowFailure: true });
  if (wrote !== 0) die('mirror generation for this slice failed');
  const chk = run('node', ['scripts/gen-bdd-shadow.mjs', '--check'], { allowFailure: true });
  if (chk !== 0) die('mirrors drifted: another slice was edited after generation');
  setVersion(rcVersion);
  buildArtifacts();
  changelogLine(rcVersion, 'rc');
  gate('rc');
  ensureNotPublished(rcVersion);
  commitAndTag(rcVersion);
  publish('rc', { wait: !FAST });

  step('record rc');
  const afterRc = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  afterRc.slices.find((s) => s.index === slice.index).published = { rc: true, release: false };
  writeFileSync(MANIFEST, `${JSON.stringify(afterRc, null, 2)}\n`, 'utf8');
  repairBuildArtifacts(`${rcVersion}`);
  run('git', ['add', '-A']);
  commit(`chore(ladder): ${rcVersion} is live on the rc tag`);

  if (!DRY && !FAST) {
    waitForVersion(rcVersion);
    const tags = capture('npm', ['dist-tag', 'ls', PKG_NAME, '--registry', REGISTRY]);
    console.log(tags.out);
  }
}

// ---------------------------------------------------------------- release hand

step(`release hand: ${version}`);
setVersion(version);
buildArtifacts();
changelogLine(version, 'release');
gate('release');
ensureNotPublished(version);
commitAndTag(version);
publish('latest', { wait: !FAST });
repairBuildArtifacts(`${version}`);

// ---------------------------------------------------------------- write-back

step('manifest write-back');
const stored = JSON.parse(readFileSync(MANIFEST, 'utf8'));
stored.slices.find((s) => s.index === slice.index).published = { rc: true, release: true };
writeFileSync(MANIFEST, `${JSON.stringify(stored, null, 2)}\n`, 'utf8');
run('git', ['add', '-A']);
commit(`chore(ladder): mark ${version} published`);

if (FAST && !DRY) console.log('[fast] promotion of both hands is verified by reconcile, not here');
console.log(`\n[release-slice] slice ${slice.index} done: ${rcVersion} + ${version}${DRY ? ' (dry-run: registry untouched)' : ''}`);