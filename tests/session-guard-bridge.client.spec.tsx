/**
 * Fail-open contract of the session-guard passthrough bridge.
 *
 * input-traffic only enhances freezing locally: the server-side gate lives in the
 * dsh-session-guard plugin, and this bridge calls it best-effort. The load-bearing
 * rule is that a missing plugin (404 route, transport error, malformed body) is
 * never surfaced as a rejection - freezing must keep working when the guard is not
 * installed. The other half is the exact wire shape, because the guard reads the
 * action name from it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sessionGuardResume, sessionGuardStopNextTurn } from '../src/client/session-guard-bridge.ts'

type Reply = { ok: boolean; body?: unknown; json?: () => Promise<unknown> }

function reply(init: Reply): Record<string, unknown> {
  return { ok: init.ok, json: init.json ?? (async () => init.body) }
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function sentBody(): Record<string, unknown> {
  const call = fetchMock.mock.calls[0] as [string, { method: string; headers: Record<string, string>; body: string }]
  return JSON.parse(call[1].body) as Record<string, unknown>
}

describe('session-guard passthrough bridge', () => {
  it('posts stopNextTurn to the guard rpc route and reports success', async () => {
    fetchMock.mockResolvedValue(reply({ ok: true, body: { ok: true } }))
    await expect(sessionGuardStopNextTurn('s-1')).resolves.toBe(true)
    const call = fetchMock.mock.calls[0] as [string, { method: string; headers: Record<string, string> }]
    expect(call[0]).toBe('/session-guard/rpc')
    expect(call[1].method).toBe('POST')
    expect(call[1].headers['content-type']).toBe('application/json')
    expect(sentBody()).toEqual({ sessionId: 's-1', action: 'stopNextTurn' })
  })

  it('posts the resume action for the resume entry point', async () => {
    fetchMock.mockResolvedValue(reply({ ok: true, body: { ok: true } }))
    await expect(sessionGuardResume('s-2')).resolves.toBe(true)
    expect(sentBody()).toEqual({ sessionId: 's-2', action: 'resume' })
  })

  it('reports failure without reading the body when the route is missing', async () => {
    const json = vi.fn(async () => ({ ok: true }))
    fetchMock.mockResolvedValue(reply({ ok: false, json }))
    await expect(sessionGuardStopNextTurn('s-1')).resolves.toBe(false)
    expect(json).not.toHaveBeenCalled()
  })

  it('accepts only a literal ok:true in the response body', async () => {
    fetchMock.mockResolvedValue(reply({ ok: true, body: { ok: false } }))
    await expect(sessionGuardResume('s-1')).resolves.toBe(false)
    fetchMock.mockResolvedValue(reply({ ok: true, body: { ok: 'true' } }))
    await expect(sessionGuardStopNextTurn('s-1')).resolves.toBe(false)
  })

  it('fails open when the response body cannot be parsed', async () => {
    fetchMock.mockResolvedValue(reply({ ok: true, json: async () => { throw new SyntaxError('bad json') } }))
    await expect(sessionGuardStopNextTurn('s-1')).resolves.toBe(false)
  })

  it('fails open instead of rejecting when the guard plugin is not installed', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(sessionGuardStopNextTurn('s-1')).resolves.toBe(false)
    await expect(sessionGuardResume('s-1')).resolves.toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('advertises the bridge so the guard client drops its fallback button', () => {
    expect(globalThis.__DSH_SESSION_GUARD_BRIDGE__).toBe(true)
  })
})
