import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { EvidenceInput, Modal } from './Forms'
import { Rating, criterionLabels } from './Matrix'
import {
  recordObservation,
  type Experiment,
  type ExperimentResult,
  type Observation,
  type Outcome,
  type Snapshot,
} from './experiments'
import { translate } from './i18n'
import {
  criteria,
  signals,
  type Criterion,
  type Evidence,
  type Idea,
  type Lang,
  type Ratings,
} from './model'
import type { Session } from './session'
import { reviewCopy } from './reviewCopy'
import './experimentReview.css'

type ExperimentReviewProps = {
  lang: Lang
  session: Session
  ideaId: string
  experiment: Experiment
  close: () => void
  save: (idea: Idea, result: ExperimentResult) => void
}

const outcomeOrder: Outcome[] = ['met', 'missed', 'unclear']

function zeroEvidence(): Evidence {
  return { interviews: 0, alternatives: 0, quotes: 0, sales: 0 }
}

function evidenceTotal(evidence: Evidence): number {
  return signals.reduce((sum, signal) => sum + evidence[signal], 0)
}

function hasRating(ratings: Partial<Ratings>, criterion: Criterion): boolean {
  return Object.prototype.hasOwnProperty.call(ratings, criterion)
}

function localizeScore(score: number | null, lang: Lang): string {
  if (score === null) return '—'
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(score)
}

function SnapshotCard({
  label,
  snapshot,
  lang,
  copy,
}: {
  label: string
  snapshot: Snapshot
  lang: Lang
  copy: ReturnType<typeof reviewCopy>
}) {
  const score =
    snapshot.score === null ? null : Math.max(0, Math.min(100, snapshot.score))

  return (
    <section className="review-snapshot" aria-label={label}>
      <h4>{label}</h4>
      <div className="review-snapshot-metrics">
        <div className="review-snapshot-metric">
          <div className="review-metric-label-value">
            <span>{copy.score}</span>
            <strong>
              {localizeScore(score, lang)} <small>/ 100</small>
            </strong>
          </div>
          <span className="review-score-track" aria-hidden="true">
            <span
              className="review-score-fill"
              style={{ width: `${score ?? 0}%` }}
            />
          </span>
        </div>
        <div className="review-snapshot-metric">
          <div className="review-metric-label-value">
            <span>{copy.confidence}</span>
            <strong>{snapshot.coverage}/4</strong>
          </div>
          <span className="review-coverage-track" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <span
                className="review-coverage-segment"
                data-filled={index < snapshot.coverage}
                key={index}
              />
            ))}
          </span>
        </div>
      </div>
      {snapshot.tied && <span className="review-tie">{copy.tie}</span>}
    </section>
  )
}

function SnapshotComparison({
  result,
  lang,
  copy,
}: {
  result: ExperimentResult
  lang: Lang
  copy: ReturnType<typeof reviewCopy>
}) {
  const id = useId()

  return (
    <section className="review-comparison" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>{copy.preview}</h3>
      <p className="review-confidence-help">{copy.confidenceHint}</p>
      <div className="review-snapshot-grid">
        <SnapshotCard
          label={copy.before}
          snapshot={result.before}
          lang={lang}
          copy={copy}
        />
        <SnapshotCard
          label={copy.after}
          snapshot={result.after}
          lang={lang}
          copy={copy}
        />
      </div>
    </section>
  )
}

function Recommendation({
  experiment,
  result,
  lang,
  copy,
}: {
  experiment: Experiment
  result: ExperimentResult
  lang: Lang
  copy: ReturnType<typeof reviewCopy>
}) {
  const t = translate(lang)
  const id = useId()

  return (
    <section className="review-recommendation" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>{copy.recommendationTitle}</h3>
      <p>
        {copy.recommendation(
          experiment.signal,
          result.outcome,
          t(result.decision),
        )}
      </p>
      <div className="review-decision-choice">
        <span>{copy.decision}</span>
        <strong>{t(result.decision)}</strong>
      </div>
    </section>
  )
}

