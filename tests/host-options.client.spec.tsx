/**
 * Optional entry options: the node half serves them, the client reads them
 * once, and the family-host claim honours a configured rank. Every option is
 * absent by default and absent keeps the stock behavior.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerOptionsRoute } from '../src/bridge.js'
import { normalizeOptions, OPTIONS_ROUTE } from '../src/options.ts'
import { alertPinFailure, loadHostOptions, PIN_FAILURE_ALERT } from '../src/client/host-options.ts'
import { claimFamilyHostIfOrphaned, FAMILY_CLAIM_DELAY_MS, type FamilyHostSlots } from '../src/client/family-host.ts'
import { showOfficialQueueDock } from '../src/client/steer-queue-dock.tsx'

function fakeSlots() {
  const registered: unknown[] = []
  const slots: FamilyHostSlots = {
    inject: () => undefined,
    register: (options) => {
      registered.push(options)
      return () => undefined
    },
    entries: () => [],
    subscribe: () => () => undefined,
  }
  return { slots, registered }
}

describe('normalizeOptions', () => {
  it('keeps a positive integer familyClaimRank and drops everything else', () => {
    expect(normalizeOptions({ familyClaimRank: 2 })).toEqual({ familyClaimRank: 2 })
    for (const familyClaimRank of [0, -1, 1.5, '2', null]) {
      expect(normalizeOptions({ familyClaimRank })).toEqual({})
    }
    expect(normalizeOptions(undefined)).toEqual({})
  })

  it('pinFailureAlert only turns on for literal true', () => {
    expect(normalizeOptions({ pinFailureAlert: true })).toEqual({ pinFailureAlert: true })
    expect(normalizeOptions({ pinFailureAlert: 'yes' })).toEqual({})
  })

  it('officialDockFallback only turns on for literal true', () => {
    expect(normalizeOptions({ officialDockFallback: true })).toEqual({ officialDockFallback: true })
    for (const officialDockFallback of [false, 'true', 1]) {
      expect(normalizeOptions({ officialDockFallback })).toEqual({})
    }
  })
})

describe('pin failure alert', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('alerts only when the option is on', () => {
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => undefined)
    alertPinFailure({})
    expect(alert).not.toHaveBeenCalled()
    alertPinFailure({ pinFailureAlert: true })
    expect(alert).toHaveBeenCalledWith(PIN_FAILURE_ALERT)
  })
})

describe('official dock fallback', () => {
  const HIDE = 'style[data-plugin-css="dsh-input-traffic/hide-official-steer"]'

  it('the hide rule is installed by default and showOfficialQueueDock removes it', () => {
    expect(document.querySelector(HIDE)).not.toBeNull()
    showOfficialQueueDock()
    expect(document.querySelector(HIDE)).toBeNull()
    showOfficialQueueDock()
  })
})

describe('registerOptionsRoute', () => {
  function call(handler: (req: unknown, res: unknown) => void, method: string) {
    const out: { code: number; body: unknown } = { code: 0, body: undefined }
    handler({ method }, {
      writeHead(code: number) { out.code = code },
      end(payload?: string) { out.body = payload === undefined ? undefined : JSON.parse(payload) },
    })
    return out
  }

  it('serves the normalized options on GET and refuses other methods', () => {
    const routes = new Map<string, (req: unknown, res: unknown) => void>()
    const off = registerOptionsRoute({
      register(route: { path: string; handler: (req: unknown, res: unknown) => void }) {
        routes.set(route.path, route.handler)
        return () => { routes.delete(route.path) }
      },
    }, { familyClaimRank: 2 })
    const handler = routes.get(OPTIONS_ROUTE)!
    expect(call(handler, 'GET')).toEqual({ code: 200, body: { ok: true, value: { familyClaimRank: 2 } } })
    expect(call(handler, 'POST').code).toBe(405)
    off?.()
    expect(routes.size).toBe(0)
  })

  it('is inert without a webServer', () => {
    expect(registerOptionsRoute(undefined, {})).toBeUndefined()
    expect(registerOptionsRoute({}, {})).toBeUndefined()
  })
})

describe('loadHostOptions', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  it('fills current from the node half reply', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, value: { familyClaimRank: 3 } }) })))
    const ref = loadHostOptions()
    expect(ref.current).toEqual({})
    await vi.waitFor(() => expect(ref.current).toEqual({ familyClaimRank: 3 }))
    await expect(ref.ready).resolves.toEqual({ familyClaimRank: 3 })
  })

  it('keeps defaults when the route is missing or the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })))
    const missing = loadHostOptions()
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    const failed = loadHostOptions()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(missing.current).toEqual({})
    expect(failed.current).toEqual({})
    await expect(missing.ready).resolves.toEqual({})
    await expect(failed.ready).resolves.toEqual({})
  })
})

describe('family host claim rank', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('claims at the default moment when no rank is configured', () => {
    const { slots, registered } = fakeSlots()
    claimFamilyHostIfOrphaned(slots, () => false, () => 'x', '[t]')
    vi.advanceTimersByTime(FAMILY_CLAIM_DELAY_MS + 1)
    expect(registered).toHaveLength(1)
  })

  it('a configured rank of 2 waits one more step before claiming', () => {
    const { slots, registered } = fakeSlots()
    claimFamilyHostIfOrphaned(slots, () => false, () => 'x', '[t]', undefined, () => 2)
    vi.advanceTimersByTime(FAMILY_CLAIM_DELAY_MS + 1)
    expect(registered).toHaveLength(0)
    vi.advanceTimersByTime(900)
    expect(registered).toHaveLength(1)
  })

  it('an owner that appears during the extra wait keeps the plugin a member', () => {
    const { slots, registered } = fakeSlots()
    let held = false
    claimFamilyHostIfOrphaned(slots, () => held, () => 'x', '[t]', undefined, () => 2)
    vi.advanceTimersByTime(FAMILY_CLAIM_DELAY_MS + 1)
    held = true
    vi.advanceTimersByTime(900)
    expect(registered).toHaveLength(0)
  })

  it('dispose during the extra wait cancels the claim', () => {
    const { slots, registered } = fakeSlots()
    const dispose = claimFamilyHostIfOrphaned(slots, () => false, () => 'x', '[t]', undefined, () => 3)
    vi.advanceTimersByTime(FAMILY_CLAIM_DELAY_MS + 1)
    dispose()
    vi.advanceTimersByTime(5000)
    expect(registered).toHaveLength(0)
  })
})
