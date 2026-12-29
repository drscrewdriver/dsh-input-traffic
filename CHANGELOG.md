# Changelog

## 0.7.49 (2026-12-29)

- 宿主 0.4.0-rc.1：`scripts/hosts.mjs` 枚举追加 `0.4.0-rc.1`，`engines.dsh` 上界 `<0.4.0-0` → `<0.5.0-0`，经 `node scripts/sync-hosts.mjs --write` 下发到 `package.json` peerDependencies 与四份 README（`--check` 0 漂移）。

## 0.7.48 (2026-12-16)

- 宿主 0.3.0-rc.2：`scripts/hosts.mjs` 枚举追加 `0.3.0-rc.2`，经 `node scripts/sync-hosts.mjs --write` 下发到 package.json peerDependencies 与四份 README；校验模式 0 漂移。

## 0.7.46 (2026-12-13)

### 修复：追加输入「进队但看不见」——apply() 被一次可选面探测抛死

**现象**：agent 运行中追加的输入没有队列横条，像是被吞掉；等这一轮结束，它又作为下一条消息冒出来。
宿主侧其实一直在正常入队（会话日志里每次提交都有 `agent/inbox/spliced`，`target` 为 `next-turn`）。

**根因**：0.7.26 为「丢失删除回执不猜」新增的 `queueRowReader(ctx)` 直接读 `ctx.remote`——这个面故意
没有写进 `inject`（per-line 服务写进插件级 inject 会让整条 fiber 在缺它的线上 PENDING）。宿主 ctx 是
带守卫的代理，读未声明的服务不是返回 `undefined`，而是 **抛错**：

```
Error: cannot get property "remote" without inject
    at queueRowReader (client.js)
    at apply (client.js)
```

于是 `apply()` 在注册任何席位之前就中断：dock 不挂、冻结按钮不挂、busyEnter 钉值不生效、字典不注册；
而 CSS Modules 的 `[data-queue-dock]{display:none!important}` 是**模块级**注入的，早已把宿主官方 dock 藏掉。
两边同时消失 = 追加输入进队后没有任何可见载体。

**修复**：可选面探测一律降级为「缺席」——读不到 `remote` 就当该宿主不提供权威行读，歧义删除保持
`QUEUE_REMOVAL_UNCONFIRMED`（保留副本、不猜、不重发），绝不再让一个可选能力把整块 UI 带走。

**回归**：`tests/client-apply.client.spec.tsx` 新增一例，把宿主 ctx 的 `remote` 换成「一读就抛」的
getter，断言 `apply()` 不抛且四个席位（dock / 冻结按钮 / 家族卡 / busyEnter 行）照样注册。把修复回退，
该例立即变红（`cannot get property "remote" without inject`），其余 10 例仍绿。

## 0.7.27 (2026-12-13)

### 修复：一次普通队列操作就把等待区冻住，追加输入进不了队列

**现象**：追加输入进不了等待队列；等待区显示成「已冻结」，或干脆只剩一条冻结横幅，正文区输入回车后也不排队。

**根因**（0.7.26 吸收 PR #11 时引入，三处叠加）：

- `remove()` 复用 `preserve()`，而 `preserve()` 的缺省语义是「只要还有待处理行就算冻结」。于是**每一次**单行操作（改一条、删一条、重发一条、红档打断、拖拽排序）都会把会话置为 frozen，并顺带写下一份 sessionStorage 恢复副本。
- `resendRow` / `rebuildQueue` 的失败臂只把错误抛出去，没有把 `block(port)` 抬起的 composer 锁放回；agent 抢先认领了某一行（`queue-item-not-found`，很常见）就留下一个永久禁用的输入框。
- `apply()` 在挂载时对**每一份**恢复副本无差别重抬 composer 锁，连「空副本」（行全被认领、列表为空）也照抬——而空副本按设计本该是「解冻」。

于是：做一次普通队列操作 → frozen 落盘 → 下次挂载继续 frozen + composer 锁死 → 新输入既不进队列也没有报错。

**修复**：

- `preserve()` 拆开「崩溃保护副本」与「UI 冻结态」两个概念：副本照写（丢了再问宿主，不猜），frozen 只由显式冻结决定。`remove()` 改走 `keep()`，透传当前的 frozen，不再自己造冻结。
- 新增 `releaseUnlessFrozen()`：重发/排序的失败臂在会话确实没被冻结时放回 composer 锁。
- 挂载期重抬 composer 锁的循环去掉：恢复副本只用于「行还在我这儿」，不再替用户锁输入。真正的冻结由冻结按钮的横幅与恢复动作表达。
- 恢复副本的订阅只镜像 frozen 会话——之前它会在任意 unfrozen 写入时把正在事务中的副本删掉，恰好毁掉这份副本存在的意义。
- 空副本（`[]`）不再恢复成 frozen。

**验证**：`tests/queue-transactions.client.spec.tsx` 新增 4 例——成功重发后不冻结且无残留副本、重发失败放回 composer、排序丢行不冻结且不锁输入、空副本不抬冻结；去掉任一处修复，对应断言立即失败。全量 `npm test` 14 文件 / 159 测试通过，`npm run lint` 0 problem，`npm run build` 产物已更新。

## 0.7.26 (2026-12-13)

### 修复：客户端产物不再夹带构建机的绝对路径

`tsdown.config.ts` 把 CSS Modules 的内联虚拟 id 拼成**绝对路径**（`\0dsh-css:E:\…\src\client\x.module.css.mjs`）。
这个 id 会被原样写进 `lib/client.js` 的 `//#region` 注释和 sourcemap，于是每一份发布产物都带着打包机器
的目录布局——同一份源码，换台机器构建就是另一个文件。更要紧的是 lightningcss 用这个文件名派生 CSS Modules
的 `[hash]`，所以生成的类名也随仓库所在位置变化。

改为仓库相对路径（`dsh-css:src/client/x.module.css.mjs`），`load` 时再拼回 `REPOSITORY_ROOT` 解析真实文件，
`transform` 的 `filename` 同样传相对拼写——哈希因此只取决于仓库内位置，与检出目录无关。

