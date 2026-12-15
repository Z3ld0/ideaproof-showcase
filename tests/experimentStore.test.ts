import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  clearExperiments,
  forgetSession,
  restoreSession,
  sessionKey,
  storeSession,
} from '../src/experimentStore'
import { demo } from '../src/session'
import { recordObservation, type Experiment } from '../src/experiments'
import { analyze } from '../src/engine'
import { buildReport } from '../src/export'
import { languages } from '../src/i18n'
import { experimentCopy } from '../src/experimentCopy'

const data = new Map<string, string>()
beforeEach(() => {
  data.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, v: string) => data.set(key, v),
    removeItem: (key: string) => data.delete(key),
  })
})
afterEach(() => vi.unstubAllGlobals())

function fixture() {
  const s = demo('es-MX'),
    id = s.ideas[0].id
  const exp: Experiment = {
    id: 'test',
    action: 'Preguntar por la entrega',
    date: '2030-06-15',
    cap: 1n,
    currency: 'CAD',
    signal: 'Pide entrega semanal',
    decisions: { met: 'go', missed: 'stop', unclear: 'pivot' },
  }
  const { idea, result } = recordObservation(s, id, exp, {
    notes: 'Pidieron una muestra.',
    outcome: 'missed',
    ratings: { demand: 3 },
    evidence: { interviews: 1, sales: 0, quotes: 0, alternatives: 0 },
  })
  s.ideas[0] = idea
  s.plans[id].experiments = [{ ...exp, result }]
  s.plans[id].checks[7] = true
  s.plans[id].rules.go = 'Una entrega pagada'
  return { id, s }
}
it('restores exact minor units, a sparse checklist, decisions and localized demo fields only after consent', () => {
  const { id, s } = fixture()
  s.resources.budget = BigInt(Number.MAX_SAFE_INTEGER) + 100n
  expect(restoreSession('es-MX')).toBeNull()
  storeSession(s, 'es-MX', id)
  const restored = restoreSession('fr-CA')!
  expect(restored.selected).toBe(id)
  expect(restored.session.resources.budget).toEqual(s.resources.budget)
  expect(restored.session.ideas[0].name).toEqual('Abonnement café')
  expect(restored.session.plans[id].experiments).toEqual(
    s.plans[id].experiments,
  )
  expect(restored.session.plans[id].checks).toEqual([
    true,
    true,
    false,
    false,
    false,
    false,
    false,
    true,
  ])
})
it('can delete just records or just the device copy without losing preferences or matrix changes', () => {
  const { id, s } = fixture()
  data.set('other.setting', 'keep')
  data.set('ideaproof.lang', 'fr-CA')
  const cleared = clearExperiments(s)
  expect(cleared.plans[id].experiments).toEqual([])
  expect(cleared.plans[id].rules).toEqual(s.plans[id].rules)
  expect(cleared.ideas).toEqual(s.ideas)
  storeSession(cleared, 'es-MX', id)
  expect(data.get(sessionKey)).not.toContain('Pidieron una muestra.')
  forgetSession()
  expect(restoreSession('fr-CA')).toBeNull()
  expect([...data]).toEqual([
    ['other.setting', 'keep'],
    ['ideaproof.lang', 'fr-CA'],
  ])
})
it('rejects damaged storage and reports write failures', () => {
  const { id, s } = fixture()
  storeSession(s, 'es-MX', id)
  data.set(sessionKey, data.get(sessionKey)!.replace('"CAD"', '"XXX"'))
  expect(() => restoreSession('es-MX')).toThrow()
  vi.stubGlobal('localStorage', {
    setItem: () => {
      throw new Error('quota')
    },
  })
  expect(() => storeSession(s, 'es-MX', id)).toThrow('quota')
})
it.each(languages)('exports decisions and snapshots in %s', (lang) => {
  const { s } = fixture(),
    x = experimentCopy(lang)
  const report = JSON.stringify(
    buildReport(s, lang, analyze(s.ideas, s.weights, s.resources)),
  )
  for (const value of [
    x('history'),
    x('before'),
    x('after'),
    x('outcomeMissed'),
    x('recommendation'),
    'Pidieron una muestra.',
    '"amount":"0.01","currency":"CAD"',
  ])
    expect(report).toContain(value)
})
it('refuses evidence count overflow before applying any edit', () => {
  const { id, s } = fixture()
  s.ideas[0].evidence.interviews = Number.MAX_SAFE_INTEGER
  const exp = s.plans[id].experiments![0]
  expect(() =>
    recordObservation(s, id, { ...exp, result: undefined }, exp.result!),
  ).toThrow(RangeError)
  expect(s.ideas[0].evidence.interviews).toEqual(Number.MAX_SAFE_INTEGER)
})
