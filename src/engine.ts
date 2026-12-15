import { digits } from './currencies.js'
import { criteria, signals } from './model.js'
import type {
  Conversion,
  Idea,
  Lang,
  Money,
  Reason,
  Resources,
  Result,
  Weights,
} from './model.js'

function currencyDigits(currency: string): number {
  if (!/^[A-Z]{3}$/.test(currency))
    throw new RangeError(`Unsupported currency: ${currency}`)
  const value = digits(currency)
  if (!Number.isInteger(value) || value < 0)
    throw new RangeError(`Unsupported currency: ${currency}`)
  return value
}

function assertLang(lang: Lang): void {
  if (!['en-CA', 'fr-CA', 'es-MX'].includes(lang))
    throw new RangeError(`Unsupported locale: ${lang}`)
}

function localizedSeparators(lang: Lang): { group: string; decimal: string } {
  assertLang(lang)
  const parts = new Intl.NumberFormat(lang, {
    useGrouping: true,
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).formatToParts(12345.6)
  const group = parts.find((part) => part.type === 'group')?.value
  const decimal = parts.find((part) => part.type === 'decimal')?.value
  if (!group || !decimal) throw new RangeError(`Unsupported locale: ${lang}`)
  return { group, decimal }
}

function currencyAffixes(
  lang: Lang,
  currency: string,
  places: number,
): { prefix: string; suffix: string } {
  const parts = new Intl.NumberFormat(lang, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  }).formatToParts(1n)
  const first = parts.findIndex((part) => part.type === 'integer')
  const last = parts.reduce(
    (result, part, index) =>
      part.type === 'integer' ||
      part.type === 'group' ||
      part.type === 'decimal' ||
      part.type === 'fraction'
        ? index
        : result,
    -1,
  )
  if (first < 0 || last < first)
    throw new RangeError(`Unsupported currency format: ${currency}`)
  return {
    prefix: parts
      .slice(0, first)
      .map((part) => part.value)
      .join(''),
    suffix: parts
      .slice(last + 1)
      .map((part) => part.value)
      .join(''),
  }
}

function localizedDigits(value: bigint, places: number, lang: Lang): string {
  if (places === 0) return ''
  return new Intl.NumberFormat(lang, {
    useGrouping: false,
    minimumIntegerDigits: places,
    maximumFractionDigits: 0,
  }).format(value)
}

function groupedInteger(value: bigint, lang: Lang): string {
  return new Intl.NumberFormat(lang, {
    useGrouping: true,
    maximumFractionDigits: 0,
  }).format(value)
}

/** Normalize non-negative weights into fractions. All-zero weights remain zero. */
export function normalize(weights: Weights): Weights {
  let maximum = 0
  for (const criterion of criteria) {
    const weight = weights[criterion]
    if (!Number.isFinite(weight) || weight < 0)
      throw new RangeError(`Invalid weight for ${criterion}`)
    maximum = Math.max(maximum, weight)
  }
  const scaledTotal =
    maximum === 0
      ? 0
      : criteria.reduce(
          (sum, criterion) => sum + weights[criterion] / maximum,
          0,
        )
  const normalized = {} as Weights
  for (const criterion of criteria)
    normalized[criterion] =
      scaledTotal === 0 ? 0 : weights[criterion] / maximum / scaledTotal
  return normalized
}

/** Calculate contribution, break-even units, and contribution margin. */
export function economics(idea: Idea): {
  contribution: Money
  breakEven: bigint | null
  margin: number | null
} {
  const { price, variable, fixed } = idea
  if (price === null || variable === null || fixed === null) {
    return { contribution: null, breakEven: null, margin: null }
  }
  const contribution = price - variable
  const breakEven =
    contribution > 0n && fixed >= 0n
      ? (fixed + contribution - 1n) / contribution
      : null
  const margin =
    price > 0n ? (Number(contribution) / Number(price)) * 100 : null
  return { contribution, breakEven, margin }
}

function validRating(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value >= 1 && value <= 5
}

