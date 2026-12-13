/**
 * Registration-shape tests for the client `apply()`.
 *
 * The queue strip must BOTH win the official `queue` cell and render as the
 * bottom-most entry of the `conversation.input.dock` band, because those are
 * two independent mechanisms: a list slot's display position is decided by
 * `order` alone (`ui-renderer/src/client/scoped-slots.tsx` sorts the shadowing
 * winners by `order`), while `priority` only picks the winner of a shared cell
 * id. Regression guard for dsh-perm-gate's notice strip (order 30) landing
 * between the queue strip and the composer card.
 *
 * The settings-face tests cover the compat waist's three postures: modern
 * hosts (`configForms`), pre-0.1.7 hosts (`settingsScope`), and hosts with
 * neither (the plugin must stay inert on that face, never throw).
 */
import { describe, expect, it, vi } from 'vitest'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import { apply, QUEUE_DOCK_ORDER } from '../src/client/index.ts'

/** The registration options this plugin passes; a subset of the slot contract. */
interface Registration {
  name: string
  id?: string
  order?: number
  priority?: number
}

/** Which durable-settings service the fake host carries. */
type SettingsLine = 'configForms' | 'settingsScope' | 'none'

/** One recorded busy-Enter pin. */
interface PinRecord { via: SettingsLine; namespace: string; field: string; value: unknown }

/**
 * Build a client root context that records every `slots.register` call and
 * every settings pin. `inject(services, cb)` mimics cordis: the callback runs
 * synchronously with the resolved services when all of them exist, and the
 * fiber merely pends (callback never runs) when one is missing.
 */
function makeCtx(settings: SettingsLine = 'configForms'): {
  ctx: ClientContext
  registrations: Registration[]
  pins: PinRecord[]
} {
  const registrations: Registration[] = []
  const pins: PinRecord[] = []
  const recordPin = (via: SettingsLine) => (specOrNs: { namespace: string } | string) => {
    const namespace = typeof specOrNs === 'string' ? specOrNs : specOrNs.namespace
    return {
      set: async (field: string, value: unknown): Promise<boolean> => {
        pins.push({ via, namespace, field, value })
        return true
      },
      getSnapshot: () => ({ status: 'ready', value: { busyEnter: 'queue' }, writable: true }),
      subscribe: () => () => {},
    }
  }
  const services: Record<string, unknown> = {}
  if (settings === 'configForms') services.configForms = { get: recordPin('configForms') }
  if (settings === 'settingsScope') services.settingsScope = { bind: recordPin('settingsScope') }
  const ctx = {
    effect: (fn: () => unknown): (() => void) => {
      const cleanup = fn()
      return typeof cleanup === 'function' ? cleanup : () => {}
    },
    on: () => () => {},
    get: () => undefined,
    inject: (names: string[], cb: (...resolved: unknown[]) => void): (() => void) => {
      // cordis 真实形态：回调收到 scope 对象（服务按名取），不是裸服务。
      if (names.every((n) => services[n] !== undefined)) {
        cb(Object.fromEntries(names.map((n) => [n, services[n]])))
      }
      return () => {}
    },
    locale: { register: () => {}, bind: () => (key: string) => key },
    slots: {
      inject: (_name: string, fn: () => unknown) => {
        fn()
        return () => {}
      },
      register: (options: Registration) => {
        registrations.push(options)
        return () => {}
      },
    },
    sessions: { scope: () => undefined },
  }
  return { ctx: ctx as unknown as ClientContext, registrations, pins }
}

