/**
 * Recoverable queue mutations.
 *
 * A queue mutation is a separate admission, never an atomic batch: the host
 * removes a row over one remote round-trip and accepts the re-send over
 * another. Between those two the message lives nowhere unless we put it
 * somewhere first — that is the whole point of this module.
 *
 * Invariants (each one has a test in `tests/queue-transactions.client.spec.tsx`
 * and `tests/queue-receipt-loss.client.spec.tsx`):
 *  1. The text and the ORIGINAL queue id reach the freeze store before the
 *     removal request leaves the process.
 *  2. Only an acknowledged send commits (`pending.shift()`); a failed send
 *     keeps the entry and surfaces `QUEUE_RESUME_PRESERVED`.
 *  3. `queue-item-not-found` means the agent already claimed the row: it is
 *     never replayed (that would duplicate a message the agent owns).
 *  4. A lost removal receipt is never guessed: the host is asked
 *     (`readQueueRow`) and an unreadable answer keeps the copy and refuses to
 *     resend (`QUEUE_REMOVAL_UNCONFIRMED`).
 *  5. One session runs one transaction at a time (`QUEUE_TRANSACTION_BUSY`).
 *  6. Non-text rows and duplicate ids are refused BEFORE any removal
 *     (`QUEUE_NON_TEXT_PRESERVED` / `QUEUE_DUPLICATE_ID`).
 *
 * Persistence (sessionStorage) is bound by `initRecoveryPersistence()`, called
 * once from `apply()` — never as a module-load side effect, so a second mount
 * of the client bundle cannot subscribe a second time or write a second copy.
 */
import { freezeStore } from './freeze-store.ts'
import type { FrozenEntry, FrozenTier } from './freeze-store.ts'

/** One queue row as the mutations see it: identity plus plain text (or null). */
export interface TextQueueRow {
  id: string
  text: string | null
}

/** Everything a mutation needs from the owning session. */
export interface MutationPort {
  updateQueue(id: string, action: { kind: 'remove' | 'steer' }): Promise<void>
  send(text: string): Promise<void>
  sendSteer?(text: string): Promise<void>
  cancel(): Promise<void>
  /** Authoritative host read for an ambiguous removal. Absent on hosts that
   *  expose no remote session face — then an ambiguous removal stays pending. */
  readQueueRow?(id: string): Promise<'queued' | 'removed' | 'claimed'>
  setComposerBlock?(reason: string | undefined): void
  /** Localized reason for the composer block raised while messages are detached. */
  blockReason?: string
  stopNextTurn?(): Promise<unknown>
  resumeGuard?(): Promise<unknown>
}

/** Mutation failure with a stable, greppable code (never a bare Error). */
export class QueueTransactionError extends Error {
  readonly code: string
  constructor(code: string, options?: ErrorOptions) {
    super(code, options)
    this.name = 'QueueTransactionError'
    this.code = code
  }
}

/** Whether `error` — or anything on its cause chain — is that transaction code. */
export function isQueueTransactionCode(error: unknown, code: string): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 8; depth += 1) {
    if (current instanceof QueueTransactionError && current.code === code) return true
    current = current instanceof Error ? current.cause : undefined
    if (current === undefined) return false
  }
  return false
}

const FALLBACK_BLOCK_REASON = 'Detached messages are preserved. Resume them before sending new input.'

/** Sessions with a transaction in flight. */
const active = new Set<string>()
/** `session\0row` pairs whose removal request is in flight. */
const removalsInFlight = new Set<string>()
/** session id → recovery copy, mirrored into sessionStorage. */
const recoveries = new Map<string, readonly FrozenEntry[]>()
const RECOVERY_KEY = 'dsh-input-traffic:rc2-recovery:v1'
let persistenceBound = false

function persistRecoveries(): void {
  try {
    const value = Object.fromEntries(recoveries)
    globalThis.sessionStorage?.setItem(RECOVERY_KEY, JSON.stringify(value))
  } catch {
    /* Memory preservation still works when browser storage is unavailable. */
  }
}

