import { convert } from './engine'
import type { Conversion, Idea, Lang, Money } from './model'

export const channels = ['direct', 'marketplace', 'wholesale'] as const
export type Channel = (typeof channels)[number]

export type Assumptions = {
  price: Money
  volume: number | null
  variable: Money
  flatFee: Money
  feePercent: string | null
  shipping: Money
  hours: string | null
  fixed: Money
}

export type ChannelLab = Record<Channel, Assumptions>

export function createLab(idea: Idea): ChannelLab {
  const assumptions = (): Assumptions => ({
    price: idea.price,
    volume: null,
    variable: idea.variable,
    flatFee: null,
    feePercent: null,
    shipping: null,
    hours: null,
    fixed: idea.fixed,
  })
  return {
    direct: assumptions(),
    marketplace: assumptions(),
    wholesale: assumptions(),
  }
}

type DecimalRatio = { numerator: bigint; denominator: bigint }

const canonicalDecimalPattern = /^(?:0|[1-9]\d*)(?:\.\d*[1-9])?$/

function canonicalRatio(value: string): DecimalRatio | null {
  if (!canonicalDecimalPattern.test(value)) return null
  const [integer, fraction = ''] = value.split('.')
  return {
    numerator: BigInt(`${integer}${fraction}`),
    denominator: 10n ** BigInt(fraction.length),
  }
}

function roundCommercial(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n
  const absolute = negative ? -numerator : numerator
  let quotient = absolute / denominator
  if ((absolute % denominator) * 2n >= denominator) quotient += 1n
  return negative ? -quotient : quotient
}

function ceilingForPositiveDenominator(
  numerator: bigint,
  denominator: bigint,
): bigint {
  const quotient = numerator / denominator
  const remainder = numerator % denominator
  return remainder > 0n ? quotient + 1n : quotient
}

function validFee(value: string | null): DecimalRatio | null {
  if (value === null) return null
  const ratio = canonicalRatio(value)
  if (!ratio || ratio.numerator > 100n * ratio.denominator) return null
  return ratio
}

function isMoney(value: Money): value is bigint {
  return typeof value === 'bigint'
}

function isVolume(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0
}

export function calculateChannel(a: Assumptions): {
  commission: Money
  contribution: Money
  breakEven: bigint | null
  total: Money
  perHour: Money
} {
  const fee = validFee(a.feePercent)
  const { price, volume, variable, flatFee, shipping, hours, fixed } = a
  const commission =
    isMoney(price) && isMoney(flatFee) && fee !== null
      ? roundCommercial(price * fee.numerator, 100n * fee.denominator) + flatFee
      : null
  const contribution =
    isMoney(price) &&
    isMoney(variable) &&
    isMoney(shipping) &&
    commission !== null
      ? price - variable - commission - shipping
      : null
  const breakEven =
    contribution !== null && contribution > 0n && isMoney(fixed)
      ? ceilingForPositiveDenominator(fixed, contribution)
      : null
  const total =
    contribution !== null && isVolume(volume) && isMoney(fixed)
      ? contribution * BigInt(volume) - fixed
      : null
  const parsedHours = hours === null ? null : canonicalRatio(hours)
  const perHour =
    total !== null && parsedHours !== null && parsedHours.numerator > 0n
      ? roundCommercial(total * parsedHours.denominator, parsedHours.numerator)
      : null

  return { commission, contribution, breakEven, total, perHour }
}

/** Parse a localized non-negative decimal without accepting grouping separators. */
export function parseLabDecimal(value: string, lang: Lang): string | null {
  const input = value.trim()
  if (input === '') return null
  if (!['en-CA', 'es-MX', 'fr-CA'].includes(lang))
    throw new RangeError('Unsupported locale')
  const separator = lang === 'fr-CA' ? ',' : '.'
  const pattern = lang === 'fr-CA' ? /^\d+(?:,\d+)?$/ : /^\d+(?:\.\d+)?$/
  if (!pattern.test(input)) {
    throw new RangeError('Invalid decimal value')
  }
  const [integer, fraction = ''] = input.split(separator)
  const whole = BigInt(integer).toString()
  const decimals = fraction.replace(/0+$/, '')
  return decimals ? `${whole}.${decimals}` : whole
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function hasExactlyKeys(
  value: Record<string, unknown>,
  expected: string[],
): boolean {
  const keys = Reflect.ownKeys(value)
  return (
    keys.length === expected.length &&
    expected.every((key) => Object.hasOwn(value, key))
  )
}

function isAssumptions(value: unknown): value is Assumptions {
  if (!isPlainRecord(value)) return false
  if (
    !hasExactlyKeys(value, [
      'price',
      'volume',
      'variable',
      'flatFee',
      'feePercent',
      'shipping',
      'hours',
      'fixed',
    ])
  )
    return false
  const moneyValues = [
    value.price,
    value.variable,
    value.flatFee,
    value.shipping,
    value.fixed,
  ]
  if (
    moneyValues.some(
      (amount) =>
        amount !== null && (typeof amount !== 'bigint' || amount < 0n),
    )
  )
    return false
  if (
    value.volume !== null &&
    (!Number.isSafeInteger(value.volume) || (value.volume as number) < 0)
  )
    return false

  if (value.feePercent !== null) {
    if (typeof value.feePercent !== 'string') return false
    const fee = validFee(value.feePercent)
    if (!fee) return false
  }
  if (value.hours !== null) {
    const hours =
      typeof value.hours === 'string' ? canonicalRatio(value.hours) : null
    if (!hours || hours.numerator <= 0n) return false
  }
  return true
}

/** Validate the exact channel and assumption shape used by persisted labs. */
export function validLab(value: unknown): value is ChannelLab {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, [...channels]))
    return false
  return channels.every((channel) => isAssumptions(value[channel]))
}

export function convertLab(lab: ChannelLab, fx: Conversion): ChannelLab {
  if (!validLab(lab)) throw new RangeError('Invalid channel lab')
  const amount = (value: Money): Money =>
    value === null ? null : convert(value, fx)
  const converted = (assumptions: Assumptions): Assumptions => ({
    ...assumptions,
    price: amount(assumptions.price),
    variable: amount(assumptions.variable),
    flatFee: amount(assumptions.flatFee),
    shipping: amount(assumptions.shipping),
    fixed: amount(assumptions.fixed),
  })
  return {
    direct: converted(lab.direct),
    marketplace: converted(lab.marketplace),
    wholesale: converted(lab.wholesale),
  }
}
