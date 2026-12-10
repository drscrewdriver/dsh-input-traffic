import { beforeEach, expect, it, vi } from 'vitest'
import { resetFreezeStore } from '../src/client/freeze-store.ts'
import { freezeQueue, rebuildQueue, recoverySnapshot, resendRow, resetQueueTransactions, resumeQueue } from '../src/client/queue-transactions.ts'

beforeEach(() => { resetFreezeStore(); resetQueueTransactions(); sessionStorage.clear() })
const row = { id: 'original-queue-id', text: 'must survive' }
const operations = {
  freeze: (p: ReturnType<typeof host>) => freezeQueue('s', [row], new Set(), p),
  revoke: (p: ReturnType<typeof host>) => resendRow('s', row, false, p),
  reorder: (p: ReturnType<typeof host>) => rebuildQueue('s', [row], [row], p),
  interrupt: (p: ReturnType<typeof host>) => rebuildQueue('s', [row], [row], p, true),
}
function host(commits = true) {
  const rows = new Set([row.id])
  return {
    rows,
    updateQueue: vi.fn(async () => { if (commits) rows.delete(row.id); throw new Error('receipt lost') }),
    readQueueRow: vi.fn(async (): Promise<'queued' | 'removed' | 'claimed'> => rows.has(row.id) ? 'queued' : 'removed'),
    send: vi.fn(async (_text: string) => {}),
    cancel: vi.fn(async () => {}),
  }
}
it.each(Object.entries(operations))('%s keeps a committed removal after its receipt is lost', async (_name, operation) => {
  const p = host()
  await expect(operation(p)).rejects.toThrow()
  console.log(`hostRows=${p.rows.size}, recoveryRows=${recoverySnapshot('s').length}`)
  expect(p.rows.size).toBe(0)
  expect(recoverySnapshot('s').map(entry => entry.text)).toEqual([row.text])
  expect(JSON.parse(sessionStorage.getItem('dsh-input-traffic:rc2-recovery:v1')!).s[0].text).toBe(row.text)
  expect(p.send).not.toHaveBeenCalled()
  await resumeQueue('s', p)
  expect(p.send).toHaveBeenCalledExactlyOnceWith(row.text)
})
it.each(Object.entries(operations))('%s removes the recovery duplicate when deletion never committed', async (_name, operation) => {
  const p = host(false)
  await expect(operation(p)).rejects.toThrow()
  expect(p.rows.size).toBe(1)
  expect(recoverySnapshot('s')).toEqual([])
  await resumeQueue('s', p)
  expect(p.send).not.toHaveBeenCalled()
})
it('persists the original ID before removal and blocks replay until the host can be checked', async () => {
  const p = host()
  p.updateQueue.mockImplementation(async () => {
    const saved = JSON.parse(sessionStorage.getItem('dsh-input-traffic:rc2-recovery:v1')!).s[0]
    expect(saved).toMatchObject({ text: row.text, queueId: row.id, removalPending: true })
    p.rows.clear()
    throw new Error('receipt lost')
  })
  p.readQueueRow.mockRejectedValue(new Error('offline'))
  await expect(operations.freeze(p)).rejects.toThrow()
  expect(recoverySnapshot('s')[0]).toMatchObject({ queueId: row.id, removalPending: true })
  await expect(resumeQueue('s', p)).rejects.toThrow()
  expect(p.send).not.toHaveBeenCalled()
  vi.resetModules()
  const restored = await import('../src/client/queue-transactions.ts')
  expect(restored.recoverySnapshot('s')[0]).toMatchObject({ queueId: row.id, removalPending: true })
  p.readQueueRow.mockResolvedValue('removed')
  await restored.resumeQueue('s', p)
  expect(p.send).toHaveBeenCalledExactlyOnceWith(row.text)
})
it('does not replay an original occurrence already claimed by the host', async () => {
  const p = host()
  p.readQueueRow.mockResolvedValue('claimed')
  await expect(operations.freeze(p)).rejects.toThrow()
  await resumeQueue('s', p)
  expect(p.send).not.toHaveBeenCalled()
  expect(recoverySnapshot('s')).toEqual([])
})