`lib/` 在本仓是提交进版本库的，产物本身就是契约，所以新增 `tests/bundle-portability.client.spec.tsx`
直接读 `lib/client.js` 断言：不含 Windows 盘符或 POSIX 家目录形式的绝对路径、不含当前检出目录、
每个内联 CSS 模块 id 都以 `src/` 开头。把 `tsdown.config.ts` 改回绝对路径重跑该 spec，两条断言立即失败。

### 修复：设置钉值写入失败不再静默吞掉

`apply()` 用 `void handle.set(field, value)` 钉住 `ui-conversation` 的 `busyEnter`。写入被宿主拒绝时（例如
版本冲突或只读会话），`void` 把 Promise 连同错误一起丢掉：插件看着像钉住了，宿主还留着自己的值，用户直到
回车行为不对才会发现。

`registerSettingsFaces` 的两条臂（0.1.7+ 的 `configForms`、≤0.1.5 的 `settingsScope`）现在都把拒绝转给
`deps.onError`，`index.ts` 接上 `console.warn` 记一条，与桥轨（`BridgeDocHandle` 的钉值失败）同一处置。
不弹阻断对话框——钉值下次挂载会重试，提示只需要能被看到。

新增 `tests/settings-pin-failure.client.spec.tsx`：两条臂各一例（断言 `onError` 收到原始错误、`onScope` 仍
被调用——写入失败不该让卡失去数据面）、成功时保持安静、`onError` 缺省时不把失败变成未处理的 rejection；
`client-apply` 增一例断言 `apply()` 层面确实浮到了 `console.warn`。去掉任一处 `.catch`，前两条断言立即失败。

### 修复：队列变更改为可恢复事务，插话恢复不再降级成下一轮（吸收 PR #11）

外部作者 `xiaobaifly7` 的 PR #11（`fix/recoverable-queue-transactions`）把「先删后发」改造成可恢复事务。
整体吸收不可行（混入了与本议题无关的两处改动），因此拆成四片分别验证后吸收，两片拒收。

**收 — 事务内核。** 新增 `src/client/queue-transactions.ts`：每一次队列变更都是独立准入，不再是
「删掉再发」的裸序列。

- 删除请求发出**之前**，文本与原 queue id 已写进 freeze store（`queueId` + `removalPending`），
  所以摘队列中途崩溃/断网都留得下消息。
- 只有发送被确认才提交（`pending.shift()`）；失败的保留并抛 `QUEUE_RESUME_PRESERVED`，
  下次恢复从第一条未确认的条目重试。
- `queue-item-not-found` 判为「已被 agent 认领」→ 绝不重放（重放就是重复消息）。
- 删除回执丢失时**不猜**：新增 `src/client/queue-reconciliation.ts` 向宿主核对
  （`session.state()` 优先，未列出则倒序翻 `session.events()`，用 `agent/inbox/spliced` 的
  `start/removedCount/inserted` 做索引位移），核对不出来就保留副本并阻止重发
  （`QUEUE_REMOVAL_UNCONFIRMED`）。
- 同会话互斥（`QUEUE_TRANSACTION_BUSY`）；附件行/重复 id 在**任何**删除前拒绝
  （`QUEUE_NON_TEXT_PRESERVED` / `QUEUE_DUPLICATE_ID`）。
- 恢复副本的持久化改为 `initRecoveryPersistence()`，在 `apply()` 调用一次并带幂等守卫 ——
  不再是模块顶层副作用（双挂载会各持一份、`freezeStore.set` 双写）。

**收 — 冻结/恢复接入。** 冻结按钮与 dock 的 resend / rebuild / clear / reorder 全部改走事务内核；
事务进行中冻结列表的 move/tier/edit/remove 被 `isQueueTransactionActive` 拦住，不再与内核抢同一份列表。

**收 — steer 语义恢复。** 新增 `src/client/rc2-session-port.ts`：safe_point（黄色档）恢复走
`binding(id).session.prompt([...], 'steer')`，不再落到 `conversation.send`（那是排到**下一轮**，
黄色档的「下一步插入」语义会被静默吃掉）。准入失败抛 `STEER_ADMISSION_FAILED:<code>`，不静默降级。

**拒 — 删除官方 dock 隐藏 CSS。** PR 把 `steer-queue-dock.tsx` 里整段 `HIDE_OFFICIAL_QUEUE_CSS`
删掉，并把 `tests/hide-official-dock.client.spec.tsx` 从 4 个断言整体替换成 1 个（要求 style 标签
不存在）。这是对 issue #5 次生缺陷 3 的**反向**修改：`[data-queue-dock]` 主规则一旦缺失，插件 dock
崩溃回落时官方 dock 会重新冒出来，它的逐行「插话发送」与黄色档重复。本版原样保留该段与那 4 个断言。

**拒 — tsdown CSS 虚拟路径改造。** `tsdown.config.ts` 的 `relativeToRoot` 改动修的是「构建产物带
构建机路径」，与队列无关，单独出 PR。

另：`compat.ts` 的 `onError` 与 `window.alert` 提示面同样另开，本版未取。

验证：`npm run lint` 0 问题；`npm test` 12 套件 147 例全绿（基线 108 例，新增 39 例）；
`npm run build` 成功；`node examples/verify-assembly.mjs` 12/12 通过。

## 0.7.24 (2026-12-02)

### 修复：悬停队列行红/黄/绿指示灯时会话界面闪烁（issue #10）

报告环境：dsh-input-traffic 0.7.22 + DSH 0.2.2-rc.5（desktop）。

**根因不是报告者猜的 `pointer-events`**。宿主 `Tooltip.module.css` 的 `.bubble` 早就写了
`pointer-events: none`（仅 `[data-pinned]` 恢复 `auto`），气泡根本抢不走鼠标，所以
「气泡盖住按钮 → mouseleave → 消失 → 再出现」这条循环在当前版本不成立；照建议加
`pointer-events: none` 是一行空补丁。

