import { afterEach, describe, expect, it, vi } from 'vitest'
import { calendarFile, calendarZone } from '../src/calendar.js'
import type { Lang } from '../src/model.js'

const URL_LINE = 'URL:https://www.ycojuc.dev/herramientas/ideaproof/'

function makeCalendar(
  lang: Lang = 'en-CA',
  alarmMinutes: number | null = null,
): string {
  return calendarFile({ lang, date: '2024-01-15', time: '09:30', alarmMinutes })
}

function propertyValue(ics: string, property: string): string {
  const line = ics
    .split('\r\n')
    .find((entry) => entry.startsWith(`${property}:`))
  if (!line) throw new Error(`Missing ${property} property.`)
  return line.slice(property.length + 1)
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('calendar export', () => {
  it('uses the local IANA zone to convert local date and time to UTC', () => {
    vi.stubEnv('TZ', 'America/New_York')
    expect(calendarZone()).toBe('America/New_York')
    expect(propertyValue(makeCalendar(), 'DTSTART')).toBe('20240115T143000Z')

    vi.stubEnv('TZ', 'Europe/Paris')
    expect(calendarZone()).toBe('Europe/Paris')
    expect(propertyValue(makeCalendar(), 'DTSTART')).toBe('20240115T083000Z')
  })

  it('uses the daylight offset for the requested local date and rejects a DST gap', () => {
    vi.stubEnv('TZ', 'America/New_York')
    const summer = calendarFile({
      lang: 'en-CA',
      date: '2024-07-15',
      time: '09:30',
      alarmMinutes: null,
    })
    expect(propertyValue(summer, 'DTSTART')).toBe('20240715T133000Z')
    const repeatedHour = calendarFile({
      lang: 'en-CA',
      date: '2024-11-03',
      time: '01:30',
      alarmMinutes: null,
    })
    expect(propertyValue(repeatedHour, 'DTSTART')).toBe('20241103T053000Z')
    expect(() =>
      calendarFile({
        lang: 'en-CA',
        date: '2024-03-10',
        time: '02:30',
        alarmMinutes: null,
      }),
    ).toThrow(RangeError)
  })

  it('rejects invalid dates and 24-hour clock values', () => {
    vi.stubEnv('TZ', 'UTC')
    for (const date of ['2024-02-30', '2024-13-01', '24-01-01', '2024-1-01']) {
      expect(() =>
        calendarFile({
          lang: 'en-CA',
          date,
          time: '09:00',
          alarmMinutes: null,
        }),
      ).toThrow(RangeError)
    }
    for (const time of ['24:00', '12:60', '9:00', '12:5']) {
      expect(() =>
        calendarFile({
          lang: 'en-CA',
          date: '2024-01-15',
          time,
          alarmMinutes: null,
        }),
      ).toThrow(RangeError)
    }
    vi.stubEnv('TZ', 'Etc/GMT+12')
    expect(() =>
      calendarFile({
        lang: 'en-CA',
        date: '9999-12-31',
        time: '23:30',
        alarmMinutes: null,
      }),
    ).toThrow(RangeError)
  })

  it('emits a neutral localized event, a non-personal UID and a UTC DTSTAMP', () => {
    const titles: Record<Lang, string> = {
      'en-CA': 'IdeaProof reminder',
      'es-MX': 'Recordatorio de IdeaProof',
      'fr-CA': 'Rappel IdeaProof',
    }
    const alarms: Record<Lang, string> = {
      'en-CA': 'Time to review your plan.',
      'es-MX': 'Es hora de revisar tu plan.',
      'fr-CA': 'C’est le moment de revoir votre plan.',
    }

    for (const lang of Object.keys(titles) as Lang[]) {
      const ics = makeCalendar(lang, 15)
      expect(propertyValue(ics, 'SUMMARY')).toBe(titles[lang])
      expect(ics).toContain(`DESCRIPTION:${alarms[lang]}`)
      expect(ics).toContain(URL_LINE)
      expect(ics).toContain(`TRIGGER:-PT15M`)
    }

    const ics = makeCalendar()
    const uid = propertyValue(ics, 'UID')
    expect(uid).toMatch(/^[0-9a-f-]{36}@ideaproof\.ycojuc\.dev$/i)
    expect(propertyValue(makeCalendar(), 'UID')).not.toBe(uid)
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/)
    expect(calendarZone()).not.toBe('')
    expect(ics).not.toMatch(/(?:TZID|X-WR-TIMEZONE):/)
  })

  it('keeps the event limited to static data and ignores extra private fields', () => {
    const secret = 'Private venture — Alex Example — alex@example.test'
    const input = {
      lang: 'es-MX' as const,
      date: '2024-01-15',
      time: '09:30',
      alarmMinutes: null,
      ideaName: secret,
      audience: secret,
      problem: secret,
      address: secret,
      email: secret,
    }
    const ics = calendarFile(input)

    expect(ics).not.toContain(secret)
    expect(ics).not.toContain('alex@example.test')
    expect(ics).toContain(URL_LINE)
    expect(ics).not.toMatch(/^URL:.*[?#]/m)
    expect(propertyValue(ics, 'UID')).not.toContain(secret)
  })

  it('omits a null alarm, triggers zero minutes at the event start and rejects invalid minutes', () => {
    expect(makeCalendar('en-CA', null)).not.toContain('BEGIN:VALARM')
    expect(makeCalendar('en-CA', 0)).toContain('TRIGGER:PT0M\r\n')
    expect(makeCalendar('en-CA', 45)).toContain('TRIGGER:-PT45M\r\n')
    for (const alarmMinutes of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => makeCalendar('en-CA', alarmMinutes)).toThrow(RangeError)
    }
  })

  it('uses CRLF and folds physical lines at 75 UTF-8 octets', () => {
    const ics = makeCalendar('fr-CA', 30)
    expect(ics).not.toMatch(/(?<!\r)\n|\r(?!\n)/)
    expect(ics.endsWith('\r\n')).toBe(true)
    for (const line of ics.split('\r\n').filter(Boolean)) {
      expect(new TextEncoder().encode(line).byteLength).toBeLessThanOrEqual(75)
    }
  })
})
