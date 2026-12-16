/**
 * dsh-input-traffic —browser half.
 *
 * The whole takeover lives here:
 * 1. registers the `steer` dictionaries;
 * 2. pins `ui-conversation.busyEnter` to `queue` (plain Enter = green later)
 *    so the hidden official row cannot leak a stale queue/steer preference;
 * 3. shadows the official queue dock (`conversation.input.dock` cell id
 *    `queue`, priority -1) with the three-tier planning strip;
 * 4. shadows the official busy-Enter settings row (`settings.general.item`
 *    cell id `composer-enter`, priority -1) with a null render.
 *
 * ORDERING (why the dock registers at QUEUE_DOCK_ORDER instead of the
 * official dock's 20): a list slot's DISPLAY position is decided by `order`
 * alone — `ui-renderer/src/client/scoped-slots.tsx` maps the shadowing
 * winners to rows and then sorts them by `order` — while `priority` only
 * decides which entry wins a shared cell id. Keeping the official 20
 * therefore left the strip above any later contributor (dsh-perm-gate's
 * notice registers order 30), which pushed that notice between the queue
 * strip and the composer card. A deliberately high order keeps the strip
 * adjacent to the card; priority stays -1 so the cell takeover still holds.
 * Known `conversation.input.dock` contributors (tarball-verified across every
 * released host 0.1.5-rc.1 → 0.2.0-rc.2; the official registration never
 * changed): official `queue` 20, `todo` 0, `dsh-perm-gate.notice` 30,
 * `dsh-brief-sidebar` shadows the `todo` cell (priority -1),
 * `dsh-tidy-display-entry` 0 (order omitted). No host version ever registered
 * a `goal` entry here — earlier comments citing one were wrong. Adjacent
 * slots (`conversation.composer.dock`, `conversation.input.left`) are
 * separate bands — a third party registering a larger `order` inside THIS
 * slot could still land below us.
 *
 * All @deepseek-ai/* imports are type-only: collaboration happens through
 * cordis services and slot registration only (client bundle purity).
 */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { NS, dictionaries } from './locales.ts'
import { SteerQueueDock, showOfficialQueueDock } from './steer-queue-dock.tsx'
import type { SteerQueueDockInjected } from './steer-queue-dock.tsx'
import { FreezeButton } from './freeze-button.tsx'
import { InputTrafficFamilyCard } from './family-card.tsx'
import { HideEnterRow } from './hide-enter-row.tsx'
import { readHostQueueRow, type QueueReadRemote } from './queue-reconciliation.ts'
import { initRecoveryPersistence } from './queue-transactions.ts'
import { sendAtSafePoint, type Rc2SessionRegistry } from './rc2-session-port.ts'
import { BridgeDocHandle } from './bridge-scope.ts'
import { draftWriter, registerSettingsFaces, type SettingsDocHandle } from './compat.ts'
import { claimFamilyHostIfOrphaned, FAMILY_CLAIM_RANK, type FamilyHostSlots } from './family-host.ts'
import { alertPinFailure, loadHostOptions } from './host-options.ts'

/** Durable conversation settings namespace owned by ui-conversation. */
const CONVERSATION_SETTINGS_NAMESPACE = 'ui-conversation'

/** Busy-Enter field inside that namespace; the plugin pins it to queue. */
const BUSY_ENTER_FIELD = 'busyEnter'

/**
 * Display order of the queue strip inside `conversation.input.dock`.
 *
 * List rows render sorted by `order` ascending, so a value above every other
 * contributor keeps the strip as the bottom-most entry of the band — directly
 * on top of the composer card. Known contributors (stable across hosts
 * 0.1.5-rc.1 → 0.2.0-rc.2): `todo` 0, official `queue` 20,
 * `dsh-perm-gate.notice` 30, `dsh-tidy-display-entry` 0. DSH has no "last"
 * slot semantics, so this is a convention, not a
 * structural guarantee: a third party registering a larger value could still
 * land below us.
 */
