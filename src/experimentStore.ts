import { codes } from './currencies'
import { criteria, signals, type Lang, type Idea, type Ratings } from './model'
import { languages } from './i18n'
import { localizeDemo, type Session } from './session'
import type { Experiment, Snapshot } from './experiments'
import { validLab } from './channels'
import { convert } from './engine'

export const sessionKey = 'ideaproof.session.v1'
const text = (v: unknown) => typeof v === 'string'
const nonempty = (v: unknown) => typeof v === 'string' && !!v.trim()
export const objectWithKeys = (v: unknown, allowed: readonly string[]) =>
  v !== null &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.keys(v).every((k) => allowed.includes(k))
const amount = (v: unknown) => typeof v === 'bigint' && v >= 0n
const hours = (v: number | null) =>
  v === null || (Number.isFinite(v) && v >= 0 && v <= 7 * 24)
const rule = (v: string) => ['go', 'pivot', 'stop'].includes(v)
const ratings = (r: Partial<Ratings>) =>
  objectWithKeys(r, criteria) &&
  Object.entries(r).every(
    ([k, v]) =>
      criteria.some((c) => c === k) &&
      (v === null || (Number.isInteger(v) && v >= 1 && v <= 5)),
  )
const evidence = (e: Idea['evidence']) =>
  objectWithKeys(e, signals) &&
  signals.every((k) => Number.isSafeInteger(e[k]) && e[k] >= 0)
function ideaValid(i: Idea) {
  return (
    objectWithKeys(i, [
      'id',
      'name',
      'audience',
      'offer',
      'skills',
      'problem',
      'price',
      'variable',
      'fixed',
      'quote',
      'quoteCurrency',
      'hours',
      'icon',
      'ratings',
      'evidence',
    ]) &&
    [i.id, i.name, i.audience, i.offer, i.skills, i.problem].every(text) &&
    nonempty(i.id) &&
    nonempty(i.name) &&
    !Object.hasOwn(Object.prototype, i.id) &&
    codes.includes(i.quoteCurrency) &&
    [i.price, i.variable, i.fixed, i.quote].every(
      (v) => v === null || amount(v),
    ) &&
    hours(i.hours) &&
    Number.isInteger(i.icon) &&
    i.icon >= 0 &&
    i.icon < 5 &&
    criteria.every((k) => Object.hasOwn(i.ratings, k)) &&
    ratings(i.ratings) &&
    evidence(i.evidence)
  )
}
function validSnapshot(s: Snapshot) {
  // A weighted mean of all fives can round to 100.00000000000001.
  const fullScale = 100 * (1 + criteria.length * Number.EPSILON)
  return (
    objectWithKeys(s, ['score', 'coverage', 'tied']) &&
    (s.score === null ||
      (Number.isFinite(s.score) && s.score >= 0 && s.score <= fullScale)) &&
    typeof s.tied === 'boolean' &&
    Number.isInteger(s.coverage) &&
    s.coverage >= 0 &&
    s.coverage <= signals.length
  )
}
function validExperiment(e: Experiment) {
  const r = e.result
  return (
    objectWithKeys(e, [
      'id',
      'action',
      'signal',
      'date',
      'cap',
      'currency',
      'decisions',
      'result',
    ]) &&
    [e.id, e.action, e.signal, e.date].every(nonempty) &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
    Number.isFinite(Date.parse(e.date)) &&
    new Date(e.date).toISOString().slice(0, 10) === e.date &&
    amount(e.cap) &&
    codes.includes(e.currency) &&
    objectWithKeys(e.decisions, ['met', 'missed', 'unclear']) &&
    [e.decisions.met, e.decisions.missed, e.decisions.unclear].every(rule) &&
    (r === undefined ||
      (objectWithKeys(r, [
        'outcome',
        'notes',
        'evidence',
        'ratings',
        'before',
        'after',
        'decision',
      ]) &&
        ['met', 'missed', 'unclear'].includes(r.outcome) &&
        nonempty(r.notes) &&
        evidence(r.evidence) &&
        ratings(r.ratings) &&
        validSnapshot(r.before) &&
        validSnapshot(r.after) &&
        (signals.some((k) => r.evidence[k] > 0) ||
          Object.keys(r.ratings).length === 0) &&
        (r.outcome !== 'unclear' ||
          (signals.every((k) => r.evidence[k] === 0) &&
            r.before.score === r.after.score &&
            r.before.coverage === r.after.coverage &&
            r.before.tied === r.after.tied)) &&
        r.decision === e.decisions[r.outcome]))
  )
}
export function validSession(s: Session) {
  return (
    objectWithKeys(s, [
      'demo',
      'resources',
      'weights',
      'ideas',
      'plans',
      'conversions',
    ]) &&
    objectWithKeys(s.resources, ['currency', 'budget', 'hours']) &&
    typeof s.demo === 'boolean' &&
    codes.includes(s.resources.currency) &&
    hours(s.resources.hours) &&
    (s.resources.budget === null || amount(s.resources.budget)) &&
    objectWithKeys(s.weights, criteria) &&
    criteria.every(
      (k) =>
        Number.isFinite(s.weights[k]) &&
        s.weights[k] >= 0 &&
        s.weights[k] <= 5 &&
        Number.isInteger(2 * s.weights[k]),
    ) &&
    Array.isArray(s.ideas) &&
    s.ideas.length <= 5 &&
    s.ideas.every(ideaValid) &&
    new Set(s.ideas.map((i) => i.id)).size === s.ideas.length &&
    new Set(s.ideas.map((i) => i.icon)).size === s.ideas.length &&
    s.plans &&
    typeof s.plans === 'object' &&
    !Array.isArray(s.plans) &&
    Object.entries(s.plans).every(
      ([id, p]) =>
        s.ideas.some((i) => i.id === id) &&
        objectWithKeys(p, ['cap', 'checks', 'rules', 'experiments', 'lab']) &&
        amount(p.cap) &&
        p.cap <= (s.resources.budget ?? 0n) &&
        Array.isArray(p.checks) &&
        p.checks.length <= 8 &&
        p.checks.every((c) => typeof c === 'boolean') &&
        objectWithKeys(p.rules, ['go', 'pivot', 'stop']) &&
        Object.values(p.rules).every(text) &&
        (p.lab === undefined || validLab(p.lab)) &&
        (p.experiments === undefined ||
          (Array.isArray(p.experiments) &&
            new Set(p.experiments.map((e) => e.id)).size ===
              p.experiments.length &&
            p.experiments.filter((e) => !e.result).length <= 1 &&
            p.experiments.every(validExperiment))),
    ) &&
    Array.isArray(s.conversions) &&
    s.conversions.every((fx, index) => {
      if (
        !objectWithKeys(fx, ['from', 'to', 'date', 'rate', 'source']) ||
        ![fx.source, fx.rate, fx.date].every(text) ||
        !codes.includes(fx.from) ||
        !codes.includes(fx.to) ||
        fx.to !== (s.conversions[index + 1]?.from ?? s.resources.currency)
      )
        return false
      // Reuse the exact currency, date, source and rate checks from explicit conversion.
      try {
        convert(0n, fx)
        return true
      } catch {
        return false
      }
    })
  )
}

