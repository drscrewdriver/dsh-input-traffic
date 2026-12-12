# 変更履歴

`dsh-input-traffic` の主な変更とバグ修正を記録します。バージョンはセマンティックバージョニングに従います（`dsh plugin --profile web add dsh-input-traffic` でインストール）。

- [English changelog](./CHANGELOG.md)
- [日本語 changelog](./CHANGELOG.ja.md)
- [한국어 changelog](./CHANGELOG.ko.md)
- [Português changelog](./CHANGELOG.pt.md)

## 0.7.26 (2026-12-13)

### 修正: クライアント成果物にビルドマシンの絶対パスが混入しないようにした

`tsdown.config.ts` は CSS Modules のインライン仮想 ID を**絶対パス**で組み立てていました
（`\0dsh-css:E:\…\src\client\x.module.css.mjs`）。この ID は `lib/client.js` の `//#region` コメントと
sourcemap にそのまま書き出されるため、公開される成果物がビルドマシンのディレクトリ構成を抱えたままになります。
同じソースでも、別のマシンでビルドすれば別のファイルになるということです。さらに lightningcss はこの
ファイル名から CSS Modules の `[hash]` を導出するため、生成されるクラス名もリポジトリの場所に依存していました。

リポジトリ相対のパス（`dsh-css:src/client/x.module.css.mjs`）に変更し、`load` で `REPOSITORY_ROOT` と
結合して実ファイルを解決、`transform` の `filename` にも相対表記を渡します。ハッシュはリポジトリ内の位置だけで
決まり、チェックアウト先に依存しません。

本リポジトリでは `lib/` もバージョン管理下にあり、成果物そのものが契約です。そこで
`tests/bundle-portability.client.spec.tsx` を追加し、`lib/client.js` を直接読んで、Windows のドライブ文字や
POSIX のホームディレクトリ形式の絶対パスを含まないこと、現在のチェックアウト先を含まないこと、インライン化
された CSS モジュール ID がすべて `src/` で始まることを検証します。`tsdown.config.ts` を絶対パスに戻して
再実行すると、この 2 つのアサーションはただちに失敗します。

### 修正: 設定の固定値の書き込み失敗を握り潰さないようにした

`apply()` は `void handle.set(field, value)` で `ui-conversation` の `busyEnter` を固定していました。書き込みが
ホストに拒否されても（バージョン競合や読み取り専用セッションなど）、`void` が Promise ごとエラーを捨ててしまい、
プラグインは固定できたように見える一方でホストは自前の値を保持し続けます。ユーザーが Enter の挙動の違いに
気づくまで分かりません。

`registerSettingsFaces` の二つの腕（0.1.7+ の `configForms`、≤0.1.5 の `settingsScope`）はどちらも拒否を
`deps.onError` へ渡すようにし、`index.ts` が `console.warn` で一件記録します。ブリッジ経路
（`BridgeDocHandle` の固定失敗）と同じ扱いです。ブロックするダイアログは出しません。固定は次回マウントで
再試行されるので、通知は見えれば十分です。

`tests/settings-pin-failure.client.spec.tsx` を追加：二つの腕それぞれ一例（`onError` が元のエラーを受け取ること、
`onScope` が依然呼ばれること——書き込み失敗でカードがデータ面を失ってはいけない）、成功時は沈黙、`onError`
未指定でも失敗が未処理の rejection にならないこと。`client-apply` には `apply()` の層で `console.warn` まで
届くことを確かめる一例を追加しました。どちらかの `.catch` を外すと、最初の二つのアサーションは即座に失敗します。

### 修正: キューの変更を復元可能なトランザクションに変更し、割り込みの復元が次ターンへ降格しないようにした（PR #11 の取り込み）

外部作者 `xiaobaifly7` の PR #11（`fix/recoverable-queue-transactions`）は「先に削除してから送信」を
復元可能なトランザクションへ作り替えていました。丸ごとの取り込みは不可（本題と無関係な変更が混在）のため、
四つの断片に分けて個別に検証してから取り込み、二つは却下しました。