真因是 `Tooltip` 的 `portal` 默认 `false`：气泡作为 DOM 子节点留在队列行内，而它靠
`position: fixed` + JS 算出的**视口坐标**定位。宿主 composer 栈里
`.uV2eYG_row{container-type:inline-size}`（容器查询会生成 `contain: layout`）与
`.uV2eYG_primary{transform: translateY(-2px)}` 都会使祖先成为 fixed 后代的**包含块**，
视口坐标被二次解释 → 气泡落点错误、每次 show/重算都在错误位置重排重绘 → 表现为界面闪烁。

- 给三档指示灯的 6 个 `Tooltip` 显式传 `portal`（常规队列行 `steer.now/next/later` 与
  冻结区行各 3 处），气泡改挂 `document.body`，走宿主 `createPortal` 通路 —— 与宿主自己
  Toast / 侧栏按钮 Tooltip 的既定做法一致，不新增 DOM 层级、不改宿主依赖、不动 peer 范围。
- 交互语义零变更：文案、`side="bottom"`、`delayMs={500}`、点击 `setTierAt`、`aria-pressed`、
  `aria-label` 全部保持原样；气泡仍 `pointer-events: none`，`z-index` 由 100 变 1100
  （宿主 `.bubble[data-portal]` 既定值）。

真机复验（host-farm 0.2.2-rc.5 格，与报告者同宿主版本）：悬停三档各 5s 采样，气泡
`parentIsBody=true` / `data-portal=true` / `z-index=1100`，坐标恒定不消失；落点回到锚点
正下方 8px（修复前偏到 1412,802，锚点在 1178,628）；窄视口 500x800、深色、
`prefers-reduced-motion` 三档回归均通过；点击切档 `aria-pressed` 仍正常翻转。

> 勘误：0.7.23 的发布提交顺带带入了本修复的第一组（冻结区行）改动，但该版本正文与
> CHANGELOG 均未提及；常规队列行（本 issue 的实际病灶）在 0.7.23 上仍未修复，由本版补齐。

## 0.7.20 (2026-11-26)

**设置卡底栏 Star 快车道：★ 直接打开仓库页（不再只静默收起），隐藏独立成 ×。**

- 新增 `src/client/star-row-copy.ts`（由 `_tools/star-row/sync.mjs` 从 kit 真源生成，禁手改）：GitHub 图标 + owner/repo 链接 ｜ 求星话术 ｜ ★ CTA ｜ × 隐藏。
- **修 S 档旧缺陷**：点 ★ 此前写成 `starDismiss()`，与「别打扰我」合流，仓库页一次都没打开过。现在 ★ 走锚点 click 打开 `REPO_URL`（不写 dismissed），× 才写 `dsh.star.<ns>.dismissed=1` 并收话术与两钮；链接段永留。
- 真源 `STAR:EXTENDED` 段单源维护，A/L 档副本由 sync 整段剥除，已发布 A/L 仓零 diff。
- 文案 10 语按 `documentElement.lang` 前缀自选，不依赖宿主 locale 服务；样式只走 `--dsw-alias-*` 令牌与 `currentColor`，零硬色。
- 契约测试改写：旧断言「点 ★ 只收话术」本身把缺陷锁成了契约，改为「★ 打开仓库页且不写 dismissed / × 才隐藏」。

## 0.7.19 (2026-11-24)

### 修复：撤回后重发的消息同时出现在正文区与队列条（issue #9）

报告人给了一条完整的复现路径：发 `111` → 执行中发 `222` 入队 → 撤回 `111` → 重发 `111`，结果对话正文区有一张 `111` 的消息卡片，底部队列条同时显示「排队 111」。同一条消息在两处状态矛盾，用户无法判断它到底发出去了没有。

**根因**：宿主把一条投稿同时喂给两个渲染器，而两者对这笔账的认定不同。

- 正文区（`ui-chat` 的 `ChatView`）自己画本地提交回声 —— 凡是 `placement !== 'queued'` 的回声它都画；
- 本插件的等待区读 `inbox` 投影（`next-turn` / `next-step`）。

在「回声尚未退休、inbox 行已在」的这段窗口里，一条消息就是两个数据源各画一次。官方 `QueueDock.tsx` 早就解过这个问题：它把 `pendingSubmissions` 里 `placement === 'transcript'` 的 `requestId` 收成一个集合，再用行的 `source.rpcId` 去剔重。本插件**从来没读过 `pendingSubmissions`**（grep 全仓 0 命中，`SessionSnapshot` 镜像只裁了 `sessionId`/`running`/`subagent` 三个字段），所以这条交叉校验一直是缺的 —— 不是回声退休逻辑错了，是从没人做过去重的那一半。

**修法**（`steer-queue-dock.tsx`）：

- 新增纯函数 `isEchoedInChat(row, echoed)`：行是 `source.kind === 'user'` 且 `rpcId` 命中集合时返回 true。判断依据与官方 `QueueDock` 逐字同源。
- 本轮同时覆盖 `next-step`（黄档）：`ChatView` 对 `steering` 回声同样自己画，只修绿档会留下同一个重复的镜像版本。
- **`queued` 回声刻意不参与匹配**：等待区就是它的家，且宿主是把该行收进 `next-turn` **之后**才退休回声 —— 若把它也算进「正文已画」，绿档会先闪一下再消失。
- `pendingSubmissions` 在镜像里声明为**可选**：0.1.0 / 0.1.1 线仍由已删除的 `dsh-client-runtime` 提供该快照，本插件无法对它的字段作断言；读取处 `?? NO_ECHOES` 走模块级常量，既不会因缺字段崩溃，也不会让 `useMemo` 每帧重算。0.1.2-rc.1 起的产物已实测带该字段（tarball 取 `contract/snapshot.d.ts` 核验）。

### 已知未修（宿主侧）

若回声已退休、而 `inbox` 里那条行仍滞留，会出现反向的困惑（队列条有人、正文区没有）。那是宿主派发链的问题，与本轮去重无关，插件侧不做猜测性补偿。

### 门禁

