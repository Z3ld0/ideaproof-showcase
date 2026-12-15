import { describe, expect, it } from 'vitest'
import { blank } from '../src/session.js'
import {
  channels,
  calculateChannel,
  convertLab,
  createLab,
  parseLabDecimal,
  validLab,
} from '../src/channels.js'
import type { Assumptions, ChannelLab } from '../src/channels.js'

function assumptions(overrides: Partial<Assumptions> = {}): Assumptions {
  return {
    price: 1000n,
    volume: 3,
    variable: 200n,
    flatFee: 30n,
    feePercent: '10',
    shipping: 20n,
    hours: '2',
    fixed: 500n,
    ...overrides,
  }
}

describe('createLab', () => {
  it('copies only the idea price, variable cost, and fixed cost into each neutral channel', () => {
    const idea = blank('CAD', 0)
    idea.price = 50000n
    idea.variable = 20000n
    idea.fixed = null
    const lab = createLab(idea)

    expect(channels).toEqual(['direct', 'marketplace', 'wholesale'])
    for (const channel of channels) {
      expect(lab[channel]).toEqual({
        price: 50000n,
        volume: null,
        variable: 20000n,
        flatFee: null,
        feePercent: null,
        shipping: null,
        hours: null,
        fixed: null,
      })
    }
    expect(lab.direct).not.toBe(lab.marketplace)
    lab.direct.price = 1n
    expect(lab.marketplace.price).toBe(50000n)
  })
})

describe('calculateChannel', () => {
  it('calculates mixed percentage and per-sale fees, contribution, break-even, total, and hourly return', () => {
    expect(calculateChannel(assumptions())).toEqual({
      commission: 130n,
      contribution: 650n,
      breakEven: 1n,
      total: 1450n,
      perHour: 725n,
    })
  })

  it('rounds per-sale commission half away from zero for positive and negative amounts', () => {
    expect(
      calculateChannel(
        assumptions({
          price: 5n,
          volume: 1,
          variable: 0n,
          flatFee: 0n,
          feePercent: '10',
          shipping: 0n,
          hours: '1',
          fixed: 0n,
        }),
      ).commission,
    ).toBe(1n)
    expect(
      calculateChannel(
        assumptions({
          price: -5n,
          volume: 1,
          variable: 0n,
          flatFee: 0n,
          feePercent: '10',
          shipping: 0n,
          hours: '1',
          fixed: 0n,
        }),
      ).commission,
    ).toBe(-1n)
  })

  it('returns no break-even for zero or negative contribution', () => {
    const zero = calculateChannel(
      assumptions({
        price: 100n,
        variable: 100n,
        flatFee: 0n,
        feePercent: '0',
        shipping: 0n,
      }),
    )
    expect(zero.contribution).toBe(0n)
    expect(zero.breakEven).toBeNull()

    const negative = calculateChannel(
      assumptions({
        price: 100n,
        variable: 150n,
        flatFee: 0n,
        feePercent: '0',
        shipping: 0n,
        volume: 2,
        hours: '3',
        fixed: 100n,
      }),
    )
    expect(negative.contribution).toBe(-50n)
    expect(negative.breakEven).toBeNull()
    expect(negative.total).toBe(-200n)
    expect(negative.perHour).toBe(-67n)
  })

  it('rounds hourly return half away from zero and requires positive hours', () => {
    const positive = calculateChannel(
      assumptions({
        price: 101n,
        variable: 0n,
        flatFee: 0n,
        feePercent: '0',
        shipping: 0n,
        volume: 1,
        fixed: 0n,
        hours: '2',
      }),
    )
    const negative = calculateChannel(
      assumptions({
        price: -101n,
        variable: 0n,
        flatFee: 0n,
        feePercent: '0',
        shipping: 0n,
        volume: 1,
        fixed: 0n,
        hours: '2',
      }),
    )
    const zeroHours = calculateChannel(assumptions({ hours: '0' }))
    expect(positive.perHour).toBe(51n)
    expect(negative.perHour).toBe(-51n)
    expect(zeroHours.total).not.toBeNull()
    expect(zeroHours.perHour).toBeNull()
  })

  it('returns null only for outputs that depend on missing assumptions', () => {
    const allMissing = calculateChannel(
      assumptions({
        price: null,
        volume: null,
        variable: null,
        flatFee: null,
        feePercent: null,
        shipping: null,
        hours: null,
        fixed: null,
      }),
    )
    expect(allMissing).toEqual({
      commission: null,
      contribution: null,
      breakEven: null,
      total: null,
      perHour: null,
    })

    const knownContribution = calculateChannel(
      assumptions({ volume: null, fixed: 1000n, hours: '2' }),
    )
    expect(knownContribution.contribution).toBe(650n)
    expect(knownContribution.breakEven).toBe(2n)
    expect(knownContribution.total).toBeNull()
    expect(knownContribution.perHour).toBeNull()

    const missingFixed = calculateChannel(assumptions({ fixed: null }))
    expect(missingFixed.commission).toBe(130n)
    expect(missingFixed.contribution).toBe(650n)
    expect(missingFixed.breakEven).toBeNull()
    expect(missingFixed.total).toBeNull()
    expect(missingFixed.perHour).toBeNull()

    const missingHours = calculateChannel(assumptions({ hours: null }))
    expect(missingHours.total).toBe(1450n)
    expect(missingHours.perHour).toBeNull()
  })
})

