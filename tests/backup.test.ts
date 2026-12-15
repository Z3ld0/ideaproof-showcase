import { expect, it, vi, afterEach } from 'vitest'
import {
  defaultSelection,
  makeBackup,
  prepareBackup,
  previewBackup,
  readBackup,
} from '../src/backup'
import { sealBackup, BackupError } from '../src/backupCrypto'
import { createLab, calculateChannel } from '../src/channels'
import { channelExperiment } from '../src/channelExperiment'
import { demo, convertSession } from '../src/session'
import {
  decodeData,
  encodeData,
  restoreSession,
  storeSession,
} from '../src/experimentStore'
import { recordObservation, type Experiment } from '../src/experiments'
import { languages } from '../src/i18n'
import { criteria } from '../src/model'

afterEach(() => vi.unstubAllGlobals())
function fixture() {
  const s = demo('es-MX')
  const id = s.ideas[0].id
  const lab = createLab(s.ideas[0])
  Object.assign(lab.marketplace, {
    price: 42950n,
    volume: 15,
    shipping: 199n,
    flatFee: 32n,
    feePercent: '10.75',
    hours: '12.25',
  })
  lab.wholesale.price = 9007199254740993n
  const e: Experiment = {
    id: 'first',
    action: 'Clase de prueba',
    date: '2030-02-11',
    cap: 131n,
    currency: 'CAD',
    signal: 'Hay reservas',
    decisions: { met: 'go', missed: 'stop', unclear: 'pivot' },
  }
  const completed = recordObservation(s, id, e, {
    outcome: 'met',
    notes: 'Reservas en mostrador',
    evidence: { interviews: 1, sales: 0, quotes: 0, alternatives: 0 },
    ratings: { ease: 3 },
  })
  s.ideas[0] = completed.idea
  s.ideas[2].name = 'No incluir esta idea'
  s.weights.competition = 2.5
  s.plans[id] = {
    checks: [true, false, true],
    cap: 450n,
    lab,
    rules: { stop: 'Se supera el tope' },
    experiments: [
      { ...e, id: 'second', action: 'Segunda clase' },
      { ...e, result: completed.result },
    ],
  }
  return { s, id, lab, selection: defaultSelection(s) }
}

it('round trips an encrypted session across languages with exact amounts, weights and experiments', async () => {
  const { s, id, selection } = fixture()
  const password = 'Été té こんにちは 🧪'
  const bytes = await makeBackup(s, 'es-MX', id, selection, password)
  const file = new TextDecoder().decode(bytes)
  for (const secret of [
    s.ideas[0].name,
    password,
    'Reservas en mostrador',
    '9007199254740993',
    'Segunda clase',
  ])
    expect(file).not.toContain(secret)
  const { session, selected } = await previewBackup(bytes, password, 'fr-CA')
  expect(session.ideas[0].name).toEqual('Abonnement café')
  expect(session.ideas[0].evidence).toEqual(s.ideas[0].evidence)
  expect(session.ideas[0].ratings).toEqual(s.ideas[0].ratings)
  expect(session.plans).toEqual(s.plans)
  expect(session.weights).toEqual(s.weights)
  expect(selected).toBe(id)
  expect(s.ideas[0].name).toBe('Suscripción de café')
})