function evidenceCoverage(idea: Idea): string[] {
  return signals.filter((signal) => {
    const count = idea.evidence[signal]
    if (!Number.isInteger(count) || count < 0)
      throw new RangeError(`Invalid evidence count for ${signal}`)
    return count > 0
  })
}

function scoreFor(idea: Idea, weights: Weights): number | null {
  let usedWeight = 0
  let total = 0
  for (const criterion of criteria) {
    const weight = weights[criterion]
    const rating = idea.ratings[criterion]
    if (weight === 0 || rating === null) continue
    if (!validRating(rating)) continue
    usedWeight += weight
    total += weight * rating
  }
  return usedWeight === 0 ? null : (total / usedWeight) * 20
}

function equalScore(left: number, right: number): boolean {
  return (
    Math.abs(left - right) <=
    Number.EPSILON * Math.max(1, Math.abs(left), Math.abs(right)) * 8
  )
}

/** Analyze at most five ideas. Scores omit unknown ratings, while coverage counts observed evidence categories. */
export function analyze(
  ideas: Idea[],
  weights: Weights,
  resources: Resources,
): Result {
  if (ideas.length > 5)
    throw new RangeError('At most five ideas can be compared')
  const normalized = normalize(weights)
  const rows = ideas.map((idea) => ({
    idea,
    score: scoreFor(idea, normalized),
    coverage: evidenceCoverage(idea).length,
    rank: null as number | null,
    tied: false,
  }))
  const positiveWeights = criteria.filter(
    (criterion) => normalized[criterion] > 0,
  )

  let reason: Reason
  if (ideas.length === 0) reason = 'empty'
  else if (positiveWeights.length === 0) reason = 'weights'
  else if (
    resources.budget === null ||
    resources.hours === null ||
    !Number.isFinite(resources.hours) ||
    resources.hours < 0 ||
    ideas.some(
      (idea) =>
        idea.fixed === null ||
        idea.hours === null ||
        !Number.isFinite(idea.hours) ||
        idea.hours < 0,
    )
  )
    reason = 'resources'
  else if (ideas.some((idea) => idea.fixed! > resources.budget!))
    reason = 'budget'
  else if (ideas.some((idea) => idea.hours! > resources.hours!))
    reason = 'hours'
  else {
    const coverages = ideas.map((idea) => evidenceCoverage(idea).join('|'))
    if (coverages.some((coverage) => coverage !== coverages[0]))
      reason = 'unequal'
    else if (ideas.some((idea) => idea.evidence.sales <= 0)) reason = 'evidence'
    else if (
      ideas.some((idea) =>
        positiveWeights.some(
          (criterion) => !validRating(idea.ratings[criterion]),
        ),
      )
    )
      reason = 'ratings'
    else reason = 'ready'
  }

  const ordered = [...rows]
    .filter((row) => row.score !== null)
    .sort((a, b) => b.score! - a.score!)
  for (let index = 0; index < ordered.length; index++) {
    const row = ordered[index]
    const previous = ordered[index - 1]
    const next = ordered[index + 1]
    const tiedPrevious =
      previous?.score !== null &&
      previous?.score !== undefined &&
      equalScore(row.score!, previous.score)
    const tiedNext =
      next?.score !== null &&
      next?.score !== undefined &&
      equalScore(row.score!, next.score)
    row.tied = tiedPrevious || tiedNext
    row.rank = tiedPrevious ? previous!.rank : index + 1
  }

  if (
    reason === 'ready' &&
    ordered.length > 1 &&
    equalScore(ordered[0].score!, ordered[1].score!)
  )
    reason = 'tie'
  const sortedRows = [...rows].sort((a, b) => {
    if (a.score === null) return b.score === null ? 0 : 1
    if (b.score === null) return -1
    return b.score - a.score
  })
  return {
    rows: sortedRows,
    winner: reason === 'ready' && ordered[0] ? ordered[0].idea.id : null,
    reason,
  }
}

