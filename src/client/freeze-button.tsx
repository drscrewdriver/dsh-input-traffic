/**
 * Session freeze/resume control, mounted in the composer's right tool row
 * (`conversation.input.right`) so it is reachable before anything queues.
 *
 * Peak-hour pause semantics: freeze does NOT interrupt the running turn —it
 * finishes naturally. The queued messages are detached (removed, preserved in
 * the shared store), so the driver finds no pending work and stops after the
 * current turn. Resume re-submits the preserved texts, waking the driver and
 * continuing the queue.
 *
 * dsh-session-guard 协作（D8 fail-open）：
 * - 冻结 = 前端摘队列（本插件）+ composer block（阻止新输入漏进对话） + 尽力调服务端
 *   sessionGuard.stopNextTurn（停掉 session 下一回合；session-guard 未装时静默跳过）。
 * - 解冻 = 清 composer block + **先** await sessionGuard.resume（让被打断回合的自然
 *   下一步先发生），**再**重投队列（later 级条目因此排在自然 next turn 之后，不再插队）。
 * - 本插件只做冻结增强，不承担重试/暂停决策（归后端，D9）。
 */
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { freezeStore } from './freeze-store.ts'
import { freezeQueue, resumeQueue } from './queue-transactions.ts'
import type { MutationPort } from './queue-transactions.ts'
import { textOf, isHumanSteer, type SteerQueueDockInjected } from './steer-queue-dock.tsx'
import { sessionGuardResume, sessionGuardStopNextTurn } from './session-guard-bridge.ts'
import css from './freeze-button.module.css'

/**
 * Full props of the composer-right entry.
 *
 * The slot carries no `InputZone` owner on this segment (0.1.5 keeps the
 * ownerless shape introduced in 0.1.2, `InputBar.tsx:466` renders `{}`); only
 * the session standard kit is shared, so the type declares exactly that —
 * reading `session`/`input` off this slot is a compile error, not a crash.
 */
export type FreezeButtonProps =
  Pick<PropsRuntime<'conversation.input.right'>, 'useProjection' | 'sessionId'>
  & SteerQueueDockInjected
  & PropsLocale<'steer'>

/**
 * Freeze/resume toggle for the peak-hour scenario.
 * @param props - slot props; the session snapshot drives the detach list.
 */
export function FreezeButton({ useProjection, updateQueue, readQueueRow, cancel, send, sendSteer, sessionId, setComposerBlock, notify, t }: FreezeButtonProps) {
  // The freeze store is keyed by session: read the owning session's snapshot.
  const sid = sessionId ?? ''
  const { frozen } = useSyncExternalStore(freezeStore.subscribe, () => freezeStore.getSnapshot(sid))
  const inbox = useProjection('inbox')
  // Whether THIS control is the one holding the composer block. The block is a
  // shared per-session slot, so lowering it unconditionally would fight other
  // raisers; we only clear what we raised.
  const raisedBlock = useRef(false)

  // The composer block is raised by the transaction kernel while rows are
  // detached; `raisedBlock` only records whether THIS control is the raiser, so
  // lowering it never fights another raiser.
  const port: MutationPort = {
    updateQueue,
    readQueueRow,
    cancel,
    send,
    sendSteer,
    blockReason: t('steer.frozenInput'),
    setComposerBlock: (reason) => {
      raisedBlock.current = reason !== undefined
      setComposerBlock?.(reason)
    },
    stopNextTurn: () => sessionGuardStopNextTurn(sid),
    resumeGuard: () => sessionGuardResume(sid),
  }

  const freeze = async (): Promise<void> => {
    // Detach every pending input row — queued (next-turn) and already-steered
    // (next-step) alike — so nothing stays in the live queue while frozen.
    // Steered rows keep their next intent as a safe_point plan for resume.
    //
    // `next-step` mixes human steering with injected context (host notices,
    // third-party block opinions). Only the human rows are ours to carry: the
    // dock already filters them out of the yellow band with `isHumanSteer`, and
    // without the same filter here a host notice would be preserved as a
    // safe_point entry and then re-delivered through `sendSteer()` on resume —
    // a system prompt replayed as if the person had typed it.
    const humanSteering = (inbox?.['next-step'] ?? []).filter(isHumanSteer)
    const steeredIds = new Set(humanSteering.map(row => row.id))
    // Store order first (next-turn), then the steered band — matching the
    // pre-projection queue ordering the resume path replays. Wire rows carry
    // no `.text`; derive it from the content blocks like the dock does.
    const rows = [...(inbox?.['next-turn'] ?? []), ...humanSteering].map(row => ({
      id: row.id,
      text: textOf(row.content) ?? row.text ?? null,
    }))
    try {
      await freezeQueue(sid, rows, steeredIds, port)
    } catch {
      // Non-text rows, a claimed row, or an unconfirmed removal: the kernel
      // kept every copy it made, so nothing was lost — say so and stay frozen.
      notify('error', t('steer.freezeFailed'))
    }
  }

  const resume = async (): Promise<void> => {
    try {
      await resumeQueue(sid, port)
    } catch {
      // Whatever the host refused is still in the store: the next resume
      // retries from the first unacknowledged entry.
      notify('error', t('steer.resumeFailed'))
    }
  }

  /**
   * The dock can empty the frozen queue on its own (delete the last pending row).
   *
   * `freeze-store` derives `frozen` from the list now, so the banner goes away —
   * but the composer block is raised by *this* control, and only `resume()` used
   * to lower it. Left alone, the input stayed inert with no visible freeze: the
   * mirror image of the stuck banner reported in issue #5 (defect 2). Lower it
   * here whenever the store reports unfrozen while we still hold the block.
   */
  useEffect(() => {
    if (frozen && !raisedBlock.current) {
      // Frozen without our block (a second mount, or a recovery restored from
      // sessionStorage): raise it here so Enter cannot leak while detached.
      raisedBlock.current = true
      setComposerBlock?.(t('steer.frozenInput'))
    }
    if (!frozen && raisedBlock.current) {
      raisedBlock.current = false
      setComposerBlock?.(undefined)
    }
  }, [frozen, setComposerBlock, t])

  return (
    <button
      type="button"
      className={css.freeze}
      aria-label={frozen ? t('steer.resume') : t('steer.freeze')}
      aria-pressed={frozen || undefined}
      title={frozen ? t('steer.frozen') : undefined}
      onClick={() => {
        if (frozen) void resume()
        else void freeze()
      }}
    >
      <span className={css.label}>{frozen ? t('steer.resume') : t('steer.freeze')}</span>
    </button>
  )
}