typecheck 干净；vitest 9 文件 **108 passed**（新增 5 条：正文回声隐藏绿档行 / 黄档行、`queued` 回声不隐藏、他人回声不误伤、无回声字段的老宿主行照常显示）；lint 零告警；build 通过，产物核验 `lib/client.js` 内 `pendingSubmissions` 命中 2 处。

## 0.7.18 (2026-11-23)

**兑现「冻结追加」这个从 0.2.10-beta.2 起就写在按钮上的承诺。** 那次提交（`22e8fa8`）把标签改成「冻结追加 / Freeze & append」，commit message 里明写 *Labels only, behaviour unchanged* —— 能力一直没落地。本轮补上，并按用户拍板把口径定为**「冻结入队 / 恢复入队」**（「追加」是 append 的直译，中文不自然）。

### 新增：冻结期可入队新指令（issue #8）

冻结的真实机制是**摘走 + 清空**，不是暂停：`freeze()` 逐条 `updateQueue(id, {kind:'remove'})` 把宿主两个档位清空，driver 见 `inbox.hasPending === false` 回 idle。所以冻结期宿主 `next-turn` 恒为 `[]`，composer 又被 `setComposerBlock` 锁死——两条入队路径都是堵死的。

补的是第三条：dock 冻结列表下方一个插件自有 `<input>`，回车/点按钮走 `pushPending(sid, text, 'queue')` 写进影子队列。宿主侧一个字节都不动，composer 照旧 inert。

- `pushPending` 其实**早已存在**（随 0.2.x「冻结与队列解耦」一起建，`tests/freeze-store.client.spec.tsx` 也一直有单测），但**全仓零调用点**——esbuild 一直把它摇树掉。这也正是 issue 作者说「dist 里 `pushPending` 被 tree-shake，只能直接操作 store」的成因。接上 UI 后自然解决（产物核验：`lib/client.js` 里 `pushPending` 命中数 0 → 2）。
- 落 `tier: 'queue'`：恢复时与冻结前就在绿档的行走同一条 `send()` 路径，行为完全一致。要「抢在队列前面」用既有的 `movePending` 上移，入队本身不承担排序。
- 渲染条件用 `frozen` 而非 `frozen && pending.length > 0`：冻结空队列时 store 保留 `{frozen:true, pending:[]}`，那恰恰是最需要输入框的状态。
- IME 守卫：`!event.nativeEvent.isComposing`，否则中文输入法选词回车会提交半截拼音（与 dock 内既有编辑框同款）。

### 修复：系统 notice 被当成用户插话恢复（D1）

`freeze()` 摘 `next-step` 时用的是**全量**，而 dock 渲染时用 `isHumanSteer` 过滤。宿主往 `next-step` 里混了两类东西——人工插话（`source.kind === 'user'`）和服务/插件注入的上下文（`user-approval` / `policy` / `time-context` / perm-gate 的 block opinion）。

后果链：冻结把 host notice 抄进 `pending` 标 `safe_point` → 恢复时 `sendSteer()` 把它当用户插话重新投递，一条系统提示被伪装成人打的字。

- `freeze-button.tsx`：`steeredIds` 与 `rows` 两处都加 `.filter(isHumanSteer)`。`isHumanSteer` 从 dock 导出，且本文件**本就**从 dock 导入 `textOf`，零新增依赖方向。
- 副作用（已知并接受）：这类 notice 冻结期丢弃。transient 的 `time-context`/`policy` 丢弃合理；`user-approval` 也不保留到恢复后——冻结期本来也处理不了审批。

### 文案

`steer.freeze` / `steer.resume`：冻结追加 → **冻结入队** / 恢复追加 → **恢复入队**；`steer.frozenInput` 由「输入已暂停，恢复后继续」改为「主输入框已暂停，可在下方入队」；新增 `steer.frozenAdd` + `steer.frozenAdd.placeholder`。10 语全量（`en` 起 9 个字典是 `Record<keyof typeof zh, string>`，漏 key 直接编译失败）。

### 门禁

typecheck 干净；vitest 9 文件 103 passed（新增 7 条：store 2 + dock 5 + freeze-button 2 净增）；lint 零告警；build 通过，产物核验 `pushPending` 与 `frozenAdd` 均已进 bundle。

## 0.7.16 (2026-11-18)

issue #5 的三个次生缺陷里，两个在源码上成立且已修；第三个（滞留态无恢复入口）是宿主侧派发链断裂，本轮不碰，见下方说明。

### 修复：删空冻结队列后卡在假冻结态

`freeze-store` 的四个 mutator（`updatePendingAt` / `setTierAt` / `removePendingAt` / `movePending`）都把状态硬编码成 `{ frozen: true, pending: next }`。删掉最后一条 pending 后留下 `{ frozen: true, pending: [] }` —— 徽标永不消失，而新消息照发，纯显示残留。

改为经 `writePending()` 派生：`frozen = cur.frozen && pending.length > 0`。队列空即解冻，非空时 mutator 不得篡改用户显式设的冻结态。`freezeStore.set` 本来就会在「未冻结且空列表」时删掉会话，所以这里只需把标志位算对。

**连带修掉一个镜像缺陷**（报告未提）：composer block 只由 `resume()` 放下。队列被 dock 删空后 store 变成未冻结、横幅消失，但**输入框仍然 inert** —— 看得见的冻结没了、看不见的锁还在。现在 `FreezeButton` 用 `raisedBlock` 记住「这个控件举的 block」，store 报未冻结时自动放下；只清自己举的，不与其它 raiser 抢。

### 修复：官方队列条的隐藏规则在 0.2.2-rc.3 上是空的

`HIDE_OFFICIAL_QUEUE_CSS` 原本只有一条 `[class*="_7yHdaG_dock"]` —— css-module 哈希。实测当前宿主构建里 `_7yHdaG` 出现 **0 次**（同模块已重哈希为 `F07MqG`），规则成空：插件 dock 崩溃回落时官方 `QueueDock` 不再被隐藏，它的逐行「插话发送」与我们黄色档重复。

