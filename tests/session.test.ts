import { describe, expect, it } from 'vitest'
import {
  codes,
  currencyName,
  digits,
  priority,
  published,
} from '../src/currencies'
import { analyze, economics } from '../src/engine'
import { buildReport } from '../src/export'
import { browserLanguage, languages, translate } from '../src/i18n'
import { experiment } from '../src/plan'
import { convertSession, demo, localizeDemo, newPlan } from '../src/session'

describe('Offline catalogue and session', () => {
  it('reads the browser preferences in order and falls back to Canadian English', () => {
    expect(browserLanguage(['it-IT', 'fr-FR', 'es'])).toBe('fr-CA')
    expect(browserLanguage(['es-US', 'fr'])).toBe('es-MX')
    expect(browserLanguage(['zh-Hans'])).toBe('en-CA')
    expect(browserLanguage([])).toBe('en-CA')
  })
  it('has translated names and SIX minor units for the active snapshot', () => {
    expect(published).toBe('2026-09-17')
    expect(codes.slice(0, priority.length)).toEqual([
      'CAD',
      'USD',
      'MXN',
      'EUR',
    ])
    for (const code of ['JPY', 'CLP']) expect(digits(code)).toBe(0)
    expect(digits('KWD')).toBe(3)
    for (const code of [
      'XTS',
      'XXX',
      'XAG',
      'XAU',
      'XDR',
      'USN',
      'CLF',
      'XAD',
      'BGN',
    ])
      expect(codes).not.toContain(code)
    for (const lang of languages)
      for (const code of codes)
        expect(currencyName(code, lang)).not.toEqual(code)
  })
  it('preserves user edits, costs, quotes and selections when translating a demo', () => {
    const s = demo('es-MX')
    s.ideas[0].name = 'Nube'
    s.plans['sample-0'].rules.go = 'Reserva'
    const translated = localizeDemo(s, 'es-MX', 'fr-CA')
    expect(translated.ideas[0].name).toBe('Nube')
    expect(translated.ideas[0].audience).toBe('Petits bureaux')
    expect(translated.plans).toEqual(s.plans)
    expect(economics(translated.ideas[0])).toEqual({
      contribution: 30000n,
      margin: 60,
      breakEven: 4n,
    })
    expect(localizeDemo(translated, 'fr-CA', 'es-MX')).toEqual(s)
  })
  it('converts once with traceable rates, including spending caps but excluding original quotes', () => {
    const s = demo('en-CA')
    s.plans['sample-0'].cap = 1234n
    const fx = {
      from: 'CAD',
      to: 'KWD',
      rate: '0.234',
      date: '2026-12-15',
      source: 'Test fixture',
    }
    const k = convertSession(s, fx)
    expect(k.resources.budget).toBe(351000n)
    expect(k.ideas[0].price).toBe(117000n)
    expect(k.plans['sample-0'].cap).toBe(2888n)
    expect(k.ideas[0].quoteCurrency).toBe('CAD')
    expect(k.ideas[0].quote).toBe(20000n)
    expect(k.conversions).toEqual([fx])
    expect(() => convertSession(k, fx)).toThrow()
  })
  it.each(languages)(
    'exports all four weeks, the gap, checks and amounts in %s',
    (lang) => {
      const s = demo(lang)
      const result = analyze(s.ideas, s.weights, s.resources)
      const t = translate(lang)
      const report = JSON.stringify(buildReport(s, lang, result))
      expect(result.winner).toBeNull()
      expect(report).toContain(t('week') + ' 4 · 22–30')
      expect(report).toContain('[x]')
      expect(report).toContain('"amount":"500.00","currency":"CAD"')
      expect(report).toContain(t('pivot'))
      const plan = experiment(
        lang,
        result.reason,
        s.ideas[0],
        newPlan(),
        'CAD',
        result.rows,
      )
      expect(plan.weeks[1].tasks[1]).toContain(s.ideas[2].name)
    },
  )
})