**採用 — トランザクション中核。** `src/client/queue-transactions.ts` を新設。

- 削除要求を出す**前に**、本文と元の queue id を freeze store へ書き込みます（`queueId` + `removalPending`）。
- 送信が確認できたときだけコミットし（`pending.shift()`）、失敗した分は保持して `QUEUE_RESUME_PRESERVED`。
- `queue-item-not-found` は「エージェントが引き取り済み」と判定し、再送しません（重複になるため）。
- 削除の応答が失われた場合は推測せず、`src/client/queue-reconciliation.ts` でホストに照会します
  （`session.state()` 優先、無ければ `session.events()` を逆順に辿り `agent/inbox/spliced` の
  `start/removedCount/inserted` で位置を補正）。確認できなければ複製を保持し再送を止めます
  （`QUEUE_REMOVAL_UNCONFIRMED`）。
- 同一セッションは同時実行不可（`QUEUE_TRANSACTION_BUSY`）。添付行・重複 id は削除前に拒否。
- 復元コピーの永続化は `initRecoveryPersistence()` に移し、`apply()` で一度だけ呼びます
  （モジュール読み込み時の副作用を廃止）。

**採用 — 凍結/復元の接続。** 凍結ボタンと dock の resend / rebuild / clear / reorder を中核経由に変更。
トランザクション中は凍結リストの move/tier/edit/remove を `isQueueTransactionActive` で遮断します。

**採用 — steer セマンティクスの復元。** `src/client/rc2-session-port.ts` を新設し、safe_point（黄）の
復元は `binding(id).session.prompt([...], 'steer')` を通します。`conversation.send` は**次ターン**への
キューイングであり、黄の「次のステップへ挿入」という意図が黙って失われていました。

**却下 — 公式 dock の非表示 CSS 削除。** PR は `HIDE_OFFICIAL_QUEUE_CSS` を丸ごと削除し、
`tests/hide-official-dock.client.spec.tsx` を 4 アサーションから 1 つへ置き換えていました。これは
issue #5 の二次不具合 3 への逆行です（本版ではそのまま保持）。

**却下 — tsdown の CSS 仮想パス変更。** ビルド成果物にビルド機のパスが残る問題の修正であり、キューとは
無関係のため別 PR とします。`compat.ts` の `onError` / `window.alert` も同様に別扱いです。

検証: `npm run lint` 0 件、`npm test` 12 スイート 147 例すべて成功（基準 108 例、+39 例）、
`npm run build` 成功、`node examples/verify-assembly.mjs` 12/12 通過。

## 0.5.5 — 2026-09-30

### 修正: キュー行を inbox プロジェクションから読むよう修正（実機 0.1.7-rc.2 で検証）

- 実ホストではキュー行がセッションスナップショットに存在しないため、useProjection('inbox') から読むよう修正（公式 QueueDock と同一）。従来の鏡像フィールド参照は実機で必ずクラッシュし、公式キューへフォールバックしていた。
- 損壊した「入力へ戻す」ボタンを削除（黄ティアが挿入の唯一の入口）。ティア色をリテラル値に固定（スキンのトークン再定義で黄色が不可視になる問題）。

## 0.5.4 — 2026-09-29

### 修正：0.1.7 ライン devDeps 基線の整合 + dock アイコン描画クラッシュ

- 古い devDeps 3 件を 0.1.7 ラインに引き上げ：`client-ui-primitives ^0.0.1-rc.1`（`^0.0.x` は 0.1.x に到達不能）、`client-store` / `util-workspace-path ^0.1.2-alpha.2`（プレリリース解決の滞留）→ すべて `^0.1.7-rc.1`（実装 rc.2）。
- ソース側も primitives の `*16`/`*14` アイコン export 改名（0.1.7-rc.1 から `*Medium`/`*Regular` 系のみ）に追従：8 か所を `*Medium` に変更。
- **本バージョンは公開済み 0.5.3 の壊れた tarball を置き換える**：0.5.3 の bundle は primitives 0.1.7 に存在しないアイコン export を外部参照しており、実 0.1.7 ホストで dock 描画が即クラッシュする——陳腐な devDeps ピンがビルド時の偽装グリーンに隠していた。
- テスト環境の堅牢化：ホスト専用パスのスタブ + micromark/mdast スタックの明示 devDep + `react-dom` を 18 にピン（5 スイート 59 ケースすべて実実行）。