/** Return an exact ISO decimal string for a bigint amount in minor units. */
export function decimal(amount: bigint, currency: string): string {
  const places = currencyDigits(currency)
  const negative = amount < 0n
  const absolute = negative ? -amount : amount
  const scale = 10n ** BigInt(places)
  const whole = absolute / scale
  const fraction = absolute % scale
  const value =
    places === 0
      ? whole.toString()
      : `${whole}.${fraction.toString().padStart(places, '0')}`
  return negative && absolute !== 0n ? `-${value}` : value
}

/** Format minor units with localized separators and a visible ISO currency code. */
export function formatMoney(
  amount: bigint,
  lang: Lang,
  currency: string,
): string {
  assertLang(lang)
  const places = currencyDigits(currency)
  const negative = amount < 0n
  const absolute = negative ? -amount : amount
  const scale = 10n ** BigInt(places)
  const whole = absolute / scale
  const fraction = absolute % scale
  const formatter = new Intl.NumberFormat(lang, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })
  const parts = formatter.formatToParts(negative ? -1n : 1n)
  const integer = groupedInteger(whole, lang)
  const fractional = localizedDigits(fraction, places, lang)
  let output = ''
  let insertedInteger = false
  for (const part of parts) {
    if (part.type === 'integer' || part.type === 'group') {
      if (!insertedInteger) output += integer
      insertedInteger = true
    } else if (part.type === 'fraction') output += fractional
    else output += part.value
  }
  return output
}

function splitAffixes(
  value: string,
  lang: Lang,
  currency: string,
  places: number,
): string {
  const { prefix, suffix } = currencyAffixes(lang, currency, places)
  const negativeSign =
    new Intl.NumberFormat(lang)
      .formatToParts(-1)
      .find((part) => part.type === 'minusSign')?.value ?? '-'
  let input = value.trim()
  let negative = false
  if (input.startsWith(negativeSign)) {
    negative = true
    input = input.slice(negativeSign.length)
  }
  if (prefix && input.startsWith(prefix) && suffix && input.endsWith(suffix)) {
    input = input.slice(prefix.length, input.length - suffix.length)
  } else if (prefix && suffix === '' && input.startsWith(prefix)) {
    input = input.slice(prefix.length)
  } else if (suffix && prefix === '' && input.endsWith(suffix)) {
    input = input.slice(0, input.length - suffix.length)
  } else if (prefix || suffix) {
    // Bare localized numbers are accepted. Partial or misplaced currency codes are rejected below.
  }
  if (input.startsWith(negativeSign) || input.startsWith('-'))
    throw new RangeError('Invalid money amount')
  return `${negative ? '-' : ''}${input}`
}