function SnapshotDetails({
  result,
  experiment,
  lang,
}: {
  result: ExperimentResult
  experiment: Experiment
  lang: Lang
}) {
  const copy = reviewCopy(lang)
  const labels = criterionLabels(lang)
  const t = translate(lang)
  const changedRatings = criteria.filter((criterion) =>
    hasRating(result.ratings, criterion),
  )
  const newCounts = signals.filter((signal) => result.evidence[signal] > 0)

  return (
    <div className="review-summary-details">
      {(newCounts.length > 0 || changedRatings.length > 0) && (
        <div className="review-changes">
          {newCounts.length > 0 && (
            <ul
              className="review-summary-counts"
              aria-label={copy.observations}
            >
              {newCounts.map((signal) => (
                <li key={signal}>
                  <span>{t(signal)}</span>
                  <strong>+{result.evidence[signal]}</strong>
                </li>
              ))}
            </ul>
          )}
          {changedRatings.length > 0 && (
            <ul className="review-summary-ratings" aria-label={copy.criteria}>
              {changedRatings.map((criterion) => (
                <li key={criterion}>
                  <span>{labels[criterion]}</span>
                  <strong>{result.ratings[criterion] ?? '?'}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <SnapshotComparison result={result} lang={lang} copy={copy} />
      <Recommendation
        experiment={experiment}
        result={result}
        lang={lang}
        copy={copy}
      />
    </div>
  )
}

export function ReviewSummary({
  lang,
  experiment,
}: {
  lang: Lang
  experiment: Experiment
}) {
  const result = experiment.result
  if (!result) return null
  const copy = reviewCopy(lang)

  return (
    <section
      className="experiment-review-summary"
      data-testid="experiment-review-summary"
      aria-label={copy.summary}
    >
      <div className="review-summary-heading">
        <h3>{copy.summary}</h3>
        <span className="review-outcome-tag" data-outcome={result.outcome}>
          {copy.outcomes[result.outcome]}
        </span>
      </div>
      <div className="review-summary-notes">
        <span>{copy.notes}</span>
        <p>{result.notes}</p>
      </div>
      <SnapshotDetails result={result} experiment={experiment} lang={lang} />
    </section>
  )
}

export function ExperimentReview({
  lang,
  session,
  ideaId,
  experiment,
  close,
  save,
}: ExperimentReviewProps) {
  const copy = reviewCopy(lang)
  const t = translate(lang)
  const labels = criterionLabels(lang)
  const idea = session.ideas.find((item) => item.id === ideaId)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [notes, setNotes] = useState('')
  const [evidence, setEvidence] = useState<Evidence>(zeroEvidence)
  const [ratings, setRatings] = useState<Partial<Ratings>>({})
  const [submitted, setSubmitted] = useState(false)
  const [evidenceError, setEvidenceError] = useState(false)
  const [resultError, setResultError] = useState(false)
  const id = useId()
  const outcomeRef = useRef<HTMLInputElement>(null)
  const notesRef = useRef<HTMLTextAreaElement>(null)
  const resultErrorRef = useRef<HTMLParagraphElement>(null)
  const missingOutcome = submitted && outcome === null
  const missingNotes = submitted && notes.trim() === ''
  const newEvidenceTotal = evidenceTotal(evidence)

  const observation = useMemo<Observation | null>(() => {
    if (outcome === null || notes.trim() === '') return null
    return {
      outcome,
      notes,
      evidence: outcome === 'unclear' ? zeroEvidence() : evidence,
      ratings: outcome === 'unclear' ? {} : ratings,
    }
  }, [outcome, notes, evidence, ratings])

  const calculation = useMemo(() => {
    if (!observation) return { value: null, error: false }
    try {
      return {
        value: recordObservation(session, ideaId, experiment, observation),
        error: false,
      }
    } catch {
      return { value: null, error: true }
    }
  }, [session, ideaId, experiment, observation])

  function chooseOutcome(next: Outcome) {
    setOutcome(next)
    setResultError(false)
    if (next === 'unclear') {
      setEvidence(zeroEvidence())
      setRatings({})
      setEvidenceError(false)
    }
  }

  function updateEvidence(signal: (typeof signals)[number], count: number) {
    const next = { ...evidence, [signal]: count }
    setEvidence(next)
    if (evidenceTotal(next) === 0) setRatings({})
    setEvidenceError(false)
    setResultError(false)
  }

  function toggleCriterion(criterion: Criterion, enabled: boolean) {
    setRatings((current) => {
      const next = { ...current }
      if (enabled) next[criterion] = idea?.ratings[criterion] ?? null
      else delete next[criterion]
      return next
    })
    setResultError(false)
  }

  function updateRating(criterion: Criterion, value: number | null) {
    setRatings((current) => ({ ...current, [criterion]: value }))
    setResultError(false)
  }

  function readNewEvidence(form: HTMLFormElement): Evidence | null {
    const data = new FormData(form)
    const next = zeroEvidence()
    for (const signal of signals) {
      const raw = String(data.get(signal) ?? '0')
      if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
        const field = form.elements.namedItem(signal)
        if (field instanceof HTMLElement) field.focus()
        setEvidenceError(true)
        return null
      }
      next[signal] = Number(raw)
    }
    return next
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setResultError(false)
    if (outcome === null) {
      outcomeRef.current?.focus()
      return
    }
    if (notes.trim() === '') {
      notesRef.current?.focus()
      return
    }

    const newEvidence =
      outcome === 'unclear'
        ? zeroEvidence()
        : readNewEvidence(event.currentTarget)
    if (!newEvidence) return
    const observation: Observation = {
      outcome,
      notes,
      evidence: newEvidence,
      ratings: outcome === 'unclear' ? {} : ratings,
    }
    try {
      const recorded = recordObservation(
        session,
        ideaId,
        experiment,
        observation,
      )
      save(recorded.idea, recorded.result)
      close()
    } catch {
      setResultError(true)
      requestAnimationFrame(() => resultErrorRef.current?.focus())
    }
  }

  const outcomeErrorId = `${id}-outcome-error`
  const notesErrorId = `${id}-notes-error`
  const notesHintId = `${id}-notes-hint`
  const noteErrorIds = [notesHintId, missingNotes ? notesErrorId : '']
    .filter(Boolean)
    .join(' ')

  return (
    <Modal lang={lang} title={copy.title} close={close} wide>
      <div className="experiment-review" data-testid="experiment-review">
        <div className="review-context">
          <div>
            <span>{copy.action}</span>
            <p>{experiment.action}</p>
          </div>
          <div>
            <span>{copy.signal}</span>
            <p>{experiment.signal}</p>
          </div>
        </div>

        <form
          className="experiment-review-form"
          autoComplete="off"
          noValidate
          onSubmit={submit}
        >
          <fieldset
            className="review-outcome-fieldset"
            aria-describedby={missingOutcome ? outcomeErrorId : undefined}
          >
            <legend>{copy.outcome} *</legend>
            <div className="review-outcome-options">
              {outcomeOrder.map((value, index) => (
                <label
                  className="review-outcome-option"
                  data-selected={outcome === value}
                  data-outcome={value}
                  data-testid="experiment-review-outcome-option"
                  key={value}
                >
                  <input
                    ref={index === 0 ? outcomeRef : undefined}
                    type="radio"
                    required
                    name="outcome"
                    value={value}
                    checked={outcome === value}
                    onChange={() => chooseOutcome(value)}
                    aria-invalid={missingOutcome}
                    data-testid="experiment-review-outcome"
                    data-outcome={value}
                  />
                  <span>{copy.outcomes[value]}</span>
                </label>
              ))}
            </div>
            {missingOutcome && (
              <span className="error" id={outcomeErrorId} role="alert">
                {copy.outcomeRequired}
              </span>
            )}
          </fieldset>

          <label className="field review-notes-field" htmlFor={`${id}-notes`}>
            {copy.notes} *
            <textarea
              id={`${id}-notes`}
              ref={notesRef}
              name="notes"
              rows={3}
              value={notes}
              required
              aria-required="true"
              aria-invalid={missingNotes}
              aria-describedby={noteErrorIds}
              data-testid="experiment-review-notes"
              onChange={(event) => {
                setNotes(event.currentTarget.value)
                setResultError(false)
              }}
            />
            <span className="hint" id={notesHintId}>
              {copy.notesHint}
            </span>
            {missingNotes && (
              <span className="error" id={notesErrorId} role="alert">
                {copy.notesRequired}
              </span>
            )}
          </label>

          <section
            className="review-evidence-section"
            aria-labelledby={`${id}-evidence-title`}
          >
            <div className="review-section-heading">
              <h3 id={`${id}-evidence-title`}>{copy.observations}</h3>
            </div>
            {outcome === 'unclear' ? (
              <p className="review-locked-hint">{copy.inconclusiveHint}</p>
            ) : (
              <>
                <p className="review-evidence-hint">{copy.observationsHint}</p>
                <div className="fields review-evidence-fields">
                  {signals.map((signal) => (
                    <div
                      className="review-evidence-field"
                      data-signal={signal}
                      data-testid="experiment-review-evidence-field"
                      key={signal}
                    >
                      <EvidenceInput
                        lang={lang}
                        name={signal}
                        count={evidence[signal]}
                        change={(count) => updateEvidence(signal, count)}
                      />
                    </div>
                  ))}
                </div>
                {evidenceError && (
                  <p className="error" role="alert">
                    {copy.invalidCounts}
                  </p>
                )}
              </>
            )}
          </section>

          {outcome !== 'unclear' && (
            <fieldset className="review-criteria-section">
              <legend>{copy.criteria}</legend>
              <p className="review-criteria-hint">
                {newEvidenceTotal === 0
                  ? copy.noNewObservations
                  : copy.criteriaHint}
              </p>
              {newEvidenceTotal > 0 && (
                <>
                  <div className="review-criterion-options">
                    {criteria.map((criterion) => (
                      <label
                        className="review-criterion-option"
                        key={criterion}
                      >
                        <input
                          type="checkbox"
                          checked={hasRating(ratings, criterion)}
                          data-testid="experiment-review-criterion"
                          data-criterion={criterion}
                          onChange={(event) =>
                            toggleCriterion(
                              criterion,
                              event.currentTarget.checked,
                            )
                          }
                        />
                        <span>{labels[criterion]}</span>
                      </label>
                    ))}
                  </div>
                  {criteria.filter((criterion) => hasRating(ratings, criterion))
                    .length > 0 && (
                    <div className="review-rating-list">
                      {criteria
                        .filter((criterion) => hasRating(ratings, criterion))
                        .map((criterion) => (
                          <div
                            className="review-rating-item"
                            data-criterion={criterion}
                            data-testid="experiment-review-rating"
                            key={criterion}
                          >
                            <Rating
                              lang={lang}
                              criterion={criterion}
                              currentValue={ratings[criterion] ?? null}
                              onChange={(value) =>
                                updateRating(criterion, value)
                              }
                            />
                          </div>
                        ))}
                    </div>
                  )}
                </>
              )}
            </fieldset>
          )}

          {calculation.error && observation && (
            <p className="error" role="alert">
              {copy.invalidResult}
            </p>
          )}
          {resultError && (
            <p
              className="error"
              role="alert"
              tabIndex={-1}
              ref={resultErrorRef}
              data-testid="experiment-review-error"
            >
              {copy.invalidResult}
            </p>
          )}

          {calculation.value && (
            <div
              data-testid="experiment-review-preview"
              className="review-preview"
            >
              <SnapshotComparison
                result={calculation.value.result}
                lang={lang}
                copy={copy}
              />
              <Recommendation
                experiment={experiment}
                result={calculation.value.result}
                lang={lang}
                copy={copy}
              />
            </div>
          )}

          <footer className="review-actions">
            <button className="btn" type="button" onClick={close}>
              {t('cancel')}
            </button>
            <button
              className="btn primary"
              type="submit"
              data-testid="experiment-review-save"
            >
              {t('save')}
            </button>
          </footer>
        </form>
      </div>
    </Modal>
  )
}
