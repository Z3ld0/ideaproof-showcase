import { BackupError, openBackup, sealBackup } from './backupCrypto'
import {
  decodeData,
  encodeData,
  objectWithKeys,
  validSession,
} from './experimentStore'
import { languages } from './i18n'
import { criteria, signals, type Lang, type Ratings } from './model'
import { empty, localizeDemo, newPlan, type Session } from './session'

export const sections = ['matrix', 'lab', 'plans'] as const
export type Sections = Record<(typeof sections)[number], boolean>
export type Selection = Sections & {
  ideaIds: string[]
  experimentIds: string[]
}
export type RestorePreview = {
  session: Session
  selected: string
  includes: Sections
  created: string
}

export function defaultSelection(session: Session): Selection {
  return {
    matrix: true,
    lab: true,
    plans: true,
    ideaIds: session.ideas.map((i) => i.id),
    experimentIds: Object.values(session.plans).flatMap(
      (p) => p.experiments?.map((e) => e.id) ?? [],
    ),
  }
}

// Build a separate snapshot before starting any asynchronous work. Omitted
// matrix values go back to the same neutral state as a newly created idea.
export function prepareBackup(
  session: Session,
  lang: Lang,
  selected: string,
  selection: Selection,
) {
  const { matrix, lab, plans, ideaIds, experimentIds } = selection
  const currency = session.resources.currency
  const ideas = session.ideas
    .filter((i) => ideaIds.includes(i.id))
    .map((i) =>
      matrix
        ? i
        : {
            ...i,
            ratings: Object.fromEntries(
              criteria.map((k) => [k, null]),
            ) as Ratings,
            evidence: { interviews: 0, alternatives: 0, quotes: 0, sales: 0 },
            quote: null,
            quoteCurrency: currency,
          },
    )
  if (!ideas.length) throw new TypeError()
  const copy: Session = {
    ...session,
    ideas,
    weights: matrix ? session.weights : empty(currency).weights,
    plans: {},
  }
  for (const { id } of ideas) {
    const source = session.plans[id]
    if (!source) continue
    const tests =
      source.experiments?.filter((e) => experimentIds.includes(e.id)) ?? []
    if (!plans && !(lab && source.lab) && !tests.length) continue
    const p = plans
      ? { checks: source.checks, cap: source.cap, rules: source.rules }
      : newPlan()
    copy.plans[id] = {
      ...p,
      ...(lab && source.lab ? { lab: source.lab } : {}),
      ...(tests.length ? { experiments: tests } : {}),
    }
  }
  const payload = {
    app: 'IdeaProof',
    version: 1,
    created: new Date().toISOString(),
    lang,
    selected: ideas.some((i) => i.id === selected) ? selected : ideas[0].id,
    includes: { matrix, lab, plans },
    session: copy,
  }
  return encodeData(payload)
}

export function readBackup(data: string, lang: Lang): RestorePreview {
  try {
    const payload = decodeData(data)
    if (
      !objectWithKeys(payload, [
        'app',
        'version',
        'created',
        'lang',
        'selected',
        'includes',
        'session',
      ])
    )
      throw new TypeError()
    if (payload.app !== 'IdeaProof')
      throw new BackupError('app', 'Invalid IdeaProof backup payload')
    if (payload.version !== 1)
      throw new BackupError('version', 'Invalid IdeaProof backup payload')
    const { session, selected, includes, created } = payload as RestorePreview
    if (
      typeof created !== 'string' ||
      new Date(created).toISOString() !== created ||
      !languages.includes(payload.lang) ||
      !objectWithKeys(includes, sections) ||
      !sections.every((k) => typeof includes[k] === 'boolean') ||
      !validSession(session) ||
      !session.ideas.some((i) => i.id === selected)
    )
      throw new TypeError()
    if (
      !includes.matrix &&
      (criteria.some((k) => session.weights[k] !== 1) ||
        session.ideas.some(
          (i) =>
            i.quote !== null ||
            criteria.some((k) => i.ratings[k] !== null) ||
            signals.some((k) => i.evidence[k] !== 0),
        ))
    )
      throw new TypeError()
    const ids = new Set<string>()
    for (const p of Object.values(session.plans)) {
      if (!includes.lab && p.lab) throw new TypeError()
      if (
        !includes.plans &&
        (p.cap !== 0n || p.checks.length || Object.keys(p.rules).length)
      )
        throw new TypeError()
      for (const e of p.experiments ?? []) {
        if (ids.has(e.id)) throw new TypeError()
        ids.add(e.id)
      }
    }
    return {
      session: localizeDemo(session, payload.lang, lang),
      selected,
      includes,
      created,
    }
  } catch (error) {
    if (error instanceof BackupError) throw error
    throw new BackupError('damaged', 'Invalid IdeaProof backup payload')
  }
}

export async function makeBackup(
  session: Session,
  lang: Lang,
  selected: string,
  selection: Selection,
  password: string,
) {
  const data = prepareBackup(session, lang, selected, selection)
  return sealBackup(data, password)
}

export async function previewBackup(
  bytes: Uint8Array,
  password: string,
  lang: Lang,
) {
  return readBackup(await openBackup(bytes, password), lang)
}