function parseLocalizedDecimal(
  value: string,
  lang: Lang,
  maxFractionDigits: number | null,
): { coefficient: bigint; negative: boolean } {
  const { group, decimal: decimalSeparator } = localizedSeparators(lang)
  let input = value
  let negative = false
  if (input.startsWith('-')) {
    negative = true
    input = input.slice(1)
  }
  if (!input || input.startsWith('+'))
    throw new RangeError('Invalid localized number')
  const pieces = input.split(decimalSeparator)
  if (pieces.length > 2) throw new RangeError('Invalid localized number')
  if (maxFractionDigits === 0 && pieces.length === 2)
    throw new RangeError('Fraction digits are not allowed')
  let integerText = pieces[0]
  const fractionText = pieces[1] ?? ''
  if (!integerText) throw new RangeError('Invalid localized number')
  if (fractionText && !/^\d+$/.test(fractionText))
    throw new RangeError('Invalid localized number')
  if (maxFractionDigits !== null && fractionText.length > maxFractionDigits)
    throw new RangeError('Too many fraction digits')
  if (pieces.length === 2 && fractionText.length === 0)
    throw new RangeError('Invalid localized number')

  const groupExpression =
    lang === 'fr-CA' ? /[\u0020\u00a0\u202f]/ : new RegExp(escapeRegExp(group))
  if (groupExpression.test(integerText)) {
    const groups = integerText.split(groupExpression)
    if (
      !/^\d{1,3}$/.test(groups[0]) ||
      groups.slice(1).some((part) => !/^\d{3}$/.test(part))
    ) {
      throw new RangeError('Invalid digit grouping')
    }
    integerText = groups.join('')
  }
  if (!/^\d+$/.test(integerText))
    throw new RangeError('Invalid localized number')
  const normalized = `${integerText}${fractionText}`
  return { coefficient: BigInt(normalized), negative }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Parse a localized amount. Empty input maps to null and malformed input throws. */
export function parseMoney(text: string, lang: Lang, currency: string): Money {
  assertLang(lang)
  const places = currencyDigits(currency)
  if (text.trim() === '') return null
  const normalized = splitAffixes(text, lang, currency, places)
  const parsed = parseLocalizedDecimal(normalized, lang, places)
  const scale = 10n ** BigInt(places)
  const { decimal: decimalSeparator } = localizedSeparators(lang)
  const numberText = normalized.startsWith('-')
    ? normalized.slice(1)
    : normalized
  const fraction = numberText.includes(decimalSeparator)
    ? numberText.split(decimalSeparator)[1]
    : ''
  const amount = (parsed.coefficient * scale) / 10n ** BigInt(fraction.length)
  return parsed.negative ? -amount : amount
}

/** Parse a localized positive decimal rate and return canonical point notation. */
export function parseRate(text: string, lang: Lang): string {
  assertLang(lang)
  if (text.trim() === '') throw new RangeError('Rate is required')
  const parsed = parseLocalizedDecimal(text.trim(), lang, null)
  if (parsed.negative || parsed.coefficient === 0n)
    throw new RangeError('Rate must be positive')
  const { decimal: decimalSeparator } = localizedSeparators(lang)
  const input = text.trim()
  const unsigned = input.startsWith('-') ? input.slice(1) : input
  const fractionText = unsigned.includes(decimalSeparator)
    ? unsigned.split(decimalSeparator)[1]
    : ''
  const digitsOnly = parsed.coefficient
    .toString()
    .padStart(fractionText.length + 1, '0')
  const integer =
    fractionText.length === 0
      ? digitsOnly
      : digitsOnly.slice(0, -fractionText.length)
  const fraction =
    fractionText.length === 0
      ? ''
      : digitsOnly.slice(-fractionText.length).replace(/0+$/, '')
  return fraction
    ? `${BigInt(integer).toString()}.${fraction}`
    : BigInt(integer).toString()
}

function canonicalRate(value: string): {
  coefficient: bigint
  denominator: bigint
  canonical: string
} {
  if (!/^\d+(?:\.\d+)?$/.test(value))
    throw new RangeError('Invalid canonical rate')
  const [integer, fraction = ''] = value.split('.')
  const coefficient = BigInt(`${integer}${fraction}`)
  if (coefficient <= 0n) throw new RangeError('Rate must be positive')
  const normalizedFraction = fraction.replace(/0+$/, '')
  const canonical = normalizedFraction
    ? `${BigInt(integer).toString()}.${normalizedFraction}`
    : BigInt(integer).toString()
  if (canonical !== value) throw new RangeError('Rate must be canonical')
  return { coefficient, denominator: 10n ** BigInt(fraction.length), canonical }
}

function validIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const monthDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return month >= 1 && month <= 12 && day >= 1 && day <= monthDays[month - 1]
}

/** Convert minor units using an exact decimal rate and half-up rounding to target minor units. */
export function convert(amount: bigint, fx: Conversion): bigint {
  const fromDigits = currencyDigits(fx.from)
  const toDigits = currencyDigits(fx.to)
  const rate = canonicalRate(fx.rate)
  if (!validIsoDate(fx.date)) throw new RangeError('Invalid conversion date')
  if (typeof fx.source !== 'string' || fx.source.trim() === '')
    throw new RangeError('Conversion source is required')

  const numerator =
    (amount < 0n ? -amount : amount) *
    rate.coefficient *
    10n ** BigInt(toDigits)
  const denominator = rate.denominator * 10n ** BigInt(fromDigits)
  let converted = numerator / denominator
  const remainder = numerator % denominator
  if (remainder * 2n >= denominator) converted += 1n
  return amount < 0n ? -converted : converted
}
