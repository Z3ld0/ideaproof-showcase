import { describe, expect, it } from 'vitest'
import { analyze } from '../src/engine.js'
import { guideExample } from '../src/guideExample.js'
import type { Lang } from '../src/model.js'
import { experiment } from '../src/plan.js'

function coverage(lang: Lang, demand: number | null, interviews: number) {
  const session = guideExample(lang, 'CAD', demand, interviews)
  const result = analyze(session.ideas, session.weights, session.resources)
  return { session, result }
}

describe('guideExample', () => {
  it('starts with one covered evidence category and adds interviews as a second', () => {
    expect(coverage('en-CA', 3, 0).result.rows[0].coverage).toBe(1)
    expect(coverage('en-CA', 3, 1).result.rows[0].coverage).toBe(2)
    const moreInterviews = coverage('en-CA', 3, 8)
    expect(moreInterviews.result.rows[0].coverage).toBe(2)
    expect(moreInterviews.session.ideas[0].evidence.interviews).toBe(8)
  })

  it('changes the score with estimated demand while keeping evidence coverage unchanged', () => {
    const lower = coverage('en-CA', 2, 2)
    const higher = coverage('en-CA', 5, 2)
    expect(lower.result.rows[0].score).not.toBe(higher.result.rows[0].score)
    expect(lower.result.rows[0].coverage).toBe(higher.result.rows[0].coverage)
  })

  it('keeps the example illustrative and without a winner until sales are recorded', () => {
    const { session, result } = coverage('en-CA', 3, 1)
    const idea = session.ideas[0]
    expect(session.demo).toBe(true)
    expect(session.ideas).toHaveLength(1)
    expect(idea.id).toBe('guide')
    expect(idea.icon).toBe(2)
    expect(idea.evidence).toEqual({
      interviews: 1,
      alternatives: 1,
      quotes: 0,
      sales: 0,
    })
    expect(idea.quote).toBeNull()
    expect(result.winner).toBeNull()
    expect(result.reason).toBe('evidence')
  })

  it('marks interviews and observed alternatives complete, advancing to the offer step', () => {
    const { session, result } = coverage('en-CA', 3, 1)
    const progress = session.plans.guide
    expect(progress.checks).toEqual([true, true])
    expect(
      experiment(
        'en-CA',
        result.reason,
        session.ideas[0],
        progress,
        'CAD',
        result.rows,
      ).week,
    ).toBe(1)
    expect(
      experiment(
        'en-CA',
        result.reason,
        session.ideas[0],
        progress,
        'CAD',
        result.rows,
      ).title,
    ).toBe('Test the offer')
  })

  it('keeps the interview step open when there are no interviews', () => {
    const { session, result } = coverage('es-MX', 3, 0)
    const progress = session.plans.guide
    expect(progress.checks).toEqual([false, true])
    expect(
      experiment(
        'es-MX',
        result.reason,
        session.ideas[0],
        progress,
        'CAD',
        result.rows,
      ).week,
    ).toBe(0)
    expect(
      experiment(
        'es-MX',
        result.reason,
        session.ideas[0],
        progress,
        'CAD',
        result.rows,
      ).title,
    ).toBe('Entrevistas exploratorias')
  })

  it.each([
    ['en-CA', 'CAD', 'Restaurant menu photos', 50000n],
    ['es-MX', 'JPY', 'Fotos para menús de restaurantes', 500n],
    ['fr-CA', 'KWD', 'Photos pour menus de restaurants', 500000n],
  ] as const)(
    'localizes the example in %s and stores %s amounts in minor units',
    (lang, currency, name, price) => {
      const session = guideExample(lang, currency, 3, 0)
      const idea = session.ideas[0]
      expect(idea.name).toBe(name)
      expect(idea.price).toBe(price)
      expect(idea.variable).toBe(200n * (price / 500n))
      expect(idea.fixed).toBe(0n)
      expect(idea.quoteCurrency).toBe(currency)
      expect(session.resources).toEqual({ currency, hours: 4, budget: 0n })
      expect(session.plans.guide.cap).toBe(0n)
      expect(idea.hours).toBeLessThanOrEqual(session.resources.hours!)
      expect(session.conversions).toEqual([])
    },
  )

  it('uses native short offer copy in all three languages', () => {
    expect(guideExample('en-CA', 'CAD', 3, 0).ideas[0].offer).toBe(
      'I photograph your menu dishes and deliver ready-to-post photos.',
    )
    expect(guideExample('es-MX', 'MXN', 3, 0).ideas[0].offer).toBe(
      'Fotografío los platillos de tu menú y te entrego fotos listas para publicar.',
    )
    expect(guideExample('fr-CA', 'CAD', 3, 0).ideas[0].offer).toBe(
      'Je photographie vos plats et vous livre des photos prêtes à publier.',
    )
  })

  it('returns fresh sessions and does not retain mutations between calls', () => {
    const first = guideExample('es-MX', 'MXN', 3, 1)
    first.ideas[0].name = 'Changed'
    first.resources.budget = 900n
    first.plans.guide.checks[0] = false

    const second = guideExample('es-MX', 'MXN', 3, 1)
    expect(second.ideas[0].name).toBe('Fotos para menús de restaurantes')
    expect(second.resources.budget).toBe(0n)
    expect(second.plans.guide.checks).toEqual([true, true])
  })

  it('rejects invalid demand ratings and interview counts', () => {
    expect(() => guideExample('en-CA', 'CAD', 6, 0)).toThrow(RangeError)
    expect(() => guideExample('en-CA', 'CAD', 3, -1)).toThrow(RangeError)
    expect(() => guideExample('en-CA', 'CAD', 3, 1.5)).toThrow(RangeError)
  })
})