宿主在 dock 根节点上带了自己的稳定属性 `data-queue-dock=""`（`QueueDock.tsx`：`jsx('div', { className: css.dock, 'data-queue-dock': '' })`），与哈希、locale 都无关。现在以 `[data-queue-dock]` 为主规则，哈希规则保留作老宿主兜底。没有用 aria-label 兜底 —— 官方插话按钮与我们黄色档渲染同一个标签，属性规则会误伤自己（旧注释承诺的那条「第二道网」其实不能用）。

### 修复：冻结态翻转被摘队列的远程往返拖住

`freeze()` 原先先 `await Promise.all(updateQueue(...))` 再写 store。每个 `updateQueue` 都是一次远程往返，整段期间按钮文案与徽标都不变 —— 用户以为没生效、再点一次，这是 #5「盲点两下」的一半。现在先写 store（pending 已在此前算好，提前写不会丢队列），再摘队列。

### 未修：撤回后队列滞留（宿主侧）

#5 的主 bug 根因在宿主：`turn()` 的 abort 分支直接 throw，走不到末尾 `hasPending` 的续转返回；`kick()` 收尾的再武装条件 `wakeRequested` 在正常运行期排队时从未置位。插件侧无法在不改宿主派发链的前提下根治。

报告里已验证的两条缓解路径（滞留后自动冻结 / 滞留后自动重投）都能用，但它们都需要判定「idle + 队列非空 = 滞留」，而这个判据在**宿主正常排空**的瞬间也成立（`running` 由投影驱动，存在跨帧的空窗）。误判的代价是打断一次正常续转 —— 比它要解决的问题更糟。所以本轮不落地，先在 README 记明这一态的恢复动作。

- i18n: add Portuguese (pt-BR) locale — runtime dictionary, package metadata and README/INSTALL/CHANGELOG mirrors.

## 0.7.15 (2026-11-17)

### 修复：0.7.14 的 peer 区间让安装器解不出 rc，包装不上

0.7.14 把六个 `@deepseek-ai/dsh-client-*` / `dsh-session` peer 写成了有界区间 `>=0.1.0-rc.2 <0.3.0-0`。**这个区间匹配不到任何预发布版本**：node-semver 只在「共享边界元组」时才让 prerelease 满足区间，而 `<0.3.0-0` 的边界元组是 `0.3.0`、待匹配版本是 `0.2.x-rc.*`，元组不同即判定不满足。实测：

```js
semver.satisfies('0.2.1-rc.5', '>=0.1.0-rc.2 <0.3.0-0')  // false
semver.satisfies('0.2.2-rc.3', '>=0.1.0-rc.2 <0.3.0-0')  // false
```

宿主当前所有可用版本都是 rc 线，所以 pnpm/npm 在 install 阶段就红（`ETARGET` / `ERR_PNPM_OUTDATED_LOCKFILE`）。0.7.13 的枚举式 peer 是对的，是 0.7.14 回退造成的。

### 修法

- 六个 peer 恢复为**精确枚举**（与 0.7.13 一致，含 `0.2.1-rc.5` / `0.2.2-rc.1`）。枚举表只列已验证过的宿主线，宁可显式多写几项，也不让解析器替我们猜。
- `engines.dsh` **保留有界区间** `>=0.1.0-rc.2 <0.3.0-0` —— 宿主读它时用 `includePrerelease`，只有 npm 解析器需要枚举。两者语义不同，不能一刀切。
- 纯元数据修复，运行时代码零 diff。

## Unreleased

### 修复：注入上下文不再占位等待区

`next-step` 带里混着两类行：人真的插的话（`source.kind === 'user'`，web 控制器会给它盖上 `rpcId`），与服务/插件推给模型的上下文（宿主自己的 `user-approval` / `policy` / `time-context` 通知，以及第三方插件的意见）。旧实现把整个 `next-step` 都当“🟡 插话中”画出来，于是“The approval policy changed from "ask" to "never"”这类系统通知出现在用户的等待区里，还带着编辑 / 重排 / 重发按钮——那是对着不是人写的东西开的操作。现在新增纯函数 `isHumanSteer(row)`，黄色带只画真人插话；没带 `source` 的旧行（本地 fixture、老宿主）照旧可见，不会误伤真队列。上下文本身仍照常进模型。

## 0.7.7 (2026-10-27)

两条外部 issue（feidky）的修复；无宿主兼容面变更，`engines.dsh` 枚举与 peers 保持 0.7.6。

### 修复：多条排队时自动折叠，与用户抢开关（issue #4）

- 多条排队**默认展开**（`listVisible` 仍保留单条直显）：排队信息的价值就是看得见。
- 删除「队列清空 → `setCollapsed(true)`」的自动收回 effect；折叠态只由用户手动决定。
- 持久化键升 v2（`dsh-input-traffic:collapsed:v2`）：v1 的值含自动折叠写入的结果，
  不是用户选择，不能压过新默认值。
- `collapseTouched` latch：未手动点过表头前**不写存储**，避免首帧把默认值物化成决定。

### 修复：红档「打断并输入」在多条排队时投了队首行（issue #3）

- 根因（确定性，非竞态）：宿主唤醒只经 `followup`，而 `followup` 永远追加到 `next-turn`
  尾部（`agent.ts` `inbox.splice(…, Infinity, …)`），唤醒后 driver 按 FIFO 取**队首**。
  旧实现 `cancel → remove(目标) → send(目标)` 让目标落在队尾，被消费的是队首。
  另：`conversation.send()` 的 mode 硬编码为 `queue`，与 `busyEnter` 设置无关。
- 新流程：`cancel`（宿主 park 队列，收敛期不 claim）→ 摘出全部其它行 →
  `send(目标)`（此时唯一，即队首）→ 其余行按原序重投。
- 语义：红档只投入当条；其余行（含黄档插入行）统一降级回绿色等待档——
  被打断的回合不存在「下一个 step」可插入。
- 顺序：`cancel` 提到最前，所有摘取都发生在 park 之后，去掉「摘到一半被消费」的窗口。
- `send(目标)` 失败时仍恢复其余排队行（try/finally），不吞队列；
  `queue-item-not-found` 视为已被宿主取走，该行不重投（避免重复投递）。