/**
 * Restore the recovery copies and mirror later store writes into storage.
 * Idempotent: a second call is a no-op, so a re-mounted bundle cannot bind the
 * subscription twice.
 */
export function initRecoveryPersistence(): void {
  if (persistenceBound) return
  persistenceBound = true
  try {
    const parsed: unknown = JSON.parse(globalThis.sessionStorage?.getItem(RECOVERY_KEY) ?? '{}')
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [sid, rows] of Object.entries(parsed)) {
        if (!Array.isArray(rows)) continue
        // An empty copy is not a freeze: it is the tail of a transaction that
        // detached nothing (or everything was claimed before the detach). Such
        // a mount would show the frozen banner with no row to resume, so drop it.
        if (rows.length === 0) continue
        if (!rows.every(row => row !== null && typeof row === 'object'
          && typeof (row as { text?: unknown }).text === 'string'
          && ['queue', 'safe_point', 'force'].includes(String((row as { tier?: unknown }).tier)))) continue
        recoveries.set(sid, rows as FrozenEntry[])
        freezeStore.set(sid, { frozen: true, pending: rows as FrozenEntry[] })
      }
    }
  } catch {
    /* Invalid old recovery never replaces a live inbox. */
  }
  freezeStore.subscribe(() => {
    // Mirror only frozen sessions: an unfrozen store says nothing about the
    // crash-safety copies a still-running transaction holds, and deleting them
    // here would lose the very texts this map exists to protect.
    let touched = false
    for (const sid of [...recoveries.keys()]) {
      const state = freezeStore.getSnapshot(sid)
      if (!state.frozen) continue
      recoveries.set(sid, state.pending.map(row => ({ ...row })))
      touched = true
    }
    if (touched) persistRecoveries()
  })
}

/** Whether one session currently holds an open transaction. */
export function isQueueTransactionActive(sid: string): boolean {
  return active.has(sid)
}

/** The recovery copy for one session (empty when nothing was detached). */
export function recoverySnapshot(sid: string): readonly FrozenEntry[] {
  initRecoveryPersistence()
  return recoveries.get(sid) ?? []
}

/** Sessions that still hold a recovery copy — used to re-raise the composer block. */
export function recoveriesForMount(): readonly string[] {
  initRecoveryPersistence()
  return [...recoveries.keys()]
}

/** Drop every in-memory transaction and the persisted copies (tests, teardown). */
export function resetQueueTransactions(): void {
  active.clear()
  removalsInFlight.clear()
  recoveries.clear()
  persistRecoveries()
  // A teardown ends this mount: the next init binds its own subscription.
  persistenceBound = false
}

/**
 * Write the recovery copy for one session and mirror it into the store.
 *
 * An empty list is an unfreeze, not "frozen with nothing pending": a bare
 * `{frozen: true, pending: []}` would leave the banner up forever after the
 * last row went away (issue #5, defect 2).
 */
function preserve(sid: string, pending: readonly FrozenEntry[], frozen = pending.length > 0): void {
  // The copy is crash-safety, not UI state: it survives an unfinished detach
  // whether or not the session is frozen, so a lost removal is never guessed.
  if (pending.length === 0) recoveries.delete(sid)
  else recoveries.set(sid, pending.map(row => ({ ...row })))
  persistRecoveries()
  freezeStore.set(sid, { frozen, pending })
}

/**
 * Run `work` as the session's single open transaction.
 * @param sid - owning session id.
 * @param work - the mutation to run.
 */
export async function runQueueTransaction<T>(sid: string, work: () => Promise<T>): Promise<T> {
  if (active.has(sid)) throw new QueueTransactionError('QUEUE_TRANSACTION_BUSY')
  active.add(sid)
  try {
    return await work()
  } finally {
    active.delete(sid)
  }
}

function requireTexts(rows: readonly TextQueueRow[]): void {
  if (rows.some(row => row.text === null)) throw new QueueTransactionError('QUEUE_NON_TEXT_PRESERVED')
  if (new Set(rows.map(row => row.id)).size !== rows.length) throw new QueueTransactionError('QUEUE_DUPLICATE_ID')
}

