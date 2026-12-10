/**
 * Queue mutations are separate admissions, never an atomic batch.
 * Persist each text and its original ID before requesting its removal.
 * Failed or ambiguously delivered sends stay detached for an explicit retry.
 */
import { freezeStore } from './freeze-store.ts'
import type { FrozenEntry, FrozenTier } from './freeze-store.ts'

export interface TextQueueRow { id: string; text: string | null }
interface MutationPort {
  updateQueue(id: string, action: { kind: 'remove' | 'steer' }): Promise<void>
  send(text: string): Promise<void>
  sendSteer?(text: string): Promise<void>
  cancel(): Promise<void>
  readQueueRow?(id: string): Promise<'queued' | 'removed' | 'claimed'>
  setComposerBlock?(reason: string | undefined): void
  stopNextTurn?(): Promise<unknown>
  resumeGuard?(): Promise<unknown>
}
export class QueueTransactionError extends Error {
  constructor(public readonly code: string, options?: ErrorOptions) {
    super(code, options)
    this.name = 'QueueTransactionError'
  }
}
const active = new Set<string>()
const removalsInFlight = new Set<string>()
const recoveries = new Map<string, readonly FrozenEntry[]>()
const RECOVERY_KEY = 'dsh-input-traffic:rc2-recovery:v1'

function persistRecoveries(): void {
  try {
    const value = Object.fromEntries(recoveries)
    globalThis.sessionStorage?.setItem(RECOVERY_KEY, JSON.stringify(value))
  } catch { /* Memory preservation still works when browser storage is unavailable. */ }
}
try {
  const parsed: unknown = JSON.parse(globalThis.sessionStorage?.getItem(RECOVERY_KEY) ?? '{}')
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    for (const [sid, rows] of Object.entries(parsed)) {
      if (Array.isArray(rows) && rows.every(row => row && typeof row.text === 'string' && ['queue', 'safe_point', 'force'].includes(row.tier))) {
        recoveries.set(sid, rows)
        freezeStore.set(sid, { frozen: true, pending: rows })
      }
    }
  }
} catch { /* Invalid old recovery never replaces a live inbox. */ }
freezeStore.subscribe(() => {
  for (const sid of recoveries.keys()) {
    const state = freezeStore.getSnapshot(sid)
    if (state.frozen) recoveries.set(sid, state.pending.map(row => ({ ...row })))
    else recoveries.delete(sid)
  }
  persistRecoveries()
})

export function isQueueTransactionActive(sid: string): boolean { return active.has(sid) }
export function recoverySnapshot(sid: string): readonly FrozenEntry[] { return recoveries.get(sid) ?? [] }
export function recoveriesForMount(): readonly string[] { return [...recoveries.keys()] }
export function resetQueueTransactions(): void {
  active.clear()
  removalsInFlight.clear()
  recoveries.clear()
  persistRecoveries()
}
function preserve(sid: string, pending: readonly FrozenEntry[]): void {
  recoveries.set(sid, pending.map(row => ({ ...row })))
  persistRecoveries()
  freezeStore.set(sid, { frozen: true, pending })
}
export async function runQueueTransaction<T>(sid: string, work: () => Promise<T>): Promise<T> {
  if (active.has(sid)) throw new QueueTransactionError('QUEUE_TRANSACTION_BUSY')
  active.add(sid)
  try { return await work() } finally { active.delete(sid) }
}
function requireTexts(rows: readonly TextQueueRow[]): void {
  if (rows.some(row => row.text === null)) throw new QueueTransactionError('QUEUE_NON_TEXT_PRESERVED')
  if (new Set(rows.map(row => row.id)).size !== rows.length) throw new QueueTransactionError('QUEUE_DUPLICATE_ID')
}
function isClaimed(error: unknown): boolean {
  return error instanceof Error && /queue-item-not-found|already.*consum|already.*claim/i.test(error.message)
}
async function reconcileRemovals(sid: string, port: MutationPort): Promise<void> {
  for (const row of freezeStore.getSnapshot(sid).pending) {
    if (!row.removalPending) continue
    if (!port.readQueueRow || !row.queueId) throw new QueueTransactionError('QUEUE_REMOVAL_UNCONFIRMED')
    const state = await port.readQueueRow(row.queueId)
    preserve(sid, freezeStore.getSnapshot(sid).pending.flatMap(entry => entry !== row ? [entry]
      : state === 'removed' ? [{ text: row.text, tier: row.tier }] : []))
  }
}
async function remove(port: MutationPort, sid: string, row: TextQueueRow, tier: FrozenTier = 'queue'): Promise<boolean> {
  const key = `${sid}\0${row.id}`
  if (removalsInFlight.has(key)) throw new QueueTransactionError('QUEUE_TRANSACTION_BUSY')
  removalsInFlight.add(key)
  const entry: FrozenEntry = { text: row.text!, tier, queueId: row.id, removalPending: true }
  preserve(sid, [...freezeStore.getSnapshot(sid).pending, entry])
  try {
    await port.updateQueue(row.id, { kind: 'remove' })
    preserve(sid, freezeStore.getSnapshot(sid).pending.map(candidate => candidate === entry ? { text: entry.text, tier } : candidate))
    return true
  } catch (error) {
    if (isClaimed(error)) {
      preserve(sid, freezeStore.getSnapshot(sid).pending.filter(candidate => candidate !== entry))
      return false
    }
    // A rejected RPC does not tell us whether the Host committed the removal.
    try { await reconcileRemovals(sid, port) } catch { /* Keep the pending identity until a later explicit resume can check it. */ }
    throw error
  } finally { removalsInFlight.delete(key) }
}
function block(port: MutationPort): void {
  port.setComposerBlock?.('Detached messages are preserved. Resume them before sending new input.')
}
function unblock(port: MutationPort): void { port.setComposerBlock?.(undefined) }
function finish(sid: string, port: MutationPort): void {
  preserve(sid, [])
  freezeStore.set(sid, { frozen: false, pending: [] })
  unblock(port)
}