export const QUEUE_DOCK_ORDER = 1000

/**
 * Deliver one plain-text message into the session's next step. The exposed
 * conversation `send` verb only queues into the next turn, so resume steers
 * through the session face's steer-mode prompt instead (no harness change).
 * @param ctx - root context (resolves the session face behind the scope).
 * @param actx - agent-scoped context of the owning session.
 * @param text - message text to deliver.
 */
function steerPrompt(ctx: ClientContext, actx: ClientContext, text: string): Promise<void> {
  // The session face owns steer-mode admission; `conversation.send` would queue
  // the text for the NEXT TURN and silently drop the yellow tier's intent.
  return sendAtSafePoint(actx, ctx.sessions as unknown as Rc2SessionRegistry, text)
}

/**
 * Read one queue row's fate from the host for an ambiguous removal.
 * @param ctx - client root context (carries the remote session face).
 * @param sessionId - owning session id.
 * @param itemId - the original queue id.
 */
function queueRowReader(ctx: ClientContext) {
  // `remote` is a HOST-OPTIONAL face and is deliberately NOT in `inject`: a
  // plugin-level inject of a per-line service would park the whole fiber
  // PENDING on the lines that lack it. The host ctx is a guarded proxy, so
  // reading an undeclared service THROWS (`cannot get property "remote"
  // without inject`) instead of returning undefined — and a throw here used to
  // abort `apply()` before any slot was registered, while the module-level CSS
  // had already hidden the official dock. Net effect: the queue strip vanished
  // and appended input looked swallowed (0.7.26 regression).
  let remote: QueueReadRemote | undefined
  try {
    remote = (ctx as unknown as { remote?: QueueReadRemote }).remote
  } catch {
    // Not injected on this host line: ambiguous removals keep their copy and
    // block the resend (QUEUE_REMOVAL_UNCONFIRMED) instead of guessing.
    remote = undefined
  }
  if (remote === undefined) return undefined
  return (sessionId: string) => (itemId: string) => readHostQueueRow(remote, sessionId, itemId)
}

/**
 * Services required by the browser half. Only the six-line-universal faces
 * live here — the durable-settings face (`configForms` on 0.1.7+,
 * `settingsScope` on ≤0.1.5) is resolved by scoped sub-injects inside the
 * compat waist, because a plugin-level inject of a per-line service would
 * leave the WHOLE fiber PENDING on the other line (silent total deactivation).
 */
export const inject = ['slots', 'locale', 'sessions', 'conversation']

