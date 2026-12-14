/**
 * Contract of the panel fast-lane star row (src/client/star-row-copy.ts).
 *
 * The row is the plugin's only self-promotion surface and it is stateful: the
 * two-line footer collapses into a neutral link only after an explicit
 * confirmation, the confirmation is remembered in localStorage, and the copy
 * follows documentElement.lang. Every one of those branches is pinned here,
 * including the negative ones - a star/issue click must not count as
 * confirmation, and the retired v3/v2 keys must be cleared rather than migrated.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountStarRow } from '../src/client/star-row-copy.ts'

const REPO_URL = 'https://github.com/drscrewdriver/dsh-input-traffic'
const STAR_NS = 'input-traffic'
const SUPPORT_KEY = 'dsh.star.' + STAR_NS + '.v4.supported'
const LEGACY_KEYS = ['dsh.star.' + STAR_NS + '.v3.supported', 'dsh.star.' + STAR_NS + '.v2.dismissed', 'dsh.star.' + STAR_NS + '.dismissed']

function mount(): { host: HTMLElement; row: HTMLElement } {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const row = mountStarRow(document)
  host.appendChild(row)
  return { host, row }
}

function askText(host: HTMLElement): string {
  return host.querySelector('.dsh-star-ask')?.textContent ?? ''
}

beforeEach(() => {
  localStorage.clear()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  document.documentElement.lang = ''
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('panel star row', () => {
  it('renders the two-line footer with version, star pill, support button and issue link', () => {
    const { host, row } = mount()
    expect(row.className).toBe('dsh-star-foot')
    expect(host.querySelectorAll('.dsh-star-foot-line').length).toBe(2)
    expect(host.querySelector('.dsh-star-ver')?.textContent).toMatch(/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/)
    const star = host.querySelector('a.dsh-star-btn')
    expect(star?.getAttribute('href')).toBe(REPO_URL)
    expect(star?.getAttribute('target')).toBe('_blank')
    expect(star?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(star?.textContent).toBe('⭐ Star on GitHub')
    const support = host.querySelector('button.dsh-star-support')
    expect(support?.getAttribute('type')).toBe('button')
    expect(support?.className).toContain('dsh-star-btn')
    expect(support?.textContent).toBe('Supported, thanks')
    const issue = host.querySelectorAll('.dsh-star-foot-line')[1]?.querySelector('a')
    expect(issue?.getAttribute('href')).toBe(REPO_URL + '/issues/new')
    expect(issue?.textContent).toBe('💬 Feedback / open an issue')
  })

  it('remembers the confirmation and collapses into the neutral footnote', () => {
    const { host } = mount()
    expect(localStorage.getItem(SUPPORT_KEY)).toBeNull()
    const support = host.querySelector('button.dsh-star-support') as HTMLButtonElement
    support.click()
    expect(localStorage.getItem(SUPPORT_KEY)).toBe('1')
    expect(host.querySelector('.dsh-star-foot')).toBeNull()
    const collapsed = host.firstElementChild
    expect(collapsed?.className).toBe('dsh-star-foot-collapsed')
    expect(host.querySelector('button.dsh-star-support')).toBeNull()
    expect(host.querySelector('.dsh-star-ask')).toBeNull()
    const issue = host.querySelector('.dsh-star-btn')
    expect(issue?.getAttribute('href')).toBe(REPO_URL + '/issues/new')
  })

  it('does not treat a star click as confirmation', () => {
    // A link click may navigate away and come back; it must never be read as
    // the explicit confirmation, or the hint would vanish on a misclick.
    const { host } = mount()
    const star = host.querySelector('a.dsh-star-btn') as HTMLAnchorElement
    star.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(localStorage.getItem(SUPPORT_KEY)).toBeNull()
    expect(host.querySelector('.dsh-star-foot')).not.toBeNull()
    expect(host.querySelector('button.dsh-star-support')).not.toBeNull()
  })

  it('mounts already collapsed when the confirmation is remembered', () => {
    localStorage.setItem(SUPPORT_KEY, '1')
    const { host, row } = mount()
    expect(row.className).toBe('dsh-star-foot-collapsed')
    expect(host.querySelector('.dsh-star-foot')).toBeNull()
    const neutral = host.querySelector('a.dsh-star-row')
    expect(neutral?.getAttribute('href')).toBe(REPO_URL)
    expect(neutral?.getAttribute('target')).toBe('_blank')
    expect(neutral?.getAttribute('rel')).toBe('noreferrer')
    expect(neutral?.getAttribute('data-star-ns')).toBe(STAR_NS)
    expect(neutral?.querySelector('span')?.textContent).toBe('drscrewdriver/dsh-input-traffic')
  })

  it('clears the retired v3/v2 keys instead of migrating their value', () => {
    for (const key of LEGACY_KEYS) localStorage.setItem(key, '1')
    mount()
    expect(LEGACY_KEYS.map((key) => localStorage.getItem(key))).toEqual([null, null, null])
    expect(localStorage.getItem(SUPPORT_KEY)).toBeNull()
  })

  it('follows the document language prefix and falls back to English', () => {
    document.documentElement.lang = 'ja'
    const ja = mount()
    expect(askText(ja.host)).toBe('お役に立っていますか？')
    document.documentElement.lang = 'pt-BR'
    const pt = mount()
    expect(askText(pt.host)).toBe('Achou útil?')
    document.documentElement.lang = 'fi'
    const fi = mount()
    expect(askText(fi.host)).toBe('Finding it useful?')
  })

  it('injects the row and footer styles exactly once across mounts', () => {
    mount()
    mount()
    expect(document.querySelectorAll('#dsh-star-row-style').length).toBe(1)
    expect(document.querySelectorAll('#dsh-star-foot-style').length).toBe(1)
    expect(document.getElementById('dsh-star-row-style')?.textContent).toContain('.dsh-star-row')
  })

  it('renders the GitHub mark as a currentColor svg inside the neutral link', () => {
    localStorage.setItem(SUPPORT_KEY, '1')
    const { host } = mount()
    const svg = host.querySelector('.dsh-star-row svg')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    const path = svg?.querySelector('path')
    expect(path?.getAttribute('fill')).toBe('currentColor')
    expect(path?.getAttribute('d')?.startsWith('M12 .297')).toBe(true)
  })
})
