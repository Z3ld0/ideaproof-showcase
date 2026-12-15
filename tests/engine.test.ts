import { describe, expect, it } from 'vitest'
import {
  analyze,
  convert,
  decimal,
  economics,
  formatMoney,
  normalize,
  parseMoney,
  parseRate,
} from '../src/engine.js'
import { criteria } from '../src/model.js'
import type {
  Evidence,
  Idea,
  Ratings,
  Resources,
  Weights,
} from '../src/model.js'

const ratings = Object.fromEntries(
  criteria.map((criterion) => [criterion, 4]),
) as Ratings
const evidence: Evidence = {
  interviews: 2,
  alternatives: 1,
  quotes: 1,
  sales: 1,
}

function makeWeights(active: Partial<Weights> = {}): Weights {
  return Object.fromEntries(
    criteria.map((criterion) => [criterion, active[criterion] ?? 0]),
  ) as Weights
}

type IdeaOverrides = Omit<Partial<Idea>, 'ratings' | 'evidence'> & {
  ratings?: Partial<Ratings>
  evidence?: Partial<Evidence>
}

function makeIdea(overrides: IdeaOverrides = {}): Idea {
  const {
    ratings: ratingOverrides,
    evidence: evidenceOverrides,
    ...fields
  } = overrides
  return {
    id: 'idea',
    name: 'Idea',
    audience: 'Audience',
    problem: 'Problem',
    offer: 'Offer',
    skills: 'Skills',
    hours: 10,
    price: 500n,
    variable: 200n,
    fixed: 1000n,
    quote: null,
    quoteCurrency: 'CAD',
    ratings: { ...ratings, ...ratingOverrides },
    evidence: { ...evidence, ...evidenceOverrides },
    icon: 0,
    ...fields,
  }
}

const resources: Resources = { currency: 'CAD', hours: 40, budget: 10000n }

