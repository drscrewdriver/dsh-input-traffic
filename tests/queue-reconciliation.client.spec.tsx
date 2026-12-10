/**
 * Host-read tests for `readHostQueueRow`: the authoritative answer that stops
 * a lost removal receipt from either losing or duplicating a message.
 */
import { describe, expect, it, vi } from 'vitest'
import { readHostQueueRow } from '../src/client/queue-reconciliation.ts'

const insert = { event: { seq: 1, type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, inserted: [{ id: 'a' }] } } }
const remove = { event: { seq: 2, type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [], outcome: 'canceled' } } }

function remote(queue: { id: string }[] | null = []) {
  return { session: {
    state: vi.fn().mockResolvedValue({ ok: true, value: { cursor: 42, queue } }),
    events: vi.fn().mockResolvedValue({ ok: true, value: { records: [insert, remove], hasMore: false } }),
  } }
}

describe('readHostQueueRow', () => {
  it('reads the authoritative queue and never replays a row still listed', async () => {
    const r = remote([{ id: 'a' }])
    expect(await readHostQueueRow(r, 's', 'a')).toBe('queued')
    expect(r.session.state).toHaveBeenCalledWith({ sessionId: 's' })
    expect(r.session.events).not.toHaveBeenCalled()
  })

  it('requires a durable cancellation of the original id, read at the state cursor', async () => {
    const r = remote()
    expect(await readHostQueueRow(r, 's', 'a')).toBe('removed')
    expect(r.session.events).toHaveBeenCalledWith({ address: { kind: 'session', sessionId: 's' }, throughSeq: 42, beforeSeq: undefined })
  })

  it('treats a durable user message carrying the original id as consumed', async () => {
    const r = remote()
    r.session.events.mockResolvedValue({ ok: true, value: { records: [insert, { event: { seq: 2, type: 'user/message', data: { id: 'a' } } }], hasMore: false } })
    expect(await readHostQueueRow(r, 's', 'a')).toBe('claimed')
  })

  it('treats a claim splice as consumed even before user/message is recorded', async () => {
    const r = remote()
    r.session.events.mockResolvedValue({ ok: true, value: { records: [insert, { event: { ...remove.event, data: { ...remove.event.data, outcome: undefined } } }], hasMore: false } })
    expect(await readHostQueueRow(r, 's', 'a')).toBe('claimed')
  })

  it('tracks the original occurrence through shifted positions and ignores other lists', async () => {
    const r = remote()
    r.session.events.mockResolvedValue({ ok: true, value: { records: [insert,
      { event: { seq: 2, type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, inserted: [{ id: 'b' }] } } },
      { event: { ...remove.event, seq: 3, data: { ...remove.event.data, target: 'next-step' } } },
      { event: { ...remove.event, seq: 4, data: { ...remove.event.data, start: 1 } } },
    ], hasMore: false } })
    expect(await readHostQueueRow(r, 's', 'a')).toBe('removed')
  })

  it('pages backward to the original admission and never treats a truncated page as absence', async () => {
    const r = remote()
    r.session.events
      .mockResolvedValueOnce({ ok: true, value: { records: [{ event: { ...remove.event, seq: 20 } }], hasMore: true } })
      .mockResolvedValueOnce({ ok: true, value: { records: [insert], hasMore: false } })
    expect(await readHostQueueRow(r, 's', 'a')).toBe('removed')
    expect(r.session.events).toHaveBeenLastCalledWith({ address: { kind: 'session', sessionId: 's' }, throughSeq: 42, beforeSeq: 20 })
  })

  it('reconciles a committed cancellation after the live agent has stopped', async () => {
    expect(await readHostQueueRow(remote(null), 's', 'a')).toBe('removed')
  })

  it.each(['failed', 'missing', 'no-progress', 'unproven', 'history-failed', 'no-remote'])('keeps ambiguous content when the host read is %s', async kind => {
    const r = remote()
    if (kind === 'failed') r.session.state.mockResolvedValue({ ok: false })
    if (kind === 'history-failed') r.session.events.mockResolvedValue({ ok: false })
    if (kind === 'missing') r.session.events.mockResolvedValue({ ok: true, value: { records: [], hasMore: false } })
    if (kind === 'unproven') r.session.events.mockResolvedValue({ ok: true, value: { records: [insert], hasMore: false } })
    if (kind === 'no-progress') r.session.events.mockResolvedValue({ ok: true, value: { records: [{ event: { seq: 20, type: 'turn/end', data: {} } }], hasMore: true } })
    const target = kind === 'no-remote' ? {} : r
    await expect(readHostQueueRow(target, 's', 'a')).rejects.toThrow('QUEUE_REMOVAL_UNCONFIRMED')
  })
})
