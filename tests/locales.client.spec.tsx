/**
 * Dictionary contracts for `src/client/locales.ts`.
 *
 * zh is the key-set source of truth and every other language is declared as a
 * total map over it, so a key added to one language only must fail here rather
 * than degrade into a raw key at runtime. Placeholder parity is pinned for the
 * same reason one level down: `{n}` is interpolated by the caller, so a
 * translation that drops it renders a bare count and one that renames it
 * renders the literal braces.
 */
import { describe, expect, it } from 'vitest'
import { NS, de, dictionaries, en, es, fr, it as itDict, ja, ko, pt, ru, zh } from '../src/client/locales.ts'

/** The ten shipped languages, in dictionary order. */
const LANGS = ['zh', 'en', 'ja', 'ko', 'fr', 'de', 'it', 'ru', 'es', 'pt'] as const

const PLACEHOLDER = /[{][a-zA-Z0-9_]+[}]/g
const placeholders = (value: string): string[] => [...value.matchAll(PLACEHOLDER)].map((m) => m[0]).sort()

const NAMED: Record<string, Record<string, string>> = { zh, en, ja, ko, fr, de, it: itDict, ru, es, pt }

describe('input-traffic client dictionaries', () => {
  it('every language is a total map over the zh key set', () => {
    const zhKeys = Object.keys(zh).sort()
    expect(zhKeys.length).toBeGreaterThan(50)
    for (const lang of LANGS) {
      expect({ lang, keys: Object.keys(dictionaries[lang] ?? {}).sort() }).toEqual({ lang, keys: zhKeys })
    }
  })

  it('the dictionaries export is exactly the ten named dictionaries', () => {
    expect(Object.keys(dictionaries).sort()).toEqual([...LANGS].sort())
    expect(dictionaries['zh']).toBe(zh)
    expect(dictionaries['en']).toBe(en)
    expect(dictionaries['pt']).toBe(pt)
  })

  it('no value is blank or padded (a blank label is a silent UI hole)', () => {
    const offenders: string[] = []
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(NAMED[lang] ?? {})) {
        if (typeof value !== 'string' || value.trim().length === 0 || value !== value.trim()) {
          offenders.push(lang + ':' + key)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('keeps the {n} placeholders of every translation aligned with zh', () => {
    const mismatched: string[] = []
    for (const key of Object.keys(zh)) {
      const expected = placeholders((zh as Record<string, string>)[key] ?? '')
      for (const lang of LANGS) {
        if (lang === 'zh') continue
        const actual = placeholders((NAMED[lang] as Record<string, string>)[key] ?? '')
        if (actual.join(',') !== expected.join(',')) mismatched.push(lang + ':' + key)
      }
    }
    expect(mismatched).toEqual([])
  })

  it('interpolates {n} only where the UI renders a count', () => {
    const withCount = Object.keys(zh)
      .filter((key) => placeholders((zh as Record<string, string>)[key] ?? '').length > 0)
      .sort()
    expect(withCount).toEqual(['queue.count', 'steer.inflight'])
  })

  it('names the namespace it owns', () => {
    expect(NS).toBe('steer')
    expect(zh['family.title']).toBe('输入流量')
  })

  it('carries real translations, not copies of the Chinese source', () => {
    expect(en['family.title']).toBe('Input Traffic')
    expect(ja['family.title']).toBe('入力トラフィック')
    expect(en['steer.now']).toBe('Interrupt and send')
    expect(es['steer.now']).toBe('Interrumpir y enviar')
  })
})