describe('normalize and analyze', () => {
  it('normalizes non-negative weights and keeps all-zero weights at zero', () => {
    const normalized = normalize(makeWeights({ demand: 2, ease: 1 }))
    expect(normalized.demand).toBeCloseTo(2 / 3)
    expect(normalized.ease).toBeCloseTo(1 / 3)
    expect(
      criteria.reduce((sum, criterion) => sum + normalized[criterion], 0),
    ).toBeCloseTo(1)
    expect(
      Object.values(normalize(makeWeights())).every((weight) => weight === 0),
    ).toBe(true)
  })

  it('scores known ratings on 0–100 and keeps evidence coverage separate', () => {
    const result = analyze(
      [
        makeIdea({ id: 'low', ratings: { demand: 2 } }),
        makeIdea({ id: 'high', ratings: { demand: 5 } }),
      ],
      makeWeights({ demand: 1 }),
      resources,
    )

    expect(result.reason).toBe('ready')
    expect(result.winner).toBe('high')
    expect(result.rows.map((row) => row.idea.id)).toEqual(['high', 'low'])
    expect(result.rows.map((row) => row.score)).toEqual([100, 40])
    expect(result.rows.map((row) => row.coverage)).toEqual([4, 4])
  })

  it('excludes null ratings from the score while blocking a decision when their weight is positive', () => {
    const result = analyze(
      [makeIdea({ ratings: { demand: 5, ease: null } })],
      makeWeights({ demand: 1, ease: 1 }),
      resources,
    )
    expect(result.rows[0].score).toBe(100)
    expect(result.rows[0].coverage).toBe(4)
    expect(result.winner).toBeNull()
    expect(result.reason).toBe('ratings')
  })

  it('does not choose a winner when weights are all zero', () => {
    const result = analyze([makeIdea()], makeWeights(), resources)
    expect(result.winner).toBeNull()
    expect(result.reason).toBe('weights')
    expect(result.rows[0].score).toBeNull()
  })

  it('blocks a tie at the highest score and marks tied rows', () => {
    const result = analyze(
      [
        makeIdea({ id: 'first', ratings: { demand: 5 } }),
        makeIdea({ id: 'second', ratings: { demand: 5 } }),
      ],
      makeWeights({ demand: 1 }),
      resources,
    )
    expect(result.winner).toBeNull()
    expect(result.reason).toBe('tie')
    expect(result.rows.every((row) => row.tied)).toBe(true)
    expect(result.rows.map((row) => row.rank)).toEqual([1, 1])
  })

  it('keeps a unique top idea when lower rows tie', () => {
    const result = analyze(
      [
        makeIdea({ id: 'low-a', ratings: { demand: 2 } }),
        makeIdea({ id: 'top', ratings: { demand: 5 } }),
        makeIdea({ id: 'low-b', ratings: { demand: 2 } }),
      ],
      makeWeights({ demand: 1 }),
      resources,
    )
    expect(result.winner).toBe('top')
    expect(result.reason).toBe('ready')
    expect(result.rows.map((row) => row.tied)).toEqual([false, true, true])
  })

  it('requires recorded sales before suggesting a priority', () => {
    const noSales = makeIdea({ evidence: { sales: 0 } })
    const result = analyze([noSales], makeWeights({ demand: 1 }), resources)
    expect(result.winner).toBeNull()
    expect(result.reason).toBe('evidence')
  })

  it('blocks unequal evidence categories even when coverage counts match', () => {
    const result = analyze(
      [
        makeIdea({
          id: 'one',
          evidence: { interviews: 1, alternatives: 0, sales: 1 },
        }),
        makeIdea({
          id: 'two',
          evidence: { interviews: 0, alternatives: 1, sales: 1 },
        }),
      ],
      makeWeights({ demand: 1 }),
      resources,
    )
    expect(result.rows.map((row) => row.coverage)).toEqual([3, 3])
    expect(result.winner).toBeNull()
    expect(result.reason).toBe('unequal')
  })

  it('blocks unknown resources, over-budget ideas, and ideas over available hours', () => {
    expect(
      analyze([makeIdea()], makeWeights({ demand: 1 }), {
        ...resources,
        budget: null,
      }).reason,
    ).toBe('resources')
    expect(
      analyze(
        [makeIdea({ fixed: null })],
        makeWeights({ demand: 1 }),
        resources,
      ).reason,
    ).toBe('resources')
    expect(
      analyze(
        [makeIdea({ fixed: 10001n })],
        makeWeights({ demand: 1 }),
        resources,
      ).reason,
    ).toBe('budget')
    expect(
      analyze([makeIdea({ hours: 41 })], makeWeights({ demand: 1 }), resources)
        .reason,
    ).toBe('hours')
  })

  it('limits a comparison to five ideas', () => {
    const ideas = Array.from({ length: 6 }, (_, index) =>
      makeIdea({ id: String(index) }),
    )
    expect(() => analyze(ideas, makeWeights({ demand: 1 }), resources)).toThrow(
      RangeError,
    )
  })

  it('does not convert or add a foreign-currency quote to the scenario amounts', () => {
    const idea = makeIdea({
      quote: 999999999n,
      quoteCurrency: 'JPY',
      fixed: 500n,
    })
    const result = analyze([idea], makeWeights({ demand: 1 }), {
      ...resources,
      budget: 500n,
    })
    expect(result.reason).toBe('ready')
    expect(result.winner).toBe('idea')
    expect(economics(idea)).toEqual({
      contribution: 300n,
      breakEven: 2n,
      margin: 60,
    })
  })
})

