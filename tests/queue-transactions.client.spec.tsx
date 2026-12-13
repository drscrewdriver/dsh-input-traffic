/**
 * Transaction-kernel tests: the six invariants that make a queue mutation
 * recoverable. Each one fails if the corresponding guard is removed.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { freezeStore, pushPending, resetFreezeStore } from '../src/client/freeze-store.ts'
import {
  QueueTransactionError, freezeQueue, initRecoveryPersistence, isQueueTransactionActive, recoveriesForMount,
  recoverySnapshot, rebuildQueue, resendRow, resetQueueTransactions, resumeQueue, runQueueTransaction,
} from '../src/client/queue-transactions.ts'
import { sendAtSafePoint } from '../src/client/rc2-session-port.ts'

beforeEach(() => {
  resetFreezeStore()
  resetQueueTransactions()
  sessionStorage.clear()
})

const rows = [{ id: 'a', text: 'one' }, { id: 'b', text: 'two' }]

function port() {
  return {
    updateQueue: vi.fn().mockResolvedValue(undefined),
    send: vi.fn().mockResolvedValue(undefined),
    sendSteer: vi.fn().mockResolvedValue(undefined),
    cancel: vi.fn().mockResolvedValue(undefined),
    setComposerBlock: vi.fn(),
  }
}

describe('queue transactions', () => {
  it('preserves a row before its removal request and keeps successful removals on a partial failure', async () => {
    const p = port()
    let release: () => void = () => undefined
    p.updateQueue
      .mockImplementationOnce(() => new Promise<void>(resolve => { release = resolve }))
      .mockRejectedValueOnce(new Error('offline'))
    Object.assign(p, { readQueueRow: async () => 'queued' as const })
    const pending = freezeQueue('s', rows, new Set(), p)
    // The store already carries both texts under their ORIGINAL ids while the
    // first removal is still in flight: a crash here loses nothing.
    await Promise.resolve()
    expect(recoverySnapshot('s')).toEqual([
      { text: 'one', tier: 'queue', queueId: 'a', removalPending: true },
      { text: 'two', tier: 'queue', queueId: 'b', removalPending: true },
    ])
    await expect(freezeQueue('s', rows, new Set(), p)).rejects.toThrow('QUEUE_TRANSACTION_BUSY')
    release()
    await expect(pending).rejects.toThrow('QUEUE_FREEZE_PARTIAL')
    // Row a committed, row b's removal is ambiguous and the host still lists it.
    expect(recoverySnapshot('s').map(entry => entry.text)).toEqual(['one'])
  })

  it('never replays a claimed row and keeps the already detached prefix', async () => {
    const p = port()
    p.updateQueue.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('queue-item-not-found'))
    await expect(rebuildQueue('s', rows, [...rows].reverse(), p)).rejects.toThrow('QUEUE_REORDER_PRESERVED')
    expect(p.send).not.toHaveBeenCalled()
    expect(recoverySnapshot('s').map(entry => entry.text)).toEqual(['one'])
  })

  it('refuses non-text and duplicate rows before any removal', async () => {
    const p = port()
    await expect(freezeQueue('s', [{ id: 'a', text: null }], new Set(), p)).rejects.toThrow('QUEUE_NON_TEXT_PRESERVED')
    await expect(freezeQueue('s', [{ id: 'a', text: 'x' }, { id: 'a', text: 'y' }], new Set(), p)).rejects.toThrow('QUEUE_DUPLICATE_ID')
    expect(p.updateQueue).not.toHaveBeenCalled()
  })

  it('a failed cancellation cannot remove rows', async () => {
    const p = port()
    p.cancel.mockRejectedValue(new Error('cannot cancel'))
    await expect(rebuildQueue('s', rows, rows, p, true)).rejects.toThrow('QUEUE_REORDER_PRESERVED')
    expect(p.updateQueue).not.toHaveBeenCalled()
  })

  it('commits only acknowledged sends and preserves the unsent suffix', async () => {
    const p = port()
    await freezeQueue('s', rows, new Set(['a']), p)
    p.send.mockRejectedValueOnce(new Error('lost ack'))
    await expect(resumeQueue('s', p)).rejects.toThrow('QUEUE_RESUME_PRESERVED')
    // The yellow row went through the steer face, the green one failed.
    expect(p.sendSteer).toHaveBeenCalledWith('one')
    expect(recoverySnapshot('s')).toEqual([{ text: 'two', tier: 'queue' }])
    expect(freezeStore.getSnapshot('s').frozen).toBe(true)
    await resumeQueue('s', p)
    expect(freezeStore.getSnapshot('s')).toEqual({ frozen: false, pending: [] })
  })

  it('keeps frozen input appended before resume in FIFO order across a reload', async () => {
    const p = port()
    await freezeQueue('s', [rows[0]!], new Set(), p)
    pushPending('s', 'new input')
    const saved = JSON.parse(sessionStorage.getItem('dsh-input-traffic:rc2-recovery:v1')!)
    expect(saved.s.map((entry: { text: string }) => entry.text)).toEqual(['one', 'new input'])
    vi.resetModules()
    const restored = await import('../src/client/queue-transactions.ts')
    expect(restored.recoverySnapshot('s').map(entry => entry.text)).toEqual(['one', 'new input'])
    await restored.resumeQueue('s', p)
    expect(p.send.mock.calls.map(call => call[0])).toEqual(['one', 'new input'])
  })

  it('a frozen session refuses a resend instead of detaching a second copy', async () => {
    const p = port()
    await freezeQueue('s', [rows[0]!], new Set(), p)
    await expect(resendRow('s', rows[0]!, false, p)).rejects.toThrow('QUEUE_RECOVERY_PENDING')
  })

  it('reports the transaction as active while it runs', async () => {
    let seen = false
    await runQueueTransaction('s', async () => {
      seen = isQueueTransactionActive('s')
    })
    expect(seen).toBe(true)
    expect(isQueueTransactionActive('s')).toBe(false)
    // Reentry is refused with a typed error, not a bare Error.
    await expect(runQueueTransaction('s', () => runQueueTransaction('s', async () => undefined)))
      .rejects.toBeInstanceOf(QueueTransactionError)
  })
})

describe('steer admission', () => {
  it('delivers through the session face in steer mode', async () => {
    const prompt = vi.fn().mockResolvedValue({ ok: true })
    const sessions = { scopeOf: () => 's', binding: () => ({ session: { prompt } }) }
    await sendAtSafePoint({}, sessions, 'hello')
    expect(prompt).toHaveBeenCalledWith([{ type: 'text', text: 'hello' }], 'steer')
  })

  it('refuses an unsuccessful admission instead of falling back to conversation.send', async () => {
    const prompt = vi.fn().mockResolvedValue({ ok: false, error: { code: 'busy' } })
    const sessions = { scopeOf: () => 's', binding: () => ({ session: { prompt } }) }
    await expect(sendAtSafePoint({}, sessions, 'again')).rejects.toThrow('STEER_ADMISSION_FAILED:busy')
  })

  it('requires a session scope and a retained binding', async () => {
    const sessions = { scopeOf: () => undefined, binding: () => undefined }
    await expect(sendAtSafePoint({}, sessions, 'x')).rejects.toThrow('STEER_REQUIRES_SESSION_SCOPE')
    const scoped = { scopeOf: () => 's', binding: () => undefined }
    await expect(sendAtSafePoint({}, scoped, 'x')).rejects.toThrow('STEER_SESSION_NOT_RETAINED')
  })
})

describe('transient mutations never freeze the session', () => {
  it('leaves a successful resend unfrozen, unblocked and without a recovery copy', async () => {
    const p = port()
    await resendRow('s', { id: 'a', text: 'one' }, false, p)
    expect(freezeStore.getSnapshot('s').frozen).toBe(false)
    expect(recoverySnapshot('s')).toEqual([])
    expect(p.setComposerBlock).toHaveBeenLastCalledWith(undefined)
  })

  it('releases the composer when a resend cannot be admitted', async () => {
    const p = port()
    p.send.mockRejectedValueOnce(new Error('offline'))
    await expect(resendRow('s', { id: 'a', text: 'one' }, false, p)).rejects.toThrow('QUEUE_RESEND_PRESERVED')
    // The text is preserved for a later resume, but the session is not frozen:
    // the waiting queue must keep accepting new input.
    expect(freezeStore.getSnapshot('s').frozen).toBe(false)
    expect(p.setComposerBlock).toHaveBeenLastCalledWith(undefined)
  })

  it('keeps a reorder that lost a row unfrozen and unblocked', async () => {
    const p = port()
    p.updateQueue.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('queue-item-not-found'))
    await expect(rebuildQueue('s', rows, [...rows].reverse(), p)).rejects.toThrow('QUEUE_REORDER_PRESERVED')
    expect(freezeStore.getSnapshot('s').frozen).toBe(false)
    expect(p.setComposerBlock).toHaveBeenLastCalledWith(undefined)
  })

  it('ignores a saved copy that holds no rows instead of raising a freeze', () => {
    sessionStorage.setItem('dsh-input-traffic:rc2-recovery:v1', JSON.stringify({ s: [] }))
    initRecoveryPersistence()
    expect(freezeStore.getSnapshot('s').frozen).toBe(false)
    expect(recoveriesForMount()).toEqual([])
  })
})