it('preserves full-score observations with floating-point rounding in the weighted mean', () => {
  const { s, id, selection } = fixture()
  const p = s.plans[id],
    experiment = p.experiments![0]
  criteria.forEach((k, i) => {
    s.weights[k] = [0, 2.5, 0.5, 1, 1.5, 2, 2.5, 3][i]
    s.ideas[0].ratings[k] = 5
  })
  const { result } = recordObservation(s, id, experiment, {
    outcome: 'unclear',
    notes: 'Sin respuesta',
    ratings: {},
    evidence: { interviews: 0, quotes: 0, sales: 0, alternatives: 0 },
  })
  p.experiments = [{ ...experiment, result }]
  expect(result.before.score).toBeCloseTo(100)
  const copy = readBackup(prepareBackup(s, 'es-MX', id, selection), 'es-MX')
  expect(copy.session.plans[id].experiments?.[0].result).toEqual(result)
})
it('physically excludes unselected ideas, sections and experiments before encryption', () => {
  const { s, id, selection } = fixture()
  const existing = structuredClone(s)
  const data = prepareBackup(s, 'es-MX', s.ideas[2].id, {
    ...selection,
    ideaIds: [id],
    experimentIds: ['second'],
    lab: false,
    plans: false,
    matrix: false,
  })
  for (const secret of [
    'Se supera el tope',
    'No incluir esta idea',
    'Reservas en mostrador',
    '9007199254740993',
    'Clase de prueba',
  ])
    expect(data).not.toContain(secret)
  const loaded = readBackup(data, 'es-MX')
  expect(loaded.selected).toBe(id)
  expect(loaded.session.ideas).toHaveLength(1)
  expect(loaded.session.plans[id].experiments?.map((e) => e.id)).toEqual([
    'second',
  ])
  expect(loaded.session.plans[id].lab).toBeUndefined()
  expect(loaded.session.plans[id].rules).toEqual({})
  expect(loaded.session.weights.competition).toBe(1)
  expect(loaded.session.ideas[0].evidence.interviews).toBe(0)
  expect(loaded.session.ideas[0].quote).toBeNull()
  expect(loaded.session.ideas[0].ratings.ease).toBeNull()
  expect(s).toEqual(existing)
  expect(() =>
    prepareBackup(s, 'es-MX', id, { ...selection, ideaIds: [] }),
  ).toThrow()
})
it('rejects authenticated but invalid payloads without applying them', async () => {
  const { s, id, selection } = fixture()
  const data = prepareBackup(s, 'es-MX', id, selection)
  const original = structuredClone(s)
  const damaged = decodeData(data)
  damaged.session.plans[id].lab.marketplace.flatFee = -1n
  const encrypted = await sealBackup(encodeData(damaged), 'private')
  await expect(
    previewBackup(encrypted, 'private', 'es-MX'),
  ).rejects.toMatchObject({ code: 'damaged' })
  for (const [property, value, code] of [
    ['version', 2, 'version'],
    ['app', 'Other', 'app'],
    ['selected', 'foreign', 'damaged'],
    ['created', 'tomorrow', 'damaged'],
  ]) {
    const invalid = decodeData(data)
    invalid[property] = value
    expect(() => readBackup(encodeData(invalid), 'en-CA')).toThrowError(
      expect.objectContaining({ code }),
    )
  }
  for (const bad of [
    data.replace('"competition":2.5', '"competition":6'),
    data.replace('"CAD"', '"ZZZ"'),
    data.replace('2030-02-11', '2030-02-31'),
    data.replace('"minor":"42950"', '"minor":"12.5"'),
    data.replace('"interviews":7', '"interviews":-1'),
    data.replace('"hours":"12.25"', '"hours":"0"'),
    data.replace('"feePercent":"10.75"', '"feePercent":"105"'),
    data.replace('"id":"second"', '"id":"first"'),
    data.replace('"matrix":true', '"matrix":false'),
    data.replace('"lab":true', '"lab":false'),
    data.replace('"checks":[true,false,true]', '"checks":[true,"false",true]'),
    data.replace('"app":', '"__proto__":{},"app":'),
    data.replace('"app":', '"unknown":{},"app":'),
    '{}',
    'null',
    '[',
  ]) {
    expect(bad).not.toBe(data)
    expect(() => readBackup(bad, 'es-MX')).toThrow(BackupError)
  }
  expect(s).toEqual(original)
})
it('converts channel money only on explicit conversion, preserving historical currencies', () => {
  const { s, id, lab, selection } = fixture()
  const converted = convertSession(s, {
    from: 'CAD',
    to: 'JPY',
    rate: '100',
    date: '2030-02-11',
    source: 'QA',
  })
  const restored = readBackup(
    prepareBackup(converted, 'es-MX', id, selection),
    'en-CA',
  ).session
  expect(restored.plans[id].lab?.marketplace.price).toBe(42950n)
  expect(restored.resources.currency).toBe('JPY')
  expect(restored.plans[id].lab?.marketplace.hours).toBe(lab.marketplace.hours)
  expect(restored.plans[id].experiments?.[0].currency).toBe('CAD')
  expect(s.resources.currency).toBe('CAD')
})
it('retains per-idea labs only when using the opt-in store', () => {
  const { s, id } = fixture()
  const map = new Map()
  vi.stubGlobal('localStorage', {
    setItem: (k: string, v: string) => map.set(k, v),
    getItem: (k: string) => map.get(k),
  })
  const file = prepareBackup(s, 'es-MX', id, defaultSelection(s))
  const { session } = readBackup(file, 'es-MX')
  expect(map.size).toBe(0)
  storeSession(session, 'es-MX', id)
  const saved = restoreSession('en-CA')!.session
  expect(saved.plans[id].lab).toEqual(s.plans[id].lab)
  expect(saved.plans['sample-1']).toBeUndefined()
})
it.each(languages)(
  'prefills an editable draft without applying the hypothesis in %s',
  (lang) => {
    const { s, lab } = fixture()
    const before = structuredClone(s)
    const draft = channelExperiment(
      { lab, channel: 'marketplace' },
      lang,
      'CAD',
    )
    expect(draft.action).toContain('CAD')
    expect(draft.signal).toContain('15')
    expect(draft.signal).toContain(lang === 'fr-CA' ? '12,25' : '12.25')
    expect(calculateChannel(lab.marketplace).contribution).toBeGreaterThan(0n)
    expect(s).toEqual(before)
  },
)
