import { beforeEach, expect, it, vi } from 'vitest'
import { freezeStore, resetFreezeStore, pushPending } from '../src/client/freeze-store.ts'
import { freezeQueue, resumeQueue, resendRow, rebuildQueue, resetQueueTransactions } from '../src/client/queue-transactions.ts'
import { sendAtSafePoint } from '../src/client/rc2-session-port.ts'
import { registerSettingsFaces } from '../src/client/compat.ts'

beforeEach(() => { resetFreezeStore(); resetQueueTransactions(); sessionStorage.clear() })
const rows = [{ id: 'a', text: 'one' }, { id: 'b', text: 'two' }]
function port() {
  return { updateQueue: vi.fn().mockResolvedValue(undefined), send: vi.fn().mockResolvedValue(undefined), sendSteer: vi.fn().mockResolvedValue(undefined), cancel: vi.fn().mockResolvedValue(undefined), setComposerBlock: vi.fn() }
}
it('keeps successful removals on partial freeze failure and rejects reentry', async () => {
  const p = port()
  let release!: () => void
  p.updateQueue.mockImplementationOnce(() => new Promise<void>(r => { release = r })).mockRejectedValueOnce(new Error('offline'))
  Object.assign(p, { readQueueRow: async () => 'queued' as const })
  const pending = freezeQueue('s', rows, new Set(), p)
  await expect(freezeQueue('s', rows, new Set(), p)).rejects.toThrow('QUEUE_TRANSACTION_BUSY')
  release()
  await expect(pending).rejects.toThrow('QUEUE_FREEZE_PARTIAL')
  expect(freezeStore.getSnapshot('s').pending).toEqual([{ text: 'one', tier: 'queue' }])
})
it('never replays a claimed row and keeps the already detached prefix', async () => {
  const p = port()
  p.updateQueue.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('queue-item-not-found'))
  await expect(rebuildQueue('s', rows, [...rows].reverse(), p)).rejects.toThrow('QUEUE_REORDER_PRESERVED')
  expect(p.send).not.toHaveBeenCalled()
  expect(freezeStore.getSnapshot('s').pending).toEqual([{ text: 'one', tier: 'queue' }])
})
it('failed revoke resend preserves the removed message', async () => {
  const p = port(); p.send.mockRejectedValue(new Error('offline'))
  await expect(resendRow('s', rows[0]!, false, p)).rejects.toThrow('QUEUE_RESEND_PRESERVED')
  expect(freezeStore.getSnapshot('s').pending[0]?.text).toBe('one')
})
it('cancel failure cannot remove rows and successful resume commits only acknowledged sends', async () => {
  const p = port(); p.cancel.mockRejectedValue(new Error('cannot cancel'))
  await expect(rebuildQueue('s', rows, rows, p, true)).rejects.toThrow('cannot cancel')
  expect(p.updateQueue).not.toHaveBeenCalled()
  await freezeQueue('s', rows, new Set(['a']), p)
  p.send.mockRejectedValueOnce(new Error('lost ack'))
  await expect(resumeQueue('s', p)).rejects.toThrow('QUEUE_RESUME_PRESERVED')
  expect(p.sendSteer).toHaveBeenCalledWith('one')
  expect(freezeStore.getSnapshot('s').pending).toEqual([{ text: 'two', tier: 'queue' }])
  await resumeQueue('s', p)
  expect(freezeStore.getSnapshot('s')).toEqual({ frozen: false, pending: [] })
})
it('frozen input appended before resume stays in FIFO and survives tab reload', async () => {
  const p = port()
  await freezeQueue('persist', [rows[0]!], new Set(), p)
  pushPending('persist', 'new input')
  const saved = sessionStorage.getItem('dsh-input-traffic:rc2-recovery:v1')
  expect(JSON.parse(saved!)).toEqual({ persist: [{ text: 'one', tier: 'queue' }, { text: 'new input', tier: 'queue' }] })
  vi.resetModules()
  const restored = await import('../src/client/queue-transactions.ts')
  expect(restored.recoverySnapshot('persist')).toEqual([{ text: 'one', tier: 'queue' }, { text: 'new input', tier: 'queue' }])
  await restored.resumeQueue('persist', p)
  expect(p.send.mock.calls.map(call => call[0])).toEqual(['one', 'new input'])
})
it('safe point calls session prompt in steer mode and refuses unsuccessful admission', async () => {
  const prompt = vi.fn().mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false, error: { code: 'busy' } })
  const sessions = { scopeOf: () => 's', binding: () => ({ session: { prompt } }) }
  await sendAtSafePoint({}, sessions, 'hello')
  expect(prompt).toHaveBeenCalledWith([{ type: 'text', text: 'hello' }], 'steer')
  await expect(sendAtSafePoint({}, sessions, 'again')).rejects.toThrow('STEER_ADMISSION_FAILED:busy')
})
it.each(['configForms', 'settingsScope'])('reports a rejected durable setting write through %s', async name => {
  const onError = vi.fn()
  const handle = { set: () => Promise.reject(new Error('disk full')) }
  const ctx = { inject: (names: string[], callback: (scope: object) => void) => {
    if (names[0] === name) callback({ [name]: name === 'configForms' ? { get: () => handle } : { bind: () => handle } })
  } }
  registerSettingsFaces(ctx as never, { namespace: 'ui-conversation', field: 'busyEnter', value: 'queue', onScope: () => {}, onError })
  await Promise.resolve()
  expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'disk full' }))
})
