/**
 * Contract of the read-only family-tab status card (src/client/family-card.tsx).
 *
 * The card is the only visible surface of the pinned busyEnter takeover, so what
 * it prints must track the live config snapshot: a stale queue when the host
 * reports another value would advertise a behaviour the plugin no longer
 * enforces. Two further branches matter: a host without a settings scope still
 * has to render an explanation instead of crashing or leaving a blank tab, and
 * the star row is mounted through a ref callback exactly once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { createElement } from 'react'
import { InputTrafficFamilyCard } from '../src/client/family-card.tsx'
import type { FamilyCardScope } from '../src/client/family-card.tsx'
import { zh } from '../src/client/locales.ts'

type Snapshot = { status: string; value: { busyEnter?: string } | undefined; writable: boolean }

function fakeScope(initial: Snapshot) {
  let snapshot = initial
  const listeners = new Set<() => void>()
  const subscribe = vi.fn((listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  })
  const scope: FamilyCardScope = { getSnapshot: () => snapshot, subscribe }
  return {
    scope,
    subscribe,
    push(next: Snapshot) {
      snapshot = next
      for (const listener of [...listeners]) listener()
    },
  }
}

const label = (key: string): string => 'T:' + key

describe('input-traffic family status card', () => {
  beforeEach(() => {
    localStorage.clear()
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('prints the busyEnter value reported by the live snapshot', () => {
    const { scope } = fakeScope({ status: 'ready', value: { busyEnter: 'queue' }, writable: false })
    const { container } = render(createElement(InputTrafficFamilyCard, { scope, t: label }))
    expect(container.textContent).toContain('busyEnter = queue')
    expect(container.textContent).toContain(label('family.busyEnter'))
    expect(container.textContent).toContain(label('family.desc'))
  })

  it('falls back to queue when the snapshot has no busyEnter value', () => {
    const { scope } = fakeScope({ status: 'ready', value: undefined, writable: false })
    const { container } = render(createElement(InputTrafficFamilyCard, { scope, t: label }))
    expect(container.textContent).toContain('busyEnter = queue')
    const empty = fakeScope({ status: 'ready', value: {}, writable: false })
    const second = render(createElement(InputTrafficFamilyCard, { scope: empty.scope, t: label }))
    expect(second.container.textContent).toContain('busyEnter = queue')
  })

  it('shows a non-queue value instead of the pinned default when the host reports one', () => {
    const { scope } = fakeScope({ status: 'ready', value: { busyEnter: 'submit' }, writable: false })
    const { container } = render(createElement(InputTrafficFamilyCard, { scope, t: label }))
    expect(container.textContent).toContain('busyEnter = submit')
    expect(container.textContent).not.toContain('busyEnter = queue')
  })

  it('re-renders when the settings snapshot notifies a change', () => {
    const { scope, subscribe, push } = fakeScope({ status: 'ready', value: { busyEnter: 'queue' }, writable: false })
    const { container } = render(createElement(InputTrafficFamilyCard, { scope, t: label }))
    expect(container.textContent).toContain('busyEnter = queue')
    expect(subscribe).toHaveBeenCalledTimes(1)
    act(() => push({ status: 'ready', value: { busyEnter: 'steer' }, writable: false }))
    expect(container.textContent).toContain('busyEnter = steer')
  })

  it('explains the unavailable host instead of rendering blank when no scope is served', () => {
    const { container } = render(createElement(InputTrafficFamilyCard, { t: label }))
    expect(container.textContent).toContain(label('family.desc'))
    expect(container.textContent).toContain('不可用')
    expect(container.textContent).not.toContain('busyEnter =')
  })

  it('falls back to the built-in Chinese dictionary when no locale service is passed', () => {
    const { container } = render(createElement(InputTrafficFamilyCard, {}))
    expect(container.textContent).toContain(zh['family.desc'])
    expect(container.textContent).toContain('不可用')
  })

  it('mounts the star row into the card exactly once', () => {
    const { scope } = fakeScope({ status: 'ready', value: { busyEnter: 'queue' }, writable: false })
    const { container } = render(createElement(InputTrafficFamilyCard, { scope, t: label }))
    expect(container.querySelectorAll('.dsh-star-foot').length).toBe(1)
    expect(container.querySelector('.dsh-star-support')).not.toBeNull()
  })
})