## 0.2.8 — 2026-08-24

### 追加：日夜モード自動適応

- キュー枠（待機エリア dock）と凍結ボタンの配色を手描き `--dsw-alias-*`（dsh 公式セマンティックトークン）に変更。
- 効果：システムダークモードや dsh ダークテーマ（`body[data-ds-dark-theme]`）で自動的に**ダークグレー背景＋白文字反転**に切替。設定不要。

## 0.2.6 — 2026-08-19

### バグ修正：ドラッグ開始の互換性（一部ブラウザでドラッグ不可）

- **現象**：一部ブラウザでキュー行をドラッグできない。
- **原因**：`dragStart` に `effectAllowed='move'` のみ設定、`dataTransfer.setData()` 未呼び出し。
- **修正**：通常キュー行と凍結キュー行の `dragStart` に `setData('text/plain', index)` を追加。

## 0.2.5 — 2026-08-19

### バグ修正：凍結キューのドラッグ並べ替え不可

- **現象**：凍結時にキュー行は上へ/下へボタンのみで並べ替え可能、ドラッグ無効。
- **原因**：凍結リスト `li` に `draggable` と drag イベント未設定。
- **修正**：凍結行に `draggable` + `dragStart/dragOver/drop/dragEnd` を追加。

## 0.2.4 — 2026-08-19

### バグ修正：凍結時にキューがロックされる（順序/内容/挿入モード全て変更不可）

- **現象**：凍結状態でキューの編集・削除・上へ/下へ・赤/黄/緑全部無効。
- **原因**：凍結リストは読み取り専用レンダリング（操作ボタンなし）。
- **修正**（凍結とキューの完全疎結合）：
  - 凍結キュー各行に通常時と同等の編集/削除/上へ/下へを提供；
  - 凍結キュー各行に**赤/黄/緑挿入段階**ボタンを提供；
  - 恢復時に各条の予定段階で実行（赤段階は `cancel()` 後送信）。

## 0.2.3 — 2026-08-19

### バグ修正：凍結時に待機キューが非表示

- **現象**：凍結後、待機キューが消失し、凍結されたメッセージの閲覧・修正が不可。
- **原因**：凍結実装がキューメッセージを `remove` で store に移動、dock レンダリング条件が `return null` に。
- **修正**：
  - レンダリング条件に `!frozen` を追加；
  - 凍結リストを freeze-store の `pending` からレンダリング；
  - freeze-store に可変操作を追加。

## 0.2.2 — 2026-08-19

### 追加：清空確認の明示的キャンセルボタン

- 凍結キューの清空 2 段階確認に「キャンセル」ボタンを追加（3 秒超時で自動還元）。

## 0.2.1 — 2026-08-18

### 追加：清空 2 段階確認

- 「取り消して全消去」初回クリックで赤「確認清空？」を表示、再クリックで実行。誤触による全消去を防止。

## 0.2.0 — 2026-08-18

### 追加（dsh-queue-plus から借用）

- **ドラッグ並べ替え**：キュー行を直接ドラッグして順序調整（ネイティブ HTML5 DnD、ランタイム依存なし）。
- **並べ替え並行保護**：再構築中にメッセージがエージェントに取得済みの場合、即座に中止し再送信なし。
- **折りたたみ状態記憶**：待機エリアの収縮状態を localStorage に永続化。
- **清空 2 段階確認**（0.2.1 参照）。

### エンジニアリング

- **TDD + Lint**：ESLint flat config、`npm run tdd`（vitest watch）、`npm run verify` 一体化ゲート。
- テスト 32 → 43 項目。
