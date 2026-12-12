/**
 * Receipt-loss tests: every mutating operation, against both host outcomes of
 * an ambiguous removal (committed / never committed). Getting this wrong in
 * either direction is a data loss bug — a dropped message or a duplicate one.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetFreezeStore } from '../src/client/freeze-store.ts'
import {
  freezeQueue, rebuildQueue, recoverySnapshot, resendRow, resetQueueTransactions, resumeQueue,
} from '../src/client/queue-transactions.ts'

beforeEach(() => {
  resetFreezeStore()
  resetQueueTransactions()
  sessionStorage.clear()
})

const row = { id: 'original-queue-id', text: 'must survive' }

/** A host whose removal RPC always loses its receipt. */
function host(commits = true) {
  const rows = new Set([row.id])
  return {
    rows,
    updateQueue: vi.fn(async () => {
      if (commits) rows.delete(row.id)
      throw new Error('receipt lost')
    }),
    readQueueRow: vi.fn(async (): Promise<'queued' | 'removed' | 'claimed'> => rows.has(row.id) ? 'queued' : 'removed'),
    send: vi.fn(async (_text: string) => undefined),
    cancel: vi.fn(async () => undefined),
  }
}

const operations = {
  freeze: (p: ReturnType<typeof host>) => freezeQueue('s', [row], new Set(), p),
  revoke: (p: ReturnType<typeof host>) => resendRow('s', row, false, p),
  reorder: (p: ReturnType<typeof host>) => rebuildQueue('s', [row], [row], p),
  interrupt: (p: ReturnType<typeof host>) => rebuildQueue('s', [row], [row], p, true),
}

describe('ambiguous removal', () => {
  it.each(Object.entries(operations))('%s keeps a committed removal and replays it exactly once', async (_name, operation) => {
    const p = host()
    await expect(operation(p)).rejects.toThrow()
    // The host did commit: the message exists nowhere else now.
    expect(p.rows.size).toBe(0)
    expect(recoverySnapshot('s').map(entry => entry.text)).toEqual([row.text])
    expect(JSON.parse(sessionStorage.getItem('dsh-input-traffic:rc2-recovery:v1')!).s[0].text).toBe(row.text)
    expect(p.send).not.toHaveBeenCalled()
    await resumeQueue('s', p)
    expect(p.send).toHaveBeenCalledTimes(1)
    expect(p.send).toHaveBeenCalledWith(row.text)
  })

  it.each(Object.entries(operations))('%s drops the copy when the removal never committed', async (_name, operation) => {
    const p = host(false)
    await expect(operation(p)).rejects.toThrow()
    // Still in the host queue → replaying would duplicate it.
    expect(p.rows.size).toBe(1)
    expect(recoverySnapshot('s')).toEqual([])
    await resumeQueue('s', p)
    expect(p.send).not.toHaveBeenCalled()
  })

  it('persists the original id before removal and blocks replay until the host can be checked', async () => {
    const p = host()
    p.updateQueue.mockImplementation(async () => {
      const saved = JSON.parse(sessionStorage.getItem('dsh-input-traffic:rc2-recovery:v1')!).s[0]
      // The ORIGINAL id is on disk before the removal request leaves.
      expect(saved).toMatchObject({ text: row.text, queueId: row.id, removalPending: true })
      p.rows.clear()
      throw new Error('receipt lost')
    })
    p.readQueueRow.mockRejectedValue(new Error('offline'))
    await expect(operations.freeze(p)).rejects.toThrow()
    expect(recoverySnapshot('s')[0]).toMatchObject({ queueId: row.id, removalPending: true })
    // An unreadable host is not proof of anything: refuse to resend.
    await expect(resumeQueue('s', p)).rejects.toThrow('QUEUE_REMOVAL_UNCONFIRMED')
    expect(p.send).not.toHaveBeenCalled()
    vi.resetModules()
    const restored = await import('../src/client/queue-transactions.ts')
    expect(restored.recoverySnapshot('s')[0]).toMatchObject({ queueId: row.id, removalPending: true })
    p.readQueueRow.mockResolvedValue('removed')
    await restored.resumeQueue('s', p)
    expect(p.send).toHaveBeenCalledTimes(1)
    expect(p.send).toHaveBeenCalledWith(row.text)
  })

  it('never replays an occurrence the host already claimed', async () => {
    const p = host()
    p.readQueueRow.mockResolvedValue('claimed')
    await expect(operations.freeze(p)).rejects.toThrow()
    await resumeQueue('s', p)
    expect(p.send).not.toHaveBeenCalled()
    expect(recoverySnapshot('s')).toEqual([])
  })

  it('keeps the copy when the host exposes no reconciliation face at all', async () => {
    const p = host()
    delete (p as { readQueueRow?: unknown }).readQueueRow
    await expect(operations.freeze(p)).rejects.toThrow()
    expect(recoverySnapshot('s').map(entry => entry.text)).toEqual([row.text])
    await expect(resumeQueue('s', p)).rejects.toThrow('QUEUE_REMOVAL_UNCONFIRMED')
    expect(p.send).not.toHaveBeenCalled()
  })
})
