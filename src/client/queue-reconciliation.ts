/** Fresh Host reads for an ambiguous queue removal; never infer success from UI projections. */
type Result<T> = { ok: true; value: T } | { ok: false }
interface Splice { target: string; start: number; removedCount?: number; inserted: { id: string }[]; outcome?: 'canceled' }
interface JournalEvent { seq: number; type: string; data: { id?: string } & Partial<Splice> }
export interface QueueReadRemote {
  session: {
    state(request: { sessionId: string }): Promise<Result<{ cursor: number; queue: { id: string }[] | null }>>
    events(request: { address: { kind: 'session'; sessionId: string }; throughSeq: number; beforeSeq?: number }): Promise<Result<{ records: { event: JournalEvent }[]; hasMore: boolean }>>
  }
}
export async function readHostQueueRow(remote: QueueReadRemote, sessionId: string, id: string): Promise<'queued' | 'removed' | 'claimed'> {
  const state = await remote.session.state({ sessionId })
  if (!state.ok) throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
  if (state.value.queue?.some(row => row.id === id)) return 'queued'
  const later: Splice[] = []
  let beforeSeq: number | undefined
  while (true) {
    const page = await remote.session.events({ address: { kind: 'session', sessionId }, throughSeq: state.value.cursor, beforeSeq })
    if (!page.ok) throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
    for (const { event } of [...page.value.records].reverse()) {
      if (event.type === 'user/message' && event.data.id === id) return 'claimed'
      if (event.type !== 'agent/inbox/spliced') continue
      const splice = event.data as Splice
      const insertedAt = splice.inserted.findIndex(row => row.id === id)
      if (insertedAt >= 0) {
        let index = splice.start + insertedAt
        for (const change of later.reverse()) {
          if (change.target !== splice.target) continue
          const count = change.removedCount ?? 0
          if (index >= change.start && index < change.start + count) {
            return change.outcome === 'canceled' ? 'removed' : 'claimed'
          }
          if (index >= change.start) index += change.inserted.length - count
        }
        throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
      }
      later.push(splice)
    }
    const first = page.value.records[0]?.event.seq
    if (!page.value.hasMore || first === undefined || (beforeSeq !== undefined && first >= beforeSeq)) throw new Error('QUEUE_REMOVAL_UNCONFIRMED')
    beforeSeq = first
  }
}