export function encodeData(value: unknown) {
  return JSON.stringify(value, (k, v) => {
    if (typeof v === 'bigint') return { minor: v.toString() }
    // Unchecked tasks can be empty slots in the plan.
    if (k === 'checks' && Array.isArray(v)) return Array.from(v, Boolean)
    return v
  })
}

export function storeSession(session: Session, lang: Lang, selected: string) {
  localStorage.setItem(sessionKey, encodeData({ session, lang, selected }))
}

export function decodeData(data: string) {
  return JSON.parse(data, (key, v) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key))
      throw new TypeError()
    if (v && typeof v === 'object' && Object.hasOwn(v, 'minor')) {
      if (
        Object.keys(v).length !== 1 ||
        typeof v.minor !== 'string' ||
        !/^(0|[1-9]\d*)$/.test(v.minor)
      )
        throw new TypeError()
      return BigInt(v.minor)
    }
    return v
  })
}

export function restoreSession(
  lang: Lang,
): { session: Session; selected: string } | null {
  const data = localStorage.getItem(sessionKey)
  if (!data) return null
  const saved = decodeData(data)
  if (
    !languages.includes(saved.lang) ||
    !validSession(saved.session) ||
    !text(saved.selected)
  )
    throw new TypeError()
  return {
    session: localizeDemo(saved.session, saved.lang, lang),
    selected: saved.selected,
  }
}

export function forgetSession() {
  localStorage.removeItem(sessionKey)
}

export function clearExperiments(session: Session): Session {
  const plans = Object.fromEntries(
    Object.entries(session.plans).map(([id, p]) => [
      id,
      { ...p, experiments: [] },
    ]),
  )
  return { ...session, plans }
}
