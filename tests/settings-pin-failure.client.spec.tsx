/**
 * Settings-pin failure surfacing (both durable-settings arms).
 *
 * `registerSettingsFaces` fires the busy-Enter pin with `void handle.set(...)`,
 * so a rejected write produced no observable effect at all: the plugin behaved
 * as if pinned while the host kept its own value. Each arm now forwards the
 * rejection to `deps.onError`, and the plugin half logs it instead of failing
 * silently. These assertions fail if either `.catch` is removed.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import { registerSettingsFaces } from '../src/client/compat.ts'

/** Build a context whose `inject` resolves exactly the named services. */
function makeCtx(services: Record<string, unknown>): ClientContext {
  return {
    inject: (names: string[], cb: (scope: Record<string, unknown>) => void): (() => void) => {
      if (names.every((n) => services[n] !== undefined)) {
        cb(Object.fromEntries(names.map((n) => [n, services[n]])))
      }
      return () => {}
    },
  } as unknown as ClientContext
}

/** A settings document handle whose write always rejects. */
function rejectingHandle(error: Error) {
  return {
    set: () => Promise.reject(error),
    getSnapshot: () => ({ status: 'ready', value: { busyEnter: 'queue' }, writable: true }),
    subscribe: () => () => {},
  }
}

/** Flush the microtask queue so a rejected `set()` reaches its `.catch`. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('settings pin failure surfacing', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('reports a rejected pin from the configForms arm (0.1.7+)', async () => {
    const boom = new Error('settings revision conflict')
    const onError = vi.fn()
    const onScope = vi.fn()
    const ctx = makeCtx({ configForms: { get: () => rejectingHandle(boom) } })
    registerSettingsFaces(ctx, { namespace: 'ui-conversation', field: 'busyEnter', value: 'queue', onScope, onError })
    await flush()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0]?.[0]).toBe(boom)
    // The scope is still handed over: a failed pin must not blind the card.
    expect(onScope).toHaveBeenCalledTimes(1)
  })

  it('reports a rejected pin from the settingsScope arm (<=0.1.5)', async () => {
    const boom = new Error('write refused')
    const onError = vi.fn()
    const ctx = makeCtx({ settingsScope: { bind: () => rejectingHandle(boom) } })
    registerSettingsFaces(ctx, { namespace: 'ui-conversation', field: 'busyEnter', value: 'queue', onScope: () => {}, onError })
    await flush()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0]?.[0]).toBe(boom)
  })

  it('stays quiet and hands over the scope when the pin succeeds', async () => {
    const onError = vi.fn()
    const onScope = vi.fn()
    const ctx = makeCtx({
      configForms: {
        get: () => ({
          set: () => Promise.resolve(true),
          getSnapshot: () => ({ status: 'ready', value: { busyEnter: 'queue' }, writable: true }),
          subscribe: () => () => {},
        }),
      },
    })
    registerSettingsFaces(ctx, { namespace: 'ui-conversation', field: 'busyEnter', value: 'queue', onScope, onError })
    await flush()
    expect(onError).not.toHaveBeenCalled()
    expect(onScope).toHaveBeenCalledTimes(1)
  })

  it('leaves onError optional: an absent callback must not turn a failure into a rejection', async () => {
    const ctx = makeCtx({ configForms: { get: () => rejectingHandle(new Error('nope')) } })
    expect(() => registerSettingsFaces(ctx, { namespace: 'ui-conversation', field: 'busyEnter', value: 'queue', onScope: () => {} })).not.toThrow()
    await flush()
  })
})
