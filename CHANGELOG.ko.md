# 변경 기록

`dsh-input-traffic`의 주요 변경 사항과 버그 수정을 기록합니다. 버전은 시맨틱 버저닝을 따릅니다(`dsh plugin --profile web add dsh-input-traffic`로 설치).

- [English changelog](./CHANGELOG.md)
- [日本語 changelog](./CHANGELOG.ja.md)
- [한국어 changelog](./CHANGELOG.ko.md)
- [Português changelog](./CHANGELOG.pt.md)

## 0.7.26 (2026-12-13)

### 수정: 클라이언트 산출물에 빌드 머신의 절대 경로가 섞이지 않도록 수정

`tsdown.config.ts`는 CSS Modules 인라인 가상 ID를 **절대 경로**로 만들었습니다
(`\0dsh-css:E:\…\src\client\x.module.css.mjs`). 이 ID는 `lib/client.js`의 `//#region` 주석과 sourcemap에
그대로 기록되므로, 배포되는 산출물이 빌드 머신의 디렉터리 구조를 그대로 담게 됩니다. 같은 소스라도 다른
머신에서 빌드하면 다른 파일이 되는 셈입니다. 더욱이 lightningcss는 이 파일명에서 CSS Modules `[hash]`를
도출하므로 생성되는 클래스 이름도 저장소 위치에 따라 달라졌습니다.

저장소 상대 경로(`dsh-css:src/client/x.module.css.mjs`)로 바꾸고, `load`에서 `REPOSITORY_ROOT`와 결합해
실제 파일을 해석하며, `transform`의 `filename`에도 상대 표기를 넘깁니다. 해시는 저장소 내 위치로만 결정되고
체크아웃 경로와 무관해집니다.

이 저장소는 `lib/`도 버전 관리 대상이라 산출물 자체가 계약입니다. 그래서
`tests/bundle-portability.client.spec.tsx`를 추가해 `lib/client.js`를 직접 읽어, Windows 드라이브 문자나
POSIX 홈 디렉터리 형태의 절대 경로가 없고, 현재 체크아웃 경로가 없으며, 인라인된 CSS 모듈 ID가 모두
`src/`로 시작하는지 검증합니다. `tsdown.config.ts`를 절대 경로로 되돌리고 다시 실행하면 이 두 단언은
즉시 실패합니다.

### 수정: 설정 고정값 쓰기 실패를 조용히 삼키지 않도록 수정

`apply()`는 `void handle.set(field, value)`로 `ui-conversation`의 `busyEnter`를 고정했습니다. 쓰기가 호스트에
거부되어도(버전 충돌이나 읽기 전용 세션 등) `void`가 Promise와 함께 오류를 버려, 플러그인은 고정된 것처럼
보이지만 호스트는 자체 값을 그대로 유지합니다. 사용자가 Enter 동작이 다르다는 걸 알아차릴 때까지 드러나지
않습니다.

`registerSettingsFaces`의 두 갈래(0.1.7+의 `configForms`, ≤0.1.5의 `settingsScope`)가 이제 거부를
`deps.onError`로 넘기고, `index.ts`가 `console.warn`으로 한 줄 기록합니다. 브리지 경로(`BridgeDocHandle`의
고정 실패)와 같은 처리입니다. 차단 대화상자는 띄우지 않습니다. 고정은 다음 마운트에서 재시도되므로 알림은
보이기만 하면 충분합니다.

`tests/settings-pin-failure.client.spec.tsx`를 추가했습니다: 두 갈래 각각 한 예(`onError`가 원래 오류를 받는지,
`onScope`가 여전히 호출되는지—쓰기 실패로 카드가 데이터면을 잃으면 안 됨), 성공 시 침묵, `onError`가 없어도
실패가 처리되지 않은 rejection이 되지 않는지. `client-apply`에는 `apply()` 층에서 `console.warn`까지 도달하는지
확인하는 예를 추가했습니다. 어느 쪽 `.catch`든 제거하면 처음 두 단언이 즉시 실패합니다.

### 수정: 큐 변경을 복구 가능한 트랜잭션으로 전환, 끼어들기 복원이 다음 턴으로 격하되지 않도록 수정 (PR #11 반영)

외부 기여자 `xiaobaifly7`의 PR #11(`fix/recoverable-queue-transactions`)은 "먼저 삭제 후 전송"을
복구 가능한 트랜잭션으로 바꿉니다. 전체 반영은 불가(무관한 변경 혼입)하여 네 조각으로 나눠 각각 검증한 뒤
반영했고, 두 조각은 거부했습니다.