describe('economics', () => {
  it('computes contribution and rounded-up break-even units from three complete amounts', () => {
    expect(
      economics(makeIdea({ price: 500n, variable: 200n, fixed: 1000n })),
    ).toEqual({
      contribution: 300n,
      breakEven: 4n,
      margin: 60,
    })
  })

  it('keeps negative margin and has no break-even when contribution is not positive', () => {
    expect(
      economics(makeIdea({ price: 500n, variable: 600n, fixed: 1000n })),
    ).toEqual({
      contribution: -100n,
      breakEven: null,
      margin: -20,
    })
  })

  it('returns no economics when any required amount is missing', () => {
    expect(economics(makeIdea({ variable: null }))).toEqual({
      contribution: null,
      breakEven: null,
      margin: null,
    })
  })
})

describe('localized money and rates', () => {
  it.each([
    ['en-CA', 'CAD', 123456n],
    ['fr-CA', 'CAD', 123456n],
    ['es-MX', 'MXN', 123456n],
    ['en-CA', 'JPY', 1235n],
    ['fr-CA', 'KWD', 1234567n],
  ] as const)(
    'round-trips %s %s values with exact minor units',
    (lang, currency, amount) => {
      const formatted = formatMoney(amount, lang, currency)
      expect(formatted).toContain(currency)
      expect(parseMoney(formatted, lang, currency)).toBe(amount)
    },
  )

  it('parses fr-CA grouping with space, NBSP, and narrow NBSP only in valid groups', () => {
    for (const separator of [' ', '\u00a0', '\u202f']) {
      expect(parseMoney(`1${separator}234,56\u00a0CAD`, 'fr-CA', 'CAD')).toBe(
        123456n,
      )
    }
    expect(() => parseMoney('12 34,56\u00a0CAD', 'fr-CA', 'CAD')).toThrow(
      RangeError,
    )
  })

  it('accepts empty money, exact decimals, and negatives without guessing separators', () => {
    expect(parseMoney('  ', 'en-CA', 'CAD')).toBeNull()
    expect(parseMoney('-CAD\u00a01,234.5', 'en-CA', 'CAD')).toBe(-123450n)
    expect(decimal(12345678901234567890n, 'CAD')).toBe('123456789012345678.90')
    expect(() => parseMoney('12,34.56', 'en-CA', 'CAD')).toThrow(RangeError)
    expect(() => parseMoney('1.234', 'en-CA', 'JPY')).toThrow(RangeError)
    expect(() => parseMoney('1.1234', 'en-CA', 'KWD')).toThrow(RangeError)
  })

  it('parses locale-specific rates to canonical decimal strings', () => {
    expect(parseRate('1,234.500', 'en-CA')).toBe('1234.5')
    expect(parseRate('1\u202f234,50', 'fr-CA')).toBe('1234.5')
    expect(parseRate('0.125', 'es-MX')).toBe('0.125')
    expect(() => parseRate('0', 'en-CA')).toThrow(RangeError)
    expect(() => parseRate('1,23.5', 'en-CA')).toThrow(RangeError)
  })
})

describe('currency conversion', () => {
  const conversion = {
    from: 'USD',
    to: 'KWD',
    rate: '1.2345',
    date: '2025-03-08',
    source: 'Bank quote',
  }

  it('converts exactly to target minor units with half-up rounding', () => {
    expect(convert(100n, conversion)).toBe(1235n)
    expect(convert(-100n, conversion)).toBe(-1235n)
    expect(
      convert(900719925474099300n, { ...conversion, to: 'USD', rate: '1' }),
    ).toBe(900719925474099300n)
  })

  it('rejects invalid rate metadata instead of inferring missing values', () => {
    expect(() => convert(1n, { ...conversion, rate: '1.0' })).toThrow(
      RangeError,
    )
    expect(() => convert(1n, { ...conversion, rate: '0' })).toThrow(RangeError)
    expect(() => convert(1n, { ...conversion, date: '2025-02-29' })).toThrow(
      RangeError,
    )
    expect(() => convert(1n, { ...conversion, source: ' ' })).toThrow(
      RangeError,
    )
    expect(() => convert(1n, { ...conversion, from: 'ZZZ' })).toThrow(
      RangeError,
    )
  })
})
