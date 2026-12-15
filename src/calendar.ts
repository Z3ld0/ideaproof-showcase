import type { Lang } from './model.js'

const STATIC_URL = 'https://www.ycojuc.dev/herramientas/ideaproof/'
const LOCALE_COPY: Record<
  Lang,
  { summary: string; description: string; alarm: string }
> = {
  'en-CA': {
    summary: 'IdeaProof reminder',
    description: 'Time to review your plan.',
    alarm: 'Time to review your plan.',
  },
  'es-MX': {
    summary: 'Recordatorio de IdeaProof',
    description: 'Es hora de revisar tu plan.',
    alarm: 'Es hora de revisar tu plan.',
  },
  'fr-CA': {
    summary: 'Rappel IdeaProof',
    description: 'C’est le moment de revoir votre plan.',
    alarm: 'C’est le moment de revoir votre plan.',
  },
}
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/
const UTF8_ENCODER = new TextEncoder()

export function calendarZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

function invalidLocalDateTime(): never {
  throw new RangeError(
    'The local date and time are invalid or do not exist in this time zone.',
  )
}

function toUtcDateTime(date: string, time: string): string {
  const dateParts = DATE_PATTERN.exec(date)
  const timeParts = TIME_PATTERN.exec(time)
  if (!dateParts || !timeParts) return invalidLocalDateTime()

  const year = Number(dateParts[1])
  const month = Number(dateParts[2])
  const day = Number(dateParts[3])
  const hour = Number(timeParts[1])
  const minute = Number(timeParts[2])
  const localDateTime = new Date(`${date}T${time}:00`)

  if (
    Number.isNaN(localDateTime.getTime()) ||
    localDateTime.getFullYear() !== year ||
    localDateTime.getMonth() !== month - 1 ||
    localDateTime.getDate() !== day ||
    localDateTime.getHours() !== hour ||
    localDateTime.getMinutes() !== minute
  ) {
    return invalidLocalDateTime()
  }

  const utcDateTime = localDateTime.toISOString()
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(utcDateTime)) {
    throw new RangeError(
      'The UTC date is outside the four-digit RFC 5545 year range.',
    )
  }
  return utcDateTime.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function foldLine(line: string): string {
  let folded = ''
  let columnOctets = 0

  for (const character of line) {
    const characterOctets = UTF8_ENCODER.encode(character).byteLength
    if (columnOctets + characterOctets > 75) {
      folded += '\r\n '
      columnOctets = 1
    }
    folded += character
    columnOctets += characterOctets
  }

  return folded
}

function utcStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
}

function createUid(): string {
  const token = globalThis.crypto?.randomUUID?.()
  if (!token)
    throw new Error(
      'A secure random UUID is required to create a calendar UID.',
    )
  return `${token}@ideaproof.ycojuc.dev`
}

export function calendarFile({
  lang,
  date,
  time,
  alarmMinutes,
}: {
  lang: Lang
  date: string
  time: string
  alarmMinutes: number | null
}): string {
  const copy = LOCALE_COPY[lang]
  if (!copy) throw new RangeError('Unsupported calendar language.')
  const start = toUtcDateTime(date, time)

  if (
    alarmMinutes !== null &&
    (!Number.isSafeInteger(alarmMinutes) || alarmMinutes < 0)
  ) {
    throw new RangeError(
      'Alarm minutes must be a non-negative safe integer or null.',
    )
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yediel Cojuc//IdeaProof//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${createUid()}`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${start}`,
    `SUMMARY:${escapeText(copy.summary)}`,
    `DESCRIPTION:${escapeText(copy.description)}`,
    `URL:${STATIC_URL}`,
  ]

  if (alarmMinutes !== null) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `TRIGGER:${alarmMinutes === 0 ? 'PT0M' : `-PT${alarmMinutes}M`}`,
      `DESCRIPTION:${escapeText(copy.alarm)}`,
      'END:VALARM',
    )
  }

  lines.push('END:VEVENT', 'END:VCALENDAR')
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}
