/**
 * Ask the HOST what became of a queue removal whose receipt we lost.
 *
 * A rejected `updateQueue` call proves nothing: the request may have been
 * committed before the reply was lost. Guessing either way loses a message
 * (assume removed → the text is gone) or duplicates one (assume still queued →
 * it is sent twice). So we read the authoritative session state, and fall back
 * to the event journal only when the row is no longer listed.
 *
 * Journal reading: `agent/inbox/spliced` events describe positional edits of
 * one inbox list (`start` / `removedCount` / `inserted`). Walking the pages
 * BACKWARD from the state cursor, every later splice on the same target shifts
 * the original index; landing inside a later removal means our row is gone —
 * durably canceled (`outcome: 'canceled'`) or claimed by the agent (anything
 * else, e.g. the inbox being consumed into the turn).
 */
interface RemoteResult<T> {
  ok: boolean
  value?: T
  error?: unknown
}

interface Splice {
  target?: string
  start: number
  removedCount?: number
  inserted?: readonly { id: string }[]
  outcome?: string
}

interface JournalEvent {
  seq: number
  type: string
  data?: { id?: string } & Partial<Splice>
}

/** The remote session face this module needs (`ctx.remote`). */
export interface QueueReadRemote {
  session?: {
    state(request: { sessionId: string }): Promise<RemoteResult<{ cursor: number; queue?: readonly { id: string }[] | null }>>
    events(request: { address: { kind: 'session'; sessionId: string }; throughSeq: number; beforeSeq?: number }): Promise<RemoteResult<{ records: readonly { event: JournalEvent }[]; hasMore: boolean }>>
  }
}

/** What the host says about one queue id. */
export type HostQueueRowState = 'queued' | 'removed' | 'claimed'

/**
 * Read one queue row's fate from the host.
 * @param remote - the remote session face (`ctx.remote`).
 * @param sessionId - owning session id.
 * @param id - the ORIGINAL queue id, as it was before the removal request.
 * @returns `queued` (still listed — never replay), `removed` (durably gone —
 *   replay the preserved copy) or `claimed` (the agent owns it — never replay).
 * @throws `QUEUE_REMOVAL_UNCONFIRMED` when the host cannot prove either way.
 */
export async function readHostQueueRow(remote: QueueReadRemote, sessionId: string, id: string): Promise<HostQueueRowState> {
  const session = remote.session
  if (session === undefined) throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
  const state = await session.state({ sessionId }).catch(() => undefined)
  if (state === undefined || state.ok !== true || state.value === undefined) throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
  if (state.value.queue?.some(row => row.id === id) === true) return 'queued'

  const later: Splice[] = []
  let beforeSeq: number | undefined
  for (;;) {
    const page = await session.events({ address: { kind: 'session', sessionId }, throughSeq: state.value.cursor, beforeSeq }).catch(() => undefined)
    if (page === undefined || page.ok !== true || page.value === undefined) throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
    const records = page.value.records
    for (const { event } of [...records].reverse()) {
      if (event.type === 'user/message' && event.data?.id === id) return 'claimed'
      if (event.type !== 'agent/inbox/spliced' || event.data === undefined) continue
      const splice = event.data as Splice
      const insertedAt = (splice.inserted ?? []).findIndex(row => row.id === id)
      if (insertedAt < 0) {
        later.push(splice)
        continue
      }
      // Our row entered at this index; every later splice on the same target
      // moves it. `later` was collected newest-first, so replay it in
      // chronological order to walk the index forward to the present.
      let index = splice.start + insertedAt
      for (const change of [...later].reverse()) {
        if (change.target !== splice.target) continue
        const count = change.removedCount ?? 0
        if (index >= change.start && index < change.start + count) {
          return change.outcome === 'canceled' ? 'removed' : 'claimed'
        }
        if (index >= change.start) index += (change.inserted ?? []).length - count
      }
      throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
    }
    const first = records[0]?.event.seq
    if (page.value.hasMore !== true || first === undefined || (beforeSeq !== undefined && first >= beforeSeq)) {
      throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
    }
    beforeSeq = first
  }
}