describe('client apply()', () => {
  it('registers the takeover slots plus the family settings tab (modern host)', () => {
    const { ctx, registrations } = makeCtx()
    apply(ctx)
    expect([...registrations.map(r => r.name)].sort()).toEqual([
      'conversation.input.dock',
      'conversation.input.right',
      'dsh-family.tab',
      'settings.general.item',
    ])
  })

  it('survives a host ctx that throws on an undeclared service read', () => {
    // 宿主 ctx 是带守卫的代理：读未出现在 `inject` 里的服务不是返回 undefined，
    // 而是抛 `cannot get property "remote" without inject`。0.7.26 在 apply() 顶部
    // 直接读了这个可选面，异常令整个客户端半区中断——dock/冻结按钮/钉值全没注册，
    // 而模块级 CSS 已经把官方 dock 设成 display:none，于是追加输入「进队但看不见」。
    const { ctx, registrations } = makeCtx()
    Object.defineProperty(ctx, 'remote', {
      configurable: true,
      get(): never {
        throw new Error('cannot get property "remote" without inject')
      },
    })
    expect(() => apply(ctx)).not.toThrow()
    expect([...registrations.map(r => r.name)].sort()).toEqual([
      'conversation.input.dock',
      'conversation.input.right',
      'dsh-family.tab',
      'settings.general.item',
    ])
  })

  it('wins the official queue cell and renders bottom-most in the band', () => {
    const { ctx, registrations } = makeCtx()
    apply(ctx)
    const dock = registrations.find(r => r.name === 'conversation.input.dock')
    expect(dock).toBeDefined()
    // The cell id is what shadows the official dock…
    expect(dock?.id).toBe('queue')
    // …priority -1 beats the official entry registered at the default 0…
    expect(dock?.priority).toBe(-1)
    // …and the display position comes from `order` alone, so it must clear
    // every known contributor of the band in BOTH releases: todo 0,
    // goal 10, official queue 20, dsh-perm-gate.notice 30.
    expect(dock?.order).toBe(QUEUE_DOCK_ORDER)
    expect(dock?.order).toBeGreaterThan(30)
  })

  it('mounts the freeze control without an owner-share dependency', () => {
    const { ctx, registrations } = makeCtx()
    apply(ctx)
    const right = registrations.find(r => r.name === 'conversation.input.right')
    expect(right).toBeDefined()
    // No `inject` owner data is requested for this slot beyond the session
    // scope; the 0.1.2 skeleton renders it with `{}`.
    expect(right?.priority).toBeUndefined()
  })

  it('shadows the official busy-Enter settings row', () => {
    const { ctx, registrations } = makeCtx()
    apply(ctx)
    const row = registrations.find(r => r.name === 'settings.general.item')
    expect(row?.id).toBe('composer-enter')
    expect(row?.priority).toBe(-1)
  })

  it('pins busyEnter through configForms on modern hosts and never touches settingsScope', () => {
    const { ctx, pins } = makeCtx('configForms')
    apply(ctx)
    expect(pins).toEqual([
      { via: 'configForms', namespace: 'ui-conversation', field: 'busyEnter', value: 'queue' },
    ])
  })

  it('pins busyEnter through settingsScope on pre-0.1.7 hosts', () => {
    const { ctx, pins, registrations } = makeCtx('settingsScope')
    apply(ctx)
    expect(pins).toEqual([
      { via: 'settingsScope', namespace: 'ui-conversation', field: 'busyEnter', value: 'queue' },
    ])
    // The family tab still registers — against the bind() scope.
    expect(registrations.map(r => r.name)).toContain('dsh-family.tab')
  })

  it('surfaces a rejected busyEnter pin instead of dropping it', async () => {
    // apply() 的钉值是 fire-and-forget（`void handle.set`）：写入被宿主拒绝时
    // 以前什么都不会发生——插件看起来钉住了，宿主还留着自己的值。现在失败经
    // compat 的 onError 浮到 apply 的 console.warn（桥轨早就这么做）。
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const boom = new Error('settings revision conflict')
    // 同一套 ctx，只把 configForms 句柄换成「写入必拒」的那份。
    const rejecting = makeCtx('configForms')
    const face = rejecting.ctx as unknown as {
      inject: (names: string[], cb: (scope: Record<string, unknown>) => void) => void
    }
    const resolveInject = face.inject
    face.inject = (names, cb) => resolveInject(names, (scope) => {
      cb({
        ...scope,
        configForms: {
          get: () => ({
            set: () => Promise.reject(boom),
            getSnapshot: () => ({ status: 'ready', value: { busyEnter: 'queue' }, writable: true }),
            subscribe: () => () => {},
          }),
        },
      })
    })
    apply(rejecting.ctx)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(warn).toHaveBeenCalled()
    expect(warn.mock.calls[0]?.[0]).toContain('busyEnter pin failed')
    expect(warn.mock.calls[0]?.[1]).toBe(boom)
    warn.mockRestore()
  })

  it('family tab registers unconditionally; scope falls back to the bridge when neither service exists', () => {
    // 2026-10-07 修复后契约：family.tab 是跨插件槽位（thinking-levels/接管节
    // 的 dsh-family.tab 账本），注册不依赖本仓的 settings 面——≤0.1.5 上
    // settingsScope 永不 resolve 曾把注册关进 onScope 回调导致家族节整节空白。
    // 2026-10-08 T20-b 增补：两服务皆缺的线上 scope 不再是 undefined 而是落到
    // 自家 webServer 桥（BridgeDocHandle），钉值改由桥在首拉 ready 后补发——
    // 本桩环境 fetch 不通 → 桥停在 error 态，原生钉计数仍为空、桥钉不触发。
    const { ctx, pins, registrations } = makeCtx('none')
    expect(() => apply(ctx)).not.toThrow()
    expect(pins).toEqual([])
    const family = registrations.find(r => r.name === 'dsh-family.tab') as
      (Registration & { inject?: () => Record<string, unknown> }) | undefined
    expect(family).toBeDefined()
    // inject 现读活引用：原生缺席时传桥句柄（pending/error 态由卡自身呈现）。
    const face = (family!['inject'] as () => Record<string, unknown>)()
    expect(face['scope']).toBeDefined()
    expect(registrations.map(r => r.name)).toEqual([
      'dsh-family.tab',
      'conversation.input.dock',
      'conversation.input.right',
      'settings.general.item',
    ])
  })
})