### 限制：附件行仍锁红档

- 重投只有 `send(text)` 一条通道：`file` 块的 `receiptId` 一次性、无反向解析；
  图片需 `readAttachment` 回读字节（未实现）。
- 因此待处理行含非文本内容时**整队**红档禁用（不只那一条），文案改为队列口径（9 语）。
- 根治需宿主提供队列位置操作（`move` / `prepend`），届时红档与重排的附件锁可一并解除。

0.7.6: host enumeration addendum for DSH 0.2.1-rc.3 (declaration-only bump; contract plane zero diff).

## 0.7.5 (2026-10-18)

- hosts: 追加 0.2.1-rc.2 声明面枚举（34/34 @deepseek-ai/* 宿主 peer 逐包 npm 实测 rc.2 在版；本插件不触 ctx.web provider 与 conversation.input.model.label 槽，代码零改动，纯元数据发版；农场 rc.2 格挂账待命）

所有重要变更与 bug 修复记录于此。版本遵循语义化版本（`dsh plugin --profile web add dsh-input-traffic` 安装）。

## 0.7.3 — 2026-10-08

### 新增：settings 数据桥（T20-b，perm-gate 5260fe6 泛化形移植）

- 老线（≤0.1.5）上 client settings 句柄永不 resolve（settingsScope 死路），家族卡
  降级「设置服务不可用」、busyEnter 钉值静默失效。node 半区从 no-op 转正：loader
  `inject=['webServer']` + `settings` 子注入挂活引用，暴露
  `/api/ui-conversation/settings/{describe,mutate}`；client 半区 BridgeDocHandle
  双轨（原生句柄优先、桥兜底），钉值在原生缺席时由桥首拉 ready 后补发一次。
  前提实证：0.1.0 宿主 settings 服务全款具备 describe/mutate/redactSecrets 面，
  最老线无需兜底。五格验收：四条桥线卡片真数据、0.1.7 原生无回归、桥写回落盘。
- 顺修 family-card 条件 hook（useSyncExternalStore 无条件调用；降级快照走模块级
  常量）。

### 0.7.1 / 0.7.2 未单独发版（tgz 直铺五格），随本版一并进 npm

- 0.7.0：15rc 枚举单版本线（六 peer × 15 rc 全存在），latest + 四线 tag 收敛（已发）。
- 0.7.1：`dsh-family.tab` 注册提顶层 + scopeRef 活引用（≤0.1.5 家族节贡献卡缺席修复）。
- 0.7.2：settings waist 回调按 cordis 契约从 scope 对象按名读服务（裸服务调用 =
  每代 TypeError、纤维暗死，busyEnter 钉值因此从未生效）。

## 0.5.5 — 2026-09-30

### 修复：队列行改读 inbox 投影（真实宿主渲染修复，实测 0.1.7-rc.2）

- 真实宿主的排队行不在会话快照上：组件改从 useProjection('inbox') 读取（next-turn=排队/绿档，next-step=插话/黄档），与官方 QueueDock 同源。此前读取的 s.queue 为类型镜像自造字段，行渲染必崩并回退官方队列。
- queueMutable 与官方判定对齐：continuable 子代理上下文同样可操作（此前整块操作按钮会在子代理会话中消失）。
- 移除真机上失效的「打回输入框」按钮（setDraft 为未文档化面）；黄色档位是唯一插话入口。
- 行文本改由 content 块派生（textOf，对齐官方 textOf/previewOf），修复行预览空白。
- 三色档位圆点固定字面量配色：自定义皮肤（如 ui-skin-maid-atelier）重定义 warn 别名 token 会把黄点洗成不可见。
- CSS 压制官方 QueueDock 容器（仅崩溃回退态的可见性兜底）；修复 verify-assembly 陈旧断言（settingsScope → configForms）。
## 0.5.4 — 2026-09-29

### 修复：0.1.7 线 devDeps 基线对齐 + dock 图标渲染崩溃

- devDeps 三处陈旧钉版拉平到 0.1.7 线：`client-ui-primitives ^0.0.1-rc.1`（`^0.0.x` 永远装不到 0.1.x）、`client-store` / `util-workspace-path ^0.1.2-alpha.2`（预发布解析规则卡死）→ 全部 `^0.1.7-rc.1`（实装 rc.2）。
- 源码跟进 primitives `*16`/`*14` 图标导出改名（0.1.7-rc.1 起只剩 `*Medium`/`*Regular` 族）：8 处改用 `*Medium`。
- **此版本替换已发布 0.5.3 的坏 tarball**：0.5.3 的 bundle 外部引用了 primitives 0.1.7 中不存在的图标导出名，在真实 0.1.7 宿主上 dock 渲染即崩——陈旧 devDeps 钉版把它掩盖成构建期假绿。
- 测试环境加固：宿主专属路径桩化 + micromark/mdast 栈显式 devDep + `react-dom` 钉 18（5 套件 59 用例全部真实执行）。

## 0.4.1 — 2026-09-20

### 修复：等待队列尾部按钮被「调整对话宽度」把手抢走点击

- **现象**：队列卡片「取消并清空」与三档规划按钮（绿/黄/红）落在对话栏右侧的全高宽度把手（`div.wSkVaW_widthHandle[data-side="right"]`）覆盖范围内，点击被把手解释为拖拽，按钮无法操作。
- **根因**：把手位于 `.body`（`position: absolute`、`z-index: 8`），而 composer 座位 `.composerSeat` 是 `z-index: 7` 的层叠上下文；本插件的 `.dock` 原为 `width: 100%`（铺满 composer 栈），比输入卡片宽约 32px，尾部控件因此伸进把手的命中带。作为层叠上下文内的后代，dock 无法用 `z-index` 越出撤销层级，只能从几何上让位。
- **修复**：`.dock` 收敛到官方 `QueueDock` 同款卡片列——按「两侧 clearance + 两侧 dock inset」从栈宽扣除、上限为 composer 卡片宽减去 dock inners、`margin: 0 auto` 居中、inset 以 `padding` 返还，使面板仍与输入卡片对齐；并额外用 `min()` 叠加顶层 `--dsh-chat-content-width` 上限，让面板右缘距把手内缘稳定留出 24px 安全带（窄栏下该把手宽度为 0，`min()` 自动回落为卡片列宽）。离线 Chrome 几何探针：对齐场景把手到面板间距 24.5px → 48.5px，位移 16px 的错位场景 8.5px → 32.5px，四个按钮 `elementFromPoint` 命中自身。

## Unreleased

### 变更：仅支持 DSH 0.1.5+，compat/0.1.5 线（0.2.12-beta.1）

- **`engines.dsh` 收窄为 `>=0.1.5-alpha.1 <0.2.0-0`**：0.1.5 引入 Session V3（surface node）、dockkit Sidebar 重写与 Lexical composer。核查确认本插件依赖的三个 slot 锚点（`conversation.input.dock` / `conversation.input.right` / `settings.general.item`）在 0.1.5 全部保留，`session.updateQueue` / `prompt` / `cancel` remote 无破坏记录，因此**代码零结构改动**，仅收窄支持分段。DSH 0.1.2/0.1.3 用户请留在 main 线（0.2.11-beta.1）。
- **全部 `@deepseek-ai/*` peer 区间同步收窄**到 `>=0.1.5-alpha.1 <0.2.0-0`（`@deepseek-ai/cordis` 保持 `^4.0.1`）。
- **类型契约锚点**：`src/types/contracts.d.ts` 的镜像锚点已于 2026-09-11 对照 `dsh-v0.1.5-rc.2` 验证，本版仅把头部 supported segment 更新为 0.1.5 分段。
- **注释现代化**：`src/client/index.ts` 与 `freeze-button.tsx` 中 0.1.1/0.1.2 双版本历史注释改写为 0.1.5 现状（含 0.1.5 新增相邻 slot `conversation.composer.dock` / `conversation.input.left` 说明）。无行为变更。
- **README 新增「0.1.5 已知回归」节**（宿主侧，非插件 bug）：fork 继承排队 prompt（#6314/#6197）、Lexical composer IME（#6231/#6052）、阻塞等待期间 steer 无法抢占（#6030）、升级后 client combo 缓存陈旧需强制刷新（#5999/#6374）。
- ⚠️ **无实机验证声明**：本版在无 DSH 0.1.5 实机环境下发布（lint/test/build/assembly 通过 + 文档契约静态核对），`input.for(actx)` / `blocks.set` / dock 注入 props 三个未文档化面待实机回归（清单见仓库 checklist.md）。

### 破坏性：仅支持 DSH 0.1.2+，完成 `dsh-client-runtime` 移除替换（0.2.11-beta.1）

- **`engines.dsh` 收窄为 `>=0.1.2-alpha.1 <0.2.0-0`**：`@deepseek-ai/dsh-client-runtime` 在 0.1.2-alpha.1 被整体删除（commit `be531688f3`），该版本即为本插件的硬分段点。旧版线（≤0.2.10-beta.2）继续服务 DSH 0.1.0/0.1.1。
- **`ClientContext` / `SessionId` 改由真实归属包提供**：`src/client/index.ts` 改为 `import type { Context as ClientContext } from '@deepseek-ai/cordis'` 与 `import type { SessionId } from '@deepseek-ai/dsh-session/types'`，与官方客户端插件一致。
- **契约拆除 `dsh-client-runtime` 镜像**：`src/types/contracts.d.ts` 删除 `declare module '@deepseek-ai/dsh-client-runtime/client'`；`QueuedMessage` / `SessionSnapshot` / `ISessions` 迁回 `@deepseek-ai/dsh-api-session-controller/client`，`SnapshotSelectorHook` 迁回 `@deepseek-ai/dsh-client-store`。
- **新增 `src/types/cordis-augment.d.ts`**：把 `slots` / `sessions` / `locale` / `settingsScope` / `conversation` 声明到 cordis `Context`（官方客户端插件的做法），替代已删除的 `ClientContext`；`ctx.get<IConversation>('conversation')` 相应改为 `ctx.get('conversation')`，因为真实 cordis `get` 由 `Context[K]` 决定返回类型。
- **`SettingsScopeSnapshot` 补齐 `base` / `user` / `revision`**，`SettingsScopeFace.bind` 增加可选 `decode`。
- **新增 `@deepseek-ai/dsh-session` peerDependency**；其余 `@deepseek-ai/dsh-client-*` peer 区间同步收窄到 `>=0.1.2-alpha.1 <0.2.0-0`。

### 变更：冻结按钮文案与 session-guard 的分工说明

- **按钮文案**：`steer.freeze` →「冻结追加」（Freeze & append / 凍結して追加 / 동결 후 추가），
  `steer.resume` →「恢复追加」（Resume & append / 再開して追加 / 재개 후 추가）——与 session-guard 新增的
  「暂停会话 / 继续会话」按钮并列，避免两个「恢复」混淆。只改文案，行为不变。
- **职责边界**（README 新增小节）：本插件只负责「排」——决定用户输入进 `next-step` 还是 `next-turn`、
  什么档位、何时被消费（`updateQueue(steer|remove|edit)` / `send` / `cancel`）；session-guard 只负责「停」——
  `agent/pre-step` step 门、回合级暂停、请求级 hold。`next-step` 的物理含义是「与工具返回同级的下一步
  （同一 turn 内）」，`next-turn` 才是新回合。

### 新增：DSH 双版本兼容（0.1.1-rc.2 / 0.1.2-rc.1）

- **单一产物，运行时自适应**：同一份 `lib/client.js` 在两个版本都能加载，无版本号字符串分支。
- **冻结按钮改读会话标准件**：`conversation.input.right` 在 0.1.2 起不再传 `InputZone` owner（`InputBar.tsx:466` 传 `{}`），原先读 `session.queue` 会在该版本直接抛错。现改为 `useSession(s => s.queue)`——`useSession` / `sessionId` 在两版 `SessionStandardProps` 中均存在。
- **本地契约收紧到两版交集**：`src/types/contracts.d.ts` 的 `conversation.input.right` 去掉 `owner`，`InputZone` 只声明被消费的 `input.draft`；再引入版本专属 owner 会直接 `tsc` 报错。
- **元数据**：`engines.dsh` 收窄为 `>=0.1.0-rc.7 <0.2.0-0`；`peerDependencies` 移除 `@deepseek-ai/dsh-client-runtime`（0.1.2 已改名 `dsh-client-store`，本插件运行时不依赖它）。

### 修复：等待队列被其他条目插到输入卡片之间

- **现象**：`dsh-perm-gate` 的审批提示条出现在等待队列与输入卡片之间。
- **根因**：list 型 slot 的显示位置只由 `order` 决定（`scoped-slots.tsx` 把 shadowing 胜者按 `order` 排序），`priority` 只决定同 `id` 单元格的胜者。队列条沿用官方 `order: 20`，因此排在提示条的 `30` 之前。
- **修复**：保持 `priority: -1`（赢得官方 `queue` 单元格），`order` 提到 `QUEUE_DOCK_ORDER = 1000`，排在 `conversation.input.dock` 带内所有已知条目之后，紧贴输入卡片。DSH 无 "last" 语义，第三方注册更大 `order` 仍可能插入（README 已注明该前提）。

## 0.2.8 — 2026-08-24

### 新增：日夜模式自动适配

- 队列框（等待区 dock）与冻结按钮的配色从自绘 `--ds-color-*`（dsh 中不存在该 token）改为引用 dsh 官方语义 token（`--dsw-alias-*`：bg-layer / border-l / label / interactive-bg-hover / state-success|warn|error-primary）。
- 效果：系统深色模式或 dsh 暗色主题（`body[data-ds-dark-theme]`）下自动切换为**深灰底 + 白色反色字**，三档色使用官方暗色适配值（对比度由 dsh 保证）；白天外观保持不变。
- 纯 CSS token 映射，零 JS 改动、无新增设置项。

## 0.2.6 — 2026-08-19

### Bug 修复：拖拽启动兼容（部分浏览器无法拖动）

- **现象**：部分浏览器（引擎要求 `setData` 才启动 HTML5 拖拽）中，队列行无法拖动排序。
- **根因**：`dragStart` 只设置了 `effectAllowed='move'`，未调用 `dataTransfer.setData()`。
- **修复**：正常队列行与冻结队列行的 `dragStart` 均补齐 `setData('text/plain', index)`。

## 0.2.5 — 2026-08-19

### Bug 修复：冻结队列无法拖动排序

- **现象**：冻结时队列行只能靠上移/下移按钮排序，拖拽无效。
- **根因**：冻结列表 `li` 未挂 `draggable` 与 drag 事件（拖拽只实现了正常队列行，冻结行遗漏）。
- **修复**：冻结行补齐 `draggable` + `dragStart/dragOver/drop/dragEnd`，drop 调用 `movePending(from, to)`，并加拖拽虚位提示。

## 0.2.4 — 2026-08-19

### Bug 修复：冻结时队列被锁定（顺序/内容/插入模式全不可改）

- **现象**：冻结状态下队列"不让改"——上移/下移、编辑、删除、红/黄/绿插入档位全部失效。
- **根因**：冻结列表只读渲染（无操作按钮）；残留的正常队列行按钮带 `disabled={frozen}`。
- **修复**（冻结与队列完全解耦）：
  - 冻结队列每行提供与未冻结一致的编辑（行内 textarea）/ 删除 / 上移 / 下移；
  - 冻结队列每行提供**红/黄/绿插入档位**按钮（设定恢复时的预定档位，`setTierAt`）；
  - 冻结行编辑用 `frozen:${i}` id，避开正常队列的 stale 清理；
  - 恢复（resume）按每条预定档位执行：红色档位先 `cancel()` 再发送（打断），黄/绿按序唤醒。

## 0.2.3 — 2026-08-19

### Bug 修复：冻结时等待队列被隐藏

- **现象**：冻结后等待队列消失，用户无法查看/修改已冻结的消息。
- **根因**：冻结实现把队列消息逐条 `remove` 到插件 store（driver 无 pending 自然停止），dock 渲染条件 `queue.length === 0 && !running` 触发 `return null`。
- **修复**：
  - 渲染条件增加 `!frozen`（冻结时 dock 保持挂载）；
  - 冻结列表从 freeze-store 的 `pending` 渲染（横幅 + 每行「已冻结」标记）；
  - freeze-store 增加可变操作：`pushPending` / `updatePendingAt` / `removePendingAt` / `movePending`。

## 0.2.2 — 2026-08-19

### 新增：清空确认的显式取消按钮

- 冻结队列保持可见（横幅），清空两步确认增加「取消清空」按钮（点击还原，另 3 秒超时自动还原）。

## 0.2.1 — 2026-08-18

### 新增：清空两步确认

- 首次点击「取消并清空」出现红色「确认清空？」，再点执行；避免误触清空整个等待区。

## 0.2.0 — 2026-08-18

### 新增（借鉴 dsh-queue-plus）

- **拖拽排序**：队列行直接拖动调整顺序（原生 HTML5 DnD，零运行时依赖）；箭头按钮键盘兜底保留。
- **排序并发保护**：重建期间某条消息已被 agent 认领（`queue-item-not-found`）→ 立即中止且不重发，提示「队列已变化，本次排序已取消」，绝不排乱变化中的队列。
- **折叠状态记忆**：等待区收起/展开状态持久化到 localStorage，跨会话保持。
- **清空两步确认**（见 0.2.1）。

### 工程化

- **描述更新**：package.json / GitHub repo / npm 描述加入 queue / drag-to-reorder / interject / batch clear。
- **TDD + Lint**：ESLint flat config（`eslint.config.mjs`，typescript-eslint + react-hooks）；`npm run tdd`（vitest watch）；`npm run verify` 一体化门禁（lint + test + build + 12 项装配断言）；README 双语「开发（TDD + Lint）」章节。
- 测试 32 → 43 项。