/** `queue-item-not-found`: the agent claimed the row before our removal landed. */
function isClaimed(error: unknown): boolean {
  return error instanceof Error && /queue-item-not-found|already.*consum|already.*claim/i.test(error.message)
}

function block(port: MutationPort): void {
  port.setComposerBlock?.(port.blockReason ?? FALLBACK_BLOCK_REASON)
}

function unblock(port: MutationPort): void {
  port.setComposerBlock?.(undefined)
}

/**
 * Ask the host what became of every row whose removal receipt was lost.
 *
 * Only a durable removal keeps the copy: a row the host still lists must not
 * be re-sent (that duplicates it), and a claimed row is already the agent's.
 */
async function reconcileRemovals(sid: string, port: MutationPort): Promise<void> {
  const pending = [...freezeStore.getSnapshot(sid).pending]
  const ambiguous = pending.filter(row => row.removalPending === true)
  if (ambiguous.length === 0) return
  if (port.readQueueRow === undefined) throw new QueueTransactionError('QUEUE_REMOVAL_UNCONFIRMED')
  const states = new Map<string, 'queued' | 'removed' | 'claimed'>()
  for (const row of ambiguous) {
    if (row.queueId === undefined) throw new QueueTransactionError('QUEUE_REMOVAL_UNCONFIRMED')
    // Any failure to READ is the same answer as "cannot prove": unconfirmed.
    try {
      states.set(row.queueId, await port.readQueueRow(row.queueId))
    } catch (error) {
      throw new QueueTransactionError('QUEUE_REMOVAL_UNCONFIRMED', { cause: error })
    }
  }
  preserve(sid, pending.flatMap(entry => {
    if (entry.removalPending !== true) return [entry]
    const state = entry.queueId === undefined ? undefined : states.get(entry.queueId)
    // Durable removal: the message only exists in our copy now — keep it.
    return state === 'removed' ? [{ text: entry.text, tier: entry.tier }] : []
  }))
}

/**
 * Keep a detached copy visible without turning the session frozen.
 *
 * `preserve` defaults to "frozen whenever something is pending", which is right
 * for an explicit freeze but wrong for the transient detach inside one
 * reorder / resend / interrupt: those transactions commit their own `finish()`,
 * and freezing them mid-flight raised the banner, wrote a recovery copy and
 * blocked the composer for a queue the user never asked to freeze.
 * @param sid - owning session id.
 * @param pending - rows the transaction currently holds.
 */
function keep(sid: string, pending: readonly FrozenEntry[]): void {
  const frozen = freezeStore.getSnapshot(sid).frozen
  if (pending.length === 0 && !frozen) {
    preserve(sid, [])
    return
  }
  preserve(sid, pending, frozen)
}

/** Release the composer a failed transaction blocked, unless a freeze owns it. */
function releaseUnlessFrozen(sid: string, port: MutationPort): void {
  if (!freezeStore.getSnapshot(sid).frozen) unblock(port)
}

/**
 * Persist one row and request its removal.
 * @returns true when the host acknowledged the removal, false when the row was
 *   already claimed (nothing to replay).
 */