/**
 * Both injected faces carry the recoverable-queue verbs: the host read used to
 * settle an ambiguous removal, and a steer path that reaches the session face
 * instead of falling back to `conversation.send` (which would queue the text
 * for the NEXT TURN and silently lose the yellow tier's intent).
 */
describe('injected queue faces', () => {
  /** A ctx whose session scope resolves a conversation + a remote session face. */
  function makeSessionCtx() {
    const prompt = vi.fn().mockResolvedValue({ ok: true })
    const send = vi.fn().mockResolvedValue(undefined)
    // The host still lists the row: the face must report `queued`, never guess.
    const state = vi.fn().mockResolvedValue({ ok: true, value: { cursor: 7, queue: [{ id: 'row-1' }] } })
    const events = vi.fn().mockResolvedValue({ ok: true, value: { records: [], hasMore: false } })
    const base = makeCtx()
    const ctx = base.ctx as unknown as Record<string, unknown>
    ctx.remote = { session: { state, events } }
    ctx.sessions = {
      scope: () => ({ get: (name: string) => name === 'conversation' ? {
        updateQueue: async () => undefined,
        cancel: async () => undefined,
        send,
        blocks: { set: () => undefined },
        input: { for: () => ({ notify: () => undefined }) },
      } : undefined }),
      scopeOf: () => 's1',
      binding: () => ({ session: { prompt } }),
    }
    apply(base.ctx)
    return { ...base, prompt, send, state }
  }

  it('exposes readQueueRow on both faces, backed by the remote session read', async () => {
    const { registrations, state } = makeSessionCtx()
    for (const name of ['conversation.input.dock', 'conversation.input.right']) {
      const entry = registrations.find(r => r.name === name) as unknown as {
        inject?: (sessionId: string) => { readQueueRow?: (id: string) => Promise<string> }
      }
      const face = entry.inject?.('s1')
      expect(face?.readQueueRow, name).toBeTypeOf('function')
      await expect(face!.readQueueRow!('row-1')).resolves.toBe('queued')
      expect(state).toHaveBeenCalledWith({ sessionId: 's1' })
    }
  })

  it('steers a resumed safe_point entry through the session prompt, not conversation.send', async () => {
    const { registrations, prompt, send } = makeSessionCtx()
    const entry = registrations.find(r => r.name === 'conversation.input.right') as unknown as {
      inject?: (sessionId: string) => { sendSteer?: (text: string) => Promise<void> }
    }
    await entry.inject?.('s1').sendSteer?.('插话')
    expect(prompt).toHaveBeenCalledWith([{ type: 'text', text: '插话' }], 'steer')
    expect(send).not.toHaveBeenCalled()
  })
})