describe('parseLabDecimal and validLab', () => {
  it('parses locale decimals without grouping and returns canonical strings', () => {
    expect(parseLabDecimal('  ', 'en-CA')).toBeNull()
    expect(parseLabDecimal('0012.7500', 'en-CA')).toBe('12.75')
    expect(parseLabDecimal('00012,500', 'fr-CA')).toBe('12.5')
    expect(parseLabDecimal('0.12345678901234567890123456789', 'es-MX')).toBe(
      '0.12345678901234567890123456789',
    )
    expect(() => parseLabDecimal('1,000', 'en-CA')).toThrow(RangeError)
    expect(() => parseLabDecimal('1.000', 'fr-CA')).toThrow(RangeError)
    expect(() => parseLabDecimal('-1', 'es-MX')).toThrow(RangeError)
    expect(() => parseLabDecimal('1.', 'en-CA')).toThrow(RangeError)
  })

  it('validates exact channels, assumptions, canonical decimals, and ranges', () => {
    const idea = blank('CAD', 0)
    const lab: ChannelLab = createLab(idea)
    expect(validLab(lab)).toBe(true)
    lab.direct.feePercent = '100'
    lab.direct.hours = '0'
    lab.direct.volume = 0
    expect(validLab(lab)).toBe(false)
    lab.direct.hours = '0.5'
    expect(validLab(lab)).toBe(true)
    expect(validLab({ ...lab, retail: lab.direct })).toBe(false)
    expect(validLab({ direct: lab.direct, marketplace: lab.marketplace })).toBe(
      false,
    )
    expect(
      validLab({ ...lab, direct: { ...lab.direct, feePercent: '100.1' } }),
    ).toBe(false)
    expect(
      validLab({ ...lab, direct: { ...lab.direct, feePercent: '1.0' } }),
    ).toBe(false)
    expect(validLab({ ...lab, direct: { ...lab.direct, hours: '-1' } })).toBe(
      false,
    )
    expect(validLab({ ...lab, direct: { ...lab.direct, volume: 0.5 } })).toBe(
      false,
    )
    expect(
      validLab({
        ...lab,
        direct: { ...lab.direct, volume: Number.MAX_SAFE_INTEGER + 1 },
      }),
    ).toBe(false)
    expect(
      validLab({
        ...lab,
        direct: { ...lab.direct, price: '500' as unknown as bigint },
      }),
    ).toBe(false)
    expect(validLab({ ...lab, direct: { ...lab.direct, price: -1n } })).toBe(
      false,
    )
  })
})

describe('convertLab', () => {
  it('converts only monetary fields and preserves nulls and channel assumptions', () => {
    const idea = blank('CAD', 0)
    idea.price = 100n
    idea.variable = 50n
    idea.fixed = 300n
    const lab = createLab(idea)
    for (const channel of channels) {
      lab[channel] = assumptions({
        price: 100n,
        volume: 7,
        variable: 50n,
        flatFee: 2n,
        feePercent: '12.75',
        shipping: 1n,
        hours: '3.5',
        fixed: 300n,
      })
    }
    lab.direct.flatFee = null
    const converted = convertLab(lab, {
      from: 'CAD',
      to: 'KWD',
      rate: '1.2345',
      date: '2025-04-01',
      source: 'Documented test rate',
    })

    expect(converted.marketplace).toEqual({
      price: 1235n,
      volume: 7,
      variable: 617n,
      flatFee: 25n,
      feePercent: '12.75',
      shipping: 12n,
      hours: '3.5',
      fixed: 3704n,
    })
    expect(converted.direct.flatFee).toBeNull()
    expect(converted.wholesale.feePercent).toBe('12.75')
    expect(lab.marketplace.price).toBe(100n)
  })
})