async function remove(port: MutationPort, sid: string, row: TextQueueRow, tier: FrozenTier = 'queue'): Promise<boolean> {
  const key = `${sid}\0${row.id}`
  if (removalsInFlight.has(key)) throw new QueueTransactionError('QUEUE_TRANSACTION_BUSY')
  removalsInFlight.add(key)
  const entry: FrozenEntry = { text: row.text ?? '', tier, queueId: row.id, removalPending: true }
  const before = freezeStore.getSnapshot(sid).pending
  const known = before.findIndex(candidate => candidate.queueId === row.id)
  keep(sid, known >= 0 ? before.map((candidate, index) => index === known ? entry : candidate) : [...before, entry])
  try {
    await port.updateQueue(row.id, { kind: 'remove' })
    // Committed: the copy no longer carries an ambiguous identity.
    keep(sid, freezeStore.getSnapshot(sid).pending.map(candidate =>
      candidate.queueId === row.id ? { text: candidate.text, tier: candidate.tier } : candidate))
    return true
  } catch (error) {
    if (isClaimed(error)) {
      // The agent owns this message now; replaying it would duplicate it.
      keep(sid, freezeStore.getSnapshot(sid).pending.filter(candidate => candidate.queueId !== row.id))
      return false
    }
    // A rejected RPC does not say whether the host committed the removal.
    try {
      await reconcileRemovals(sid, port)
    } catch {
      /* Keep the identity until an explicit resume can ask the host again. */
    }
    throw error
  } finally {
    removalsInFlight.delete(key)
  }
}

function finish(sid: string, port: MutationPort): void {
  preserve(sid, [])
  freezeStore.set(sid, { frozen: false, pending: [] })
  unblock(port)
}

/**
 * Detach every pending row, preserving each text under its original queue id.
 * @param sid - owning session id.
 * @param rows - every row to detach, in the order resume must replay them.
 * @param steeredIds - rows that were already steered (they resume as next-step).
 * @param port - session face the mutation runs against.
 */
export async function freezeQueue(sid: string, rows: readonly TextQueueRow[], steeredIds: ReadonlySet<string>, port: MutationPort): Promise<void> {
  return runQueueTransaction(sid, async () => {
    requireTexts(rows) // Attachment rows stay in the authoritative inbox.
    if (freezeStore.getSnapshot(sid).frozen) return
    block(port)
    // Every row is preserved BEFORE the first round-trip: the button label, the
    // banner and the dock all read this store, and each removal is a remote
    // round-trip (issue #5: "I clicked and nothing happened, so I clicked
    // again"). The identity is flagged ambiguous up front — a crash mid-detach
    // leaves the host to be asked rather than a message replayed twice.
    preserve(sid, rows.map(row => ({
      text: row.text ?? '',
      tier: steeredIds.has(row.id) ? 'safe_point' as const : 'queue' as const,
      queueId: row.id,
      removalPending: true as const,
    })), true)
    try {
      for (const row of rows) {
        await remove(port, sid, row, steeredIds.has(row.id) ? 'safe_point' : 'queue')
      }
      // Still frozen even with an empty list: freezing an empty queue (or a
      // queue the agent claimed first) is a state the user asked for, and the
      // composer block must hold until an explicit resume.
      preserve(sid, freezeStore.getSnapshot(sid).pending, true)
      await port.stopNextTurn?.()
    } catch (error) {
      // Every claimed row may have emptied the list; the session is still
      // frozen (the composer block is what the user asked for).
      preserve(sid, freezeStore.getSnapshot(sid).pending, true)
      throw new QueueTransactionError('QUEUE_FREEZE_PARTIAL', { cause: error })
    }
  })
}

/**
 * Re-submit the preserved rows in FIFO order, committing only acknowledged sends.
 * @param sid - owning session id.
 * @param port - session face the mutation runs against.
 */
export async function resumeQueue(sid: string, port: MutationPort): Promise<void> {
  return runQueueTransaction(sid, async () => {
    if (!freezeStore.getSnapshot(sid).frozen) return
    block(port)
    let pending: FrozenEntry[] = []
    try {
      // Settle every ambiguous removal BEFORE anything is re-sent.
      await reconcileRemovals(sid, port)
      pending = [...freezeStore.getSnapshot(sid).pending]
      if (pending.length === 0) {
        finish(sid, port)
        return
      }
      await port.resumeGuard?.()
      while (pending.length > 0) {
        const row = pending[0]
        if (row === undefined) break
        if (row.tier === 'force') await port.cancel()
        if (row.tier === 'safe_point') {
          if (port.sendSteer === undefined) throw new QueueTransactionError('STEER_UNAVAILABLE')
          await port.sendSteer(row.text)
        } else {
          await port.send(row.text)
        }
        pending.shift() // Commit only after the admission returned success.
        preserve(sid, pending)
      }
      finish(sid, port)
    } catch (error) {
      preserve(sid, pending.length > 0 ? pending : freezeStore.getSnapshot(sid).pending)
      // An unreadable host is not proof of anything — keep the code that names
      // the real reason instead of flattening it into a generic failure.
      if (isQueueTransactionCode(error, 'QUEUE_REMOVAL_UNCONFIRMED')) throw error
      throw new QueueTransactionError('QUEUE_RESUME_PRESERVED', { cause: error })
    }
  })
}

