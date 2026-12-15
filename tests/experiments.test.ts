import { describe, expect, it } from 'vitest'
import { analyze } from '../src/engine.js'
import { experimentIssue, recordObservation } from '../src/experiments.js'
import { blank, empty } from '../src/session.js'
import { criteria } from '../src/model.js'
import type {
  Evidence,
  Idea,
  Ratings,
  Resources,
  Weights,
} from '../src/model.js'
import type {
  DecisionMap,
  Experiment,
  ExperimentResult,
  Observation,
} from '../src/experiments.js'
import type { Session } from '../src/session.js'

const decisions: DecisionMap = { met: 'go', missed: 'pivot', unclear: 'stop' }
const defaultRatings = Object.fromEntries(
  criteria.map((criterion) => [criterion, 3]),
) as Ratings
const defaultEvidence: Evidence = {
  interviews: 1,
  alternatives: 1,
  quotes: 0,
  sales: 0,
}
const resources: Resources = { currency: 'CAD', hours: 10, budget: 1000n }

type IdeaOverrides = Omit<Partial<Idea>, 'ratings' | 'evidence'> & {
  ratings?: Partial<Ratings>
  evidence?: Partial<Evidence>
}

function makeIdea(id = 'idea', overrides: IdeaOverrides = {}): Idea {
  const {
    ratings: ratingOverrides,
    evidence: evidenceOverrides,
    ...fields
  } = overrides
  const base = blank('CAD', 0)
  return {
    ...base,
    id,
    name: id,
    hours: 2,
    price: 50000n,
    variable: 20000n,
    fixed: 0n,
    ratings: { ...defaultRatings, ...ratingOverrides },
    evidence: { ...defaultEvidence, ...evidenceOverrides },
    ...fields,
  }
}

function makeSession(ideas: Idea[] = [makeIdea()]): Session {
  const session = empty('CAD')
  session.resources = { ...resources }
  session.ideas = ideas
  session.weights = Object.fromEntries(
    criteria.map((criterion) => [criterion, criterion === 'demand' ? 1 : 0]),
  ) as Weights
  return session
}

function makeExperiment(overrides: Partial<Experiment> = {}): Experiment {
  return {
    id: 'experiment-1',
    action: 'Offer a paid photo test',
    date: '2024-02-29',
    cap: 0n,
    currency: 'CAD',
    signal: 'One paid order',
    decisions,
    ...overrides,
  }
}

function makeObservation(overrides: Partial<Observation> = {}): Observation {
  return {
    outcome: 'met',
    notes: 'A restaurant paid for a test.',
    evidence: { interviews: 0, alternatives: 0, quotes: 0, sales: 0 },
    ratings: {},
    ...overrides,
  }
}

describe('experimentIssue', () => {
  it('accepts a past valid date and zero cap when the budget is unknown', () => {
    expect(
      experimentIssue(makeExperiment(), {
        currency: 'CAD',
        hours: 10,
        budget: null,
      }),
    ).toBeNull()
  })

  it('checks action, calendar date, non-negative cap, budget, signal, currency, and decisions', () => {
    expect(experimentIssue(makeExperiment({ action: '  ' }), resources)).toBe(
      'action',
    )
    expect(
      experimentIssue(makeExperiment({ date: '2025-02-29' }), resources),
    ).toBe('date')
    expect(experimentIssue(makeExperiment({ cap: -1n }), resources)).toBe('cap')
    expect(experimentIssue(makeExperiment({ cap: 1001n }), resources)).toBe(
      'budget',
    )
    expect(
      experimentIssue(makeExperiment({ cap: 1n }), {
        ...resources,
        budget: null,
      }),
    ).toBe('budget')
    expect(experimentIssue(makeExperiment({ signal: ' ' }), resources)).toBe(
      'signal',
    )
    expect(
      experimentIssue(makeExperiment({ currency: 'USD' }), resources),
    ).toBe('currency')
    expect(
      experimentIssue(makeExperiment({ currency: 'ZZZ' }), {
        ...resources,
        currency: 'ZZZ',
      }),
    ).toBe('currency')
    expect(
      experimentIssue(
        makeExperiment({
          decisions: { met: 'go', missed: 'pivot' } as DecisionMap,
        }),
        resources,
      ),
    ).toBe('decisions')
  })
})