**반영 — 트랜잭션 코어.** `src/client/queue-transactions.ts` 신설.

- 삭제 요청을 보내기 **전에** 본문과 원래 queue id를 freeze store에 기록합니다(`queueId` + `removalPending`).
- 전송이 확인된 경우에만 커밋하며(`pending.shift()`), 실패한 항목은 보존하고 `QUEUE_RESUME_PRESERVED`.
- `queue-item-not-found`는 "에이전트가 이미 인수"로 판정하여 재전송하지 않습니다(중복 방지).
- 삭제 응답이 유실되면 추측하지 않고 `src/client/queue-reconciliation.ts`로 호스트에 확인합니다
  (`session.state()` 우선, 없으면 `session.events()`를 역순으로 훑어 `agent/inbox/spliced`의
  `start/removedCount/inserted`로 위치 보정). 확인 불가 시 복제본을 보존하고 재전송을 차단합니다
  (`QUEUE_REMOVAL_UNCONFIRMED`).
- 동일 세션 동시 실행 금지(`QUEUE_TRANSACTION_BUSY`). 첨부 행/중복 id는 삭제 전에 거부.
- 복구 복제본 영속화는 `initRecoveryPersistence()`로 옮겨 `apply()`에서 한 번만 호출합니다.

**반영 — 동결/복원 연결.** 동결 버튼과 dock의 resend / rebuild / clear / reorder를 코어 경유로 변경.
트랜잭션 중에는 동결 목록의 move/tier/edit/remove를 `isQueueTransactionActive`로 차단합니다.

**반영 — steer 의미 복원.** `src/client/rc2-session-port.ts` 신설. safe_point(노랑) 복원은
`binding(id).session.prompt([...], 'steer')`를 사용합니다. `conversation.send`는 **다음 턴** 대기열이라
"다음 단계에 삽입" 의도가 조용히 사라졌습니다.

**거부 — 공식 dock 숨김 CSS 삭제.** PR은 `HIDE_OFFICIAL_QUEUE_CSS`를 통째로 지우고
`tests/hide-official-dock.client.spec.tsx`를 4개 단언에서 1개로 바꿨습니다. issue #5의 2차 결함 3에
대한 역행이므로 본 버전은 그대로 유지합니다.

**거부 — tsdown CSS 가상 경로 변경.** 빌드 산출물에 빌드 머신 경로가 남는 문제를 고치는 변경으로,
큐와 무관하므로 별도 PR로 분리합니다. `compat.ts`의 `onError` / `window.alert`도 마찬가지입니다.

검증: `npm run lint` 0건, `npm test` 12개 스위트 147개 전부 통과(기준 108개, +39개),
`npm run build` 성공, `node examples/verify-assembly.mjs` 12/12 통과.

## 0.5.5 — 2026-09-30

### 修正: キュー行を inbox プロジェクションから読むよう修正（実機 0.1.7-rc.2 で検証）

- 実ホストではキュー行がセッションスナップショットに存在しないため、useProjection('inbox') から読むよう修正（公式 QueueDock と同一）。従来の鏡像フィールド参照は実機で必ずクラッシュし、公式キューへフォールバックしていた。
- 損壊した「入力へ戻す」ボタンを削除（黄ティアが挿入の唯一の入口）。ティア色をリテラル値に固定（スキンのトークン再定義で黄色が不可視になる問題）。

## 0.5.4 — 2026-09-29

### 수정: 0.1.7 라인 devDeps 기준 정렬 + dock 아이콘 렌더링 크래시

- 낡은 devDeps 3건을 0.1.7 라인으로 정렬: `client-ui-primitives ^0.0.1-rc.1`(`^0.0.x`는 0.1.x에 도달 불가), `client-store` / `util-workspace-path ^0.1.2-alpha.2`(프리릴리스 해석 정체) → 모두 `^0.1.7-rc.1`(실설치 rc.2).
- 소스도 primitives의 `*16`/`*14` 아이콘 export 개명(0.1.7-rc.1부터 `*Medium`/`*Regular` 계열만 존재)에 맞춰 8곳을 `*Medium`으로 변경.
- **이 버전은 게시된 0.5.3의 깨진 tarball을 대체합니다**: 0.5.3의 bundle은 primitives 0.1.7에 존재하지 않는 아이콘 export를 외부 참조하여, 실 0.1.7 호스트에서 dock 렌더링이 즉시 크래시——낡은 devDeps 고정이 빌드 시점의 가짜 그린으로 가려져 있었습니다.
- 테스트 환경 강화: 호스트 전용 경로 스텁 + micromark/mdast 스택 명시 devDep + `react-dom` 18 고정(5 스위트 59 케이스 모두 실실행).