/**
 * Remove one row and re-send it as fresh input (the revoke / pull-back path).
 * @param sid - owning session id.
 * @param row - the row to move.
 * @param interrupt - cancel the running turn first.
 * @param port - session face the mutation runs against.
 */
export async function resendRow(sid: string, row: TextQueueRow, interrupt: boolean, port: MutationPort): Promise<void> {
  return runQueueTransaction(sid, async () => {
    requireTexts([row])
    if (freezeStore.getSnapshot(sid).frozen) throw new QueueTransactionError('QUEUE_RECOVERY_PENDING')
    if (interrupt) await port.cancel() // A failed cancellation never removes content.
    block(port)
    if (!await remove(port, sid, row)) throw new QueueTransactionError('QUEUE_ROW_ALREADY_CLAIMED')
    try {
      await port.send(row.text ?? '')
      finish(sid, port)
    } catch (error) {
      // Nothing is frozen here: the session must get its composer back or the
      // failed resend would block every later input (including the queue).
      releaseUnlessFrozen(sid, port)
      throw new QueueTransactionError('QUEUE_RESEND_PRESERVED', { cause: error })
    }
  })
}

/**
 * Rebuild the queue in a new order: remove every row, then re-send the texts
 * so the host's next-turn list matches. A claimed row stops the rebuild before
 * anything is re-sent, so the changed order never scrambles the queue.
 * @param sid - owning session id.
 * @param rows - the current rows, in their current order.
 * @param next - the same rows, in their new order.
 * @param port - session face the mutation runs against.
 * @param interrupt - cancel the running turn first.
 */
export async function rebuildQueue(sid: string, rows: readonly TextQueueRow[], next: readonly TextQueueRow[], port: MutationPort, interrupt = false): Promise<void> {
  return runQueueTransaction(sid, async () => {
    requireTexts(rows)
    requireTexts(next)
    if (rows.length !== next.length || rows.some(row => !next.some(candidate => candidate.id === row.id))) {
      throw new QueueTransactionError('QUEUE_REORDER_IDENTITIES_CHANGED')
    }
    if (freezeStore.getSnapshot(sid).frozen) throw new QueueTransactionError('QUEUE_RECOVERY_PENDING')
    block(port)
    preserve(sid, [])
    try {
      if (interrupt) await port.cancel()
      for (const row of rows) {
        if (!await remove(port, sid, row)) throw new QueueTransactionError('QUEUE_ROW_ALREADY_CLAIMED')
      }
      // Every row is out of the host queue now: the store carries the target
      // order, and each acknowledged send commits one entry.
      const pending = next.map(row => ({ text: row.text ?? '', tier: 'queue' as const }))
      preserve(sid, pending)
      while (pending.length > 0) {
        const row = pending[0]
        if (row === undefined) break
        await port.send(row.text)
        pending.shift()
        preserve(sid, pending)
      }
      finish(sid, port)
    } catch (error) {
      // Same rule as the resend path: a reorder that cannot finish releases the
      // composer it blocked, so the waiting queue stays usable.
      releaseUnlessFrozen(sid, port)
      // Wrapped, never swallowed: the cause chain keeps `QUEUE_ROW_ALREADY_CLAIMED`
      // reachable so the dock can tell "the queue changed" from "offline".
      throw new QueueTransactionError('QUEUE_REORDER_PRESERVED', { cause: error })
    }
  })
}