export async function freezeQueue(sid: string, rows: readonly TextQueueRow[], steeredIds: ReadonlySet<string>, port: MutationPort): Promise<void> {
  return runQueueTransaction(sid, async () => {
    requireTexts(rows) // Attachment rows remain in the authoritative inbox.
    if (freezeStore.getSnapshot(sid).frozen) return
    block(port)
    preserve(sid, [])
    try {
      for (const row of rows) {
        await remove(port, sid, row, steeredIds.has(row.id) ? 'safe_point' : 'queue')
      }
      await port.stopNextTurn?.()
    } catch (error) {
      throw new QueueTransactionError('QUEUE_FREEZE_PARTIAL', { cause: error })
    }
  })
}

export async function resumeQueue(sid: string, port: MutationPort): Promise<void> {
  return runQueueTransaction(sid, async () => {
    await reconcileRemovals(sid, port)
    const snapshot = freezeStore.getSnapshot(sid)
    const pending = [...snapshot.pending]
    if (!snapshot.frozen) return
    block(port)
    try {
      await port.resumeGuard?.()
      while (pending.length) {
        const row = pending[0]!
        if (row.tier === 'force') await port.cancel()
        if (row.tier === 'safe_point') {
          if (!port.sendSteer) throw new QueueTransactionError('STEER_UNAVAILABLE')
          await port.sendSteer(row.text)
        } else await port.send(row.text)
        pending.shift() // Commit only after the admission returned success.
        preserve(sid, pending)
      }
      finish(sid, port)
    } catch (error) {
      preserve(sid, pending)
      throw new QueueTransactionError('QUEUE_RESUME_PRESERVED', { cause: error })
    }
  })
}

export async function resendRow(sid: string, row: TextQueueRow, interrupt: boolean, port: MutationPort): Promise<void> {
  return runQueueTransaction(sid, async () => {
    requireTexts([row])
    if (freezeStore.getSnapshot(sid).frozen) throw new QueueTransactionError('QUEUE_RECOVERY_PENDING')
    if (interrupt) await port.cancel() // Failed cancellation never removes content.
    block(port)
    if (!await remove(port, sid, row)) throw new QueueTransactionError('QUEUE_ROW_ALREADY_CLAIMED')
    try {
      await port.send(row.text!)
      finish(sid, port)
    } catch (error) {
      throw new QueueTransactionError('QUEUE_RESEND_PRESERVED', { cause: error })
    }
  })
}

export async function rebuildQueue(sid: string, rows: readonly TextQueueRow[], next: readonly TextQueueRow[], port: MutationPort, interrupt = false): Promise<void> {
  return runQueueTransaction(sid, async () => {
    requireTexts(rows)
    requireTexts(next)
    if (rows.length !== next.length || rows.some(row => !next.some(candidate => candidate.id === row.id))) throw new QueueTransactionError('QUEUE_REORDER_IDENTITIES_CHANGED')
    if (freezeStore.getSnapshot(sid).frozen) throw new QueueTransactionError('QUEUE_RECOVERY_PENDING')
    if (interrupt) await port.cancel()
    const removed = new Set<string>()
    block(port)
    preserve(sid, [])
    try {
      for (const row of rows) {
        if (!await remove(port, sid, row)) throw new QueueTransactionError('QUEUE_ROW_ALREADY_CLAIMED')
        removed.add(row.id)
        preserve(sid, next.filter(candidate => removed.has(candidate.id)).map(candidate => ({ text: candidate.text!, tier: 'queue' })))
      }
      const pending = next.map(row => ({ text: row.text!, tier: 'queue' as const }))
      while (pending.length) {
        await port.send(pending[0]!.text)
        pending.shift()
        preserve(sid, pending)
      }
      finish(sid, port)
    } catch (error) {
      throw new QueueTransactionError('QUEUE_REORDER_PRESERVED', { cause: error })
    }
  })
}