/**
 * Client plugin body: dictionaries, busy-Enter pinning, and the two slot
 * shadowings.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  // Bind the recovery-copy persistence ONCE, here — not at module load, so a
  // re-mounted bundle cannot subscribe twice and double-write the store.
  initRecoveryPersistence()
  ctx.effect(() => ctx.locale.register(NS, dictionaries), 'dsh-input-traffic: dictionaries')
  // Family-tab label translator, captured EAGERLY: the family holder evaluates
  // `label()` during its own render; a lazy ctx.locale access inside the thunk
  // is a cross-context accessor call and can throw there (killing the whole
  // tab ledger projection). bind() returns a live binder, locale switches are
  // still followed.
  const tFamily = ctx.locale.bind(NS)
  // Optional entry config (cordis.patch.yml `input-traffic` → config), served by
  // the node half. Absent until it arrives; every reader falls back to defaults.
  const hostOptions = loadHostOptions()
  void hostOptions.ready.then((options) => { if (options.officialDockFallback === true) showOfficialQueueDock() })

  // Take over the busy-Enter behavior: plain Enter stays queue-later while
  // the official row is hidden. Pinning here also repairs a persisted `steer`
  // preference that would otherwise keep working invisibly behind the hidden
  // row. Best-effort: a memory-mode host simply accepts it locally.
  // The durable-settings service is per-line (configForms 0.1.7+ /
  // settingsScope ≤0.1.5) — the compat waist resolves it and the family tab
  // registers against whichever scope resolves.
  // 2026-10-07 修复（0.1.5 家族节空白根因，perm-gate ea18a6a 同款）：≤0.1.5 上
  // settingsScope 子注入永不 resolve → onScope 永不回调 → 原先关在回调里的
  // family.tab 注册从未执行 → 接管/托管节账本为空 → 节内容空白。注册是金贵的：
  // 提到 apply 顶层无条件执行，scope 改活引用（回调解到就填，卡 inject 现读），
  // 未解析时卡自身呈现不可用态而不是整卡缺席。
  const familyScopeRef: { scope?: SettingsDocHandle } = {}
  // T20-b 桥轨（perm-gate T13b 双轨同架构）：≤0.1.5 上 settingsScope 子注入
  // 永不 resolve（A2 死路），原生句柄缺席时卡片数据与 busyEnter 钉值走自家
  // webServer 桥（node 半区挂 describe/mutate 路由对；0.1.0 宿主 settings
  // 服务实测全款具备该面）。原生句柄优先——configForms 臂解到就改走原生，
  // 桥只在原生缺席时供数；桥 pending 期间快照 value 为 undefined，卡按钉死
  // 默认值渲染，首拉落地后订阅通知刷新。
  const bridgeScope = new BridgeDocHandle(CONVERSATION_SETTINGS_NAMESPACE)
  let nativeScopeResolved = false
  let bridgePinned = false
  bridgeScope.subscribe(() => {
    if (bridgePinned || nativeScopeResolved) return
    if (bridgeScope.getSnapshot().status !== 'ready') return
    // Pin through the bridge once, only when the native arm never resolved
    // (≤0.1.5): same semantics as the configForms arm's startup pin. Worst
    // race (both arms ready simultaneously) writes the same value twice —
    // idempotent, and the host serializes writers.
    bridgePinned = true
    void bridgeScope.set(BUSY_ENTER_FIELD, 'queue').catch((e: unknown) => {
      console.warn('[dsh-input-traffic] bridge busyEnter pin failed:', e)
      void hostOptions.ready.then(alertPinFailure)
    })
  })
  // 贡献卡注册（apply 顶层无条件执行）：scope 走活引用（回调解到就填，卡 inject 现读）。
  ctx.slots.inject('dsh-family.tab', () => ctx.slots.register({
    name: 'dsh-family.tab',
    id: 'input-traffic',
    order: 50,
    label: () => tFamily('family.title'),
    locale: NS,
    inject: () => ({ scope: familyScopeRef.scope ?? bridgeScope }),
  }, InputTrafficFamilyCard))
  // 家族容器兜底：到分级时刻仍无人声明子席位（owner 全部让位/声明失败）则自己上位，
  // 否则本卡整轮启动不可见且不报错。declare-or-withdraw：声明失败不裸注册。
  ctx.effect(
    () => claimFamilyHostIfOrphaned(
      ctx.slots as unknown as FamilyHostSlots,
      // 判据：有没有一个实际在位的家族容器（id=dsh-family 的 settings.section），
      // 而非「我的 inject 有没有触发」——后者在自宣子槽时恒 false（本 bug 成因）。
      () => {
        try {
          return (ctx.slots as unknown as FamilyHostSlots).entries('settings.section')
            .some(e => String((((e.options ?? {}) as { id?: unknown }).id) ?? '') === 'dsh-family')
        } catch { return false }
      },
      () => '起子插件设置',
      '[dsh-input-traffic]',
      // 接管态内联直挂本卡：own 卡组件 + 现取 scope（apply 级桥兜底，非空白）。
      { id: 'input-traffic', component: InputTrafficFamilyCard as unknown, inject: () => ({ scope: familyScopeRef.scope ?? bridgeScope }) },
      () => hostOptions.current.familyClaimRank ?? FAMILY_CLAIM_RANK,
    ),
    'dsh-input-traffic: family host backstop',
  )
  const readQueueRowFor = queueRowReader(ctx)
  registerSettingsFaces(ctx, {
    namespace: CONVERSATION_SETTINGS_NAMESPACE,
    field: BUSY_ENTER_FIELD,
    value: 'queue',
    onScope: (scope) => {
      familyScopeRef.scope = scope
      nativeScopeResolved = true
    },
    // The startup pin is fire-and-forget (`void`), so a rejected write used to
    // disappear entirely: the plugin looked pinned while the host kept its own
    // value. Report it the same way the bridge arm below does — one warning,
    // no blocking dialog unless the entry option pinFailureAlert asks for one
    // (the pin retries on the next mount anyway). The alert waits for the
    // options: a pin can fail before they arrive.
    onError: (error) => {
      console.warn('[dsh-input-traffic] busyEnter pin failed:', error)
      void hostOptions.ready.then(alertPinFailure)
    },
  })

  // Shadow the official queue dock with the three-tier planning strip. The
  // high `order` keeps it the bottom-most entry of the band (see the file
  // header); `priority: -1` is what wins the official `queue` cell.
  ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
    name: 'conversation.input.dock',
    id: 'queue',
    order: QUEUE_DOCK_ORDER,
    priority: -1,
    locale: NS,
    inject: (sessionId: SessionId): SteerQueueDockInjected => {
      const actx = ctx.sessions.scope(sessionId)
      if (actx === undefined) throw new Error(`steer dock: session "${sessionId}" resolved no scope`)
      const conversation = actx.get('conversation')
      if (conversation === undefined) throw new Error('steer dock: conversation service unavailable')
      const readRow = readQueueRowFor?.(String(sessionId))
      return {
        readQueueRow: readRow,
        updateQueue: (itemId, action) => conversation.updateQueue(itemId as never, action),
        cancel: () => conversation.cancel(),
        send: (text) => conversation.send(text),
        setDraft: draftWriter(conversation, actx),
        notify: (level, text) => { conversation.input.for(actx).notify(level, text) },
        // The dock raises the block itself only while a transaction detaches
        // rows; the freeze control owns the user-visible freeze state.
        setComposerBlock: (reason) => {
          conversation.blocks.set(sessionId, reason === undefined ? undefined : { reason })
        },
      }
    },
  }, SteerQueueDock))

  // Composer-right freeze/resume control (reachable before anything queues).
  ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'steer-freeze',
    order: 30,
    locale: NS,
    inject: (sessionId: SessionId): SteerQueueDockInjected => {
      const actx = ctx.sessions.scope(sessionId)
      if (actx === undefined) throw new Error(`steer freeze: session "${sessionId}" resolved no scope`)
      const conversation = actx.get('conversation')
      if (conversation === undefined) throw new Error('steer freeze: conversation service unavailable')
      const readRow = readQueueRowFor?.(String(sessionId))
      return {
        readQueueRow: readRow,
        updateQueue: (itemId, action) => conversation.updateQueue(itemId as never, action),
        cancel: () => conversation.cancel(),
        send: (text) => conversation.send(text),
        // safe_point resume re-enters through the session face's steer mode.
        sendSteer: (text) => steerPrompt(ctx, actx, text),
        sessionId: String(sessionId),
        setDraft: draftWriter(conversation, actx),
        notify: (level, text) => { conversation.input.for(actx).notify(level, text) },
        // 冻结期间 raise composer block：composer 变 inert（回车/发送按钮全部失效），
        // 输入不会漏进对话；恢复时清除。block 不锁 input.right（恢复按钮仍可点）。
        setComposerBlock: (reason) => {
          conversation.blocks.set(sessionId, reason === undefined ? undefined : { reason })
        },
      }
    },
  }, FreezeButton))

  // Hide the official busy-Enter settings row (null render wins the cell).
  ctx.slots.inject('settings.general.item', () => ctx.slots.register({
    name: 'settings.general.item',
    id: 'composer-enter',
    order: 20,
    priority: -1,
    locale: NS,
  }, HideEnterRow))
}
