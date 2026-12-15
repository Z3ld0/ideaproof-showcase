import { analyze } from './engine'
import { digits } from './currencies'
import {
  criteria,
  signals,
  type Evidence,
  type Idea,
  type Ratings,
  type Resources,
} from './model'
import type { Rule, Session } from './session'

export type Outcome = 'met' | 'missed' | 'unclear'
export type DecisionMap = Record<Outcome, Rule>
export type Experiment = {
  id: string
  action: string
  date: string
  cap: bigint
  currency: string
  signal: string
  decisions: DecisionMap
  result?: ExperimentResult
}
export type Observation = {
  outcome: Outcome
  notes: string
  evidence: Evidence
  ratings: Partial<Ratings>
}
export type Snapshot = { score: number | null; coverage: number; tied: boolean }
export type ExperimentResult = Observation & {
  before: Snapshot
  after: Snapshot
  decision: Rule
}

const outcomes: Outcome[] = ['met', 'missed', 'unclear']
const rules: Rule[] = ['go', 'pivot', 'stop']

function validDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
}

function validDecisionMap(value: DecisionMap): boolean {
  if (!value || typeof value !== 'object') return false
  return outcomes.every((outcome) => rules.includes(value[outcome]))
}

function validCurrency(value: string): boolean {
  if (!/^[A-Z]{3}$/.test(value)) return false
  try {
    return Number.isInteger(digits(value))
  } catch {
    return false
  }
}

/** Return the first issue that prevents an experiment from being saved. */
export function experimentIssue(
  exp: Experiment,
  resources: Resources,
):
  | 'action'
  | 'date'
  | 'cap'
  | 'budget'
  | 'signal'
  | 'currency'
  | 'decisions'
  | null {
  if (typeof exp.action !== 'string' || exp.action.trim() === '')
    return 'action'
  if (typeof exp.date !== 'string' || !validDate(exp.date)) return 'date'
  if (typeof exp.cap !== 'bigint' || exp.cap < 0n) return 'cap'
  if (
    resources.budget === null
      ? exp.cap !== 0n
      : typeof resources.budget !== 'bigint' ||
        resources.budget < 0n ||
        exp.cap > resources.budget
  )
    return 'budget'
  if (typeof exp.signal !== 'string' || exp.signal.trim() === '')
    return 'signal'
  if (!validCurrency(exp.currency) || exp.currency !== resources.currency)
    return 'currency'
  if (!validDecisionMap(exp.decisions)) return 'decisions'
  return null
}

function validateEvidence(evidence: Evidence): void {
  if (!evidence || typeof evidence !== 'object')
    throw new RangeError('Evidence is required')
  for (const signal of signals) {
    const count = evidence[signal]
    if (!Number.isSafeInteger(count) || count < 0)
      throw new RangeError(`Invalid evidence count for ${signal}`)
  }
}

function hasEvidence(evidence: Evidence): boolean {
  return signals.some((signal) => evidence[signal] > 0)
}

function validateRatings(ratings: Partial<Ratings>): void {
  if (!ratings || typeof ratings !== 'object')
    throw new RangeError('Ratings are required')
  for (const [criterion, value] of Object.entries(ratings)) {
    if (!criteria.includes(criterion as (typeof criteria)[number]))
      throw new RangeError(`Invalid criterion: ${criterion}`)
    if (
      value !== null &&
      (!Number.isInteger(value) || value < 1 || value > 5)
    ) {
      throw new RangeError(`Invalid rating for ${criterion}`)
    }
  }
}

function snapshot(
  idea: Idea,
  ideas: Idea[],
  weights: Session['weights'],
  resources: Resources,
): Snapshot {
  const row = analyze(ideas, weights, resources).rows.find(
    (candidate) => candidate.idea.id === idea.id,
  )
  if (!row) throw new RangeError('Idea could not be analyzed')
  return { score: row.score, coverage: row.coverage, tied: row.tied }
}

/** Apply an observation immutably and return before/after comparison metrics. */
export function recordObservation(
  session: Session,
  ideaId: string,
  experiment: Experiment,
  observation: Observation,
): { idea: Idea; result: ExperimentResult } {
  if (
    !observation ||
    typeof observation.notes !== 'string' ||
    observation.notes.trim() === ''
  ) {
    throw new RangeError('Observation notes are required')
  }
  if (!outcomes.includes(observation.outcome))
    throw new RangeError('Invalid observation outcome')
  validateEvidence(observation.evidence)
  validateRatings(observation.ratings)
  if (
    observation.outcome !== 'unclear' &&
    Object.keys(observation.ratings).length > 0 &&
    !hasEvidence(observation.evidence)
  ) {
    throw new RangeError('Ratings require new evidence')
  }
  if (experiment.result !== undefined)
    throw new RangeError('Experiment is already closed')
  if (!validDecisionMap(experiment.decisions))
    throw new RangeError('Invalid experiment decisions')

  const index = session.ideas.findIndex((idea) => idea.id === ideaId)
  if (index < 0) throw new RangeError('Idea not found')
  const before = snapshot(
    session.ideas[index],
    session.ideas,
    session.weights,
    session.resources,
  )
  const inconclusive = observation.outcome === 'unclear'
  const appliedEvidence: Evidence = inconclusive
    ? { interviews: 0, alternatives: 0, quotes: 0, sales: 0 }
    : { ...observation.evidence }
  const appliedRatings: Partial<Ratings> = inconclusive
    ? {}
    : { ...observation.ratings }
  const current = session.ideas[index]
  const nextEvidence = Object.fromEntries(
    signals.map((signal) => [
      signal,
      current.evidence[signal] + appliedEvidence[signal],
    ]),
  ) as Evidence
  validateEvidence(nextEvidence)
  const nextIdea: Idea = {
    ...current,
    evidence: nextEvidence,
    ratings: { ...current.ratings, ...appliedRatings },
  }
  const nextIdeas = session.ideas.map((idea, position) =>
    position === index ? nextIdea : idea,
  )
  const after = snapshot(
    nextIdea,
    nextIdeas,
    session.weights,
    session.resources,
  )
  const result: ExperimentResult = {
    outcome: observation.outcome,
    notes: observation.notes,
    evidence: appliedEvidence,
    ratings: appliedRatings,
    before,
    after,
    decision: experiment.decisions[observation.outcome],
  }
  return { idea: nextIdea, result }
}