## 0.2.8 — 2026-08-24

### 추가: 주야 모드 자동 적응

- 대기열 프레임(대기 영역 dock)과 동결 버튼의 색상을 dsh 공식 시맨틱 토큰(`--dsw-alias-*`)으로 변경.
- 효과: 시스템 다크모드 또는 dsh 다크 테마(`body[data-ds-dark-theme]`)에서 자동으로 **다크그레이 배경 + 흰색 반전 텍스트**로 전환. 설정 불필요.

## 0.2.6 — 2026-08-19

### 버그 수정: 드래그 시작 호환성(일부 브라우저에서 드래그 불가)

- **현상**: 일부 브라우저에서 대기열 행을 드래그할 수 없음.
- **원인**: `dragStart`에 `effectAllowed='move'`만 설정, `dataTransfer.setData()` 미호출.
- ** 수정**: 일반 대기열 행과 동결 대기열 행의 `dragStart`에 `setData('text/plain', index)` 추가.

## 0.2.5 — 2026-08-19

### 버그 수정: 동결 대기열 드래그 재정렬 불가

- **현상**: 동결 시 대기열 행은 위로/아래로 버튼으로만 재정렬 가능, 드래그 무효.
- **원인**: 동결 리스트 `li`에 `draggable`과 drag 이벤트 미설정.
- **수정**: 동결 행에 `draggable` + `dragStart/dragOver/drop/dragEnd` 추가.

## 0.2.4 — 2026-08-19

### 버그 수정: 동결 시 대기열 잠금(순서/내용/삽입 모드 모두 변경 불가)

- **현상**: 동결 상태에서 대기열 편집·삭제·위로/아래로·빨간/노란/초록 모두 비활성.
- **원인**: 동결 리스트는 읽기 전용 렌더링(작업 버튼 없음).
- **수정**(동결과 대기열 완전 분리):
  - 동결 대기열 각 행에 일반 시와 동등한 편집/삭제/위로/아래로 제공;
  - 동결 대기열 각 행에 **빨간/노란/초록 삽입 단계** 버튼 제공;
  - 재개 시 각 항목의 예정된 단계로 실행(빨간 단계는 `cancel()` 후 전송).

## 0.2.3 — 2026-08-19

### 버그 수정: 동결 시 대기열 숨겨짐

- **현상**: 동결 후 대기열이 사라져 동결된 메시지를 확인/수정할 수 없음.
- **원인**: 동결 구현이 큐 메시지를 `remove`로 store에 이동, dock 렌더링 조건이 `return null`触发.
- **수정**:
  - 렌더링 조건에 `!frozen` 추가(동결 시 dock 유지);
  - 동결 리스트를 freeze-store의 `pending`에서 렌더링;
  - freeze-store에 가변 조작 추가.

## 0.2.2 — 2026-08-19

### 추가: 전체 지우기 확인의 명시적 취소 버튼

- 동결 대기열 전체 지우기 2단계 확인에 "취소" 버튼 추가(3초 초과 시 자동 복원).

## 0.2.1 — 2026-08-18

### 추가: 전체 지우기 2단계 확인

- "취소 후 전체 지우기" 첫 번째 클릭 시 빨간색 "확인 지우기?" 표시, 재클릭 시 실행. 의도치 않은 전체 지우기 방지.

## 0.2.0 — 2026-08-18

### 추가(dsh-queue-plus에서 차용)

- **드래그 재정렬**: 대기열 행을 직접 드래그하여 순서 조정(네이티브 HTML5 DnD, 런타임 의존 없음).
- **재정렬 동시성 보호**: 재구성 중 메시지가 에이전트에 이미 가져간 경우 즉시 중止, 재전송 없음.
- **접기 상태 기억**: 대기영역 수축 상태를 localStorage에 영속화.
- **전체 지우기 2단계 확인**(0.2.1 참조).

### 엔지니어링

- **TDD + Lint**: ESLint flat config, `npm run tdd`(vitest watch), `npm run verify` 통합 게이트.
- 테스트 32 → 43항목.