describe('recordObservation', () => {
  it('adds only the reported counts and explicit ratings, with before and after snapshots', () => {
    const session = makeSession()
    const original = session.ideas[0]
    const { idea, result } = recordObservation(
      session,
      'idea',
      makeExperiment(),
      makeObservation({
        evidence: { interviews: 2, alternatives: 0, quotes: 0, sales: 1 },
        ratings: { demand: 5 },
      }),
    )

    expect(result.before).toEqual({ score: 60, coverage: 2, tied: false })
    expect(result.after).toEqual({ score: 100, coverage: 3, tied: false })
    expect(result.decision).toBe('go')
    expect(idea.evidence).toEqual({
      interviews: 3,
      alternatives: 1,
      quotes: 0,
      sales: 1,
    })
    expect(idea.ratings.demand).toBe(5)
    expect(idea.ratings.speed).toBe(3)
    expect(original.evidence).toEqual(defaultEvidence)
    expect(original.ratings.demand).toBe(3)
    expect(session.ideas[0]).toBe(original)
  })

  it('starts at zero evidence and accepts an interview without adding sales or inventing a score', () => {
    const initial = blank('CAD', 0)
    const { idea, result } = recordObservation(
      makeSession([{ ...initial, id: 'idea' }]),
      'idea',
      makeExperiment(),
      makeObservation({
        evidence: { interviews: 2, alternatives: 0, quotes: 0, sales: 0 },
      }),
    )
    expect(result.before).toEqual({ score: null, coverage: 0, tied: false })
    expect(result.after).toEqual({ score: null, coverage: 1, tied: false })
    expect(idea.evidence.interviews).toBe(2)
    expect(idea.evidence.sales).toBe(0)
  })

  it('captures a tie before an observation and removes it when the score changes', () => {
    const session = makeSession([makeIdea('one'), makeIdea('two')])
    const before = analyze(session.ideas, session.weights, session.resources)
    expect(before.rows[0].tied).toBe(true)
    const { idea, result } = recordObservation(
      session,
      'one',
      makeExperiment(),
      makeObservation({
        evidence: { interviews: 0, alternatives: 0, quotes: 0, sales: 1 },
        ratings: { demand: 5 },
      }),
    )
    expect(result.before.tied).toBe(true)
    expect(result.after.tied).toBe(false)
    expect(idea.id).toBe('one')
  })

  it('keeps inconclusive notes but discards counts and ratings without raising metrics', () => {
    const session = makeSession()
    const original = session.ideas[0]
    const { idea, result } = recordObservation(
      session,
      'idea',
      makeExperiment(),
      makeObservation({
        outcome: 'unclear',
        notes: 'The owner wants to revisit this next month.',
        evidence: { interviews: 3, alternatives: 1, quotes: 2, sales: 1 },
        ratings: { demand: 5 },
      }),
    )
    expect(result.notes).toBe('The owner wants to revisit this next month.')
    expect(result.evidence).toEqual({
      interviews: 0,
      alternatives: 0,
      quotes: 0,
      sales: 0,
    })
    expect(result.ratings).toEqual({})
    expect(result.decision).toBe('stop')
    expect(result.before).toEqual(result.after)
    expect(idea.evidence).toEqual(original.evidence)
    expect(idea.ratings).toEqual(original.ratings)
  })

  it('uses the decision mapped to a missed outcome', () => {
    const { result } = recordObservation(
      makeSession(),
      'idea',
      makeExperiment(),
      makeObservation({
        outcome: 'missed',
        notes: 'No one reserved a session.',
      }),
    )
    expect(result.decision).toBe('pivot')
  })

  it('rejects blank notes, invalid counts or ratings, and ratings without new evidence', () => {
    const session = makeSession()
    const exp = makeExperiment()
    expect(() =>
      recordObservation(session, 'idea', exp, makeObservation({ notes: '  ' })),
    ).toThrow(RangeError)
    expect(() =>
      recordObservation(
        session,
        'idea',
        exp,
        makeObservation({
          evidence: { interviews: -1, alternatives: 0, quotes: 0, sales: 0 },
        }),
      ),
    ).toThrow(RangeError)
    expect(() =>
      recordObservation(
        session,
        'idea',
        exp,
        makeObservation({
          evidence: { interviews: 0.5, alternatives: 0, quotes: 0, sales: 0 },
        }),
      ),
    ).toThrow(RangeError)
    expect(() =>
      recordObservation(
        session,
        'idea',
        exp,
        makeObservation({ ratings: { demand: 6 } }),
      ),
    ).toThrow(RangeError)
    expect(() =>
      recordObservation(
        session,
        'idea',
        exp,
        makeObservation({ ratings: { demand: 5 } }),
      ),
    ).toThrow(RangeError)
  })

  it('rejects unknown ideas and experiments that already have a result', () => {
    const session = makeSession()
    const observation = makeObservation()
    expect(() =>
      recordObservation(session, 'missing', makeExperiment(), observation),
    ).toThrow(RangeError)
    const closed = makeExperiment({ result: {} as ExperimentResult })
    expect(() =>
      recordObservation(session, 'idea', closed, observation),
    ).toThrow(RangeError)
  })

  it('does not recheck a historical cap against a changed budget', () => {
    const session = makeSession()
    session.resources.budget = 0n
    const historical = makeExperiment({ cap: 100n })
    expect(experimentIssue(historical, session.resources)).toBe('budget')
    expect(() =>
      recordObservation(session, 'idea', historical, makeObservation()),
    ).not.toThrow()
  })
})
