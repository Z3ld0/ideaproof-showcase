import { useId, useMemo, useRef, useState } from 'react'
import {
  Browser,
  Camera,
  Coffee,
  Leaf,
  PencilSimple,
  SlidersHorizontal,
  Storefront,
  X,
} from '@phosphor-icons/react'
import { normalize } from './engine'
import {
  criteria,
  type Criterion,
  type Lang,
  type Row,
  type Weights,
} from './model'
import {
  criterionDirection,
  criterionLabels,
  getMatrixCopy,
} from './matrixCopy'
import './matrix.css'

export { criterionLabels }

type MatrixProps = {
  lang: Lang
  rows: Row[]
  selected: string
  weights: Weights
  onSelect: (id: string) => void
  onEdit: (id: string) => void
  onRate: (id: string, key: Criterion, value: number | null) => void
  onWeights: (weights: Weights) => void
}

const ideaIcons = [Coffee, Browser, Camera, Storefront, Leaf] as const
const ideaTones = ['amber', 'lavender', 'sky', 'amber', 'lavender'] as const

const criterionGroups: ReadonlyArray<{
  key: 'market' | 'economics' | 'execution' | 'fit'
  criteria: readonly Criterion[]
}> = [
  { key: 'market', criteria: ['demand', 'competition'] },
  { key: 'economics', criteria: ['margin', 'scale'] },
  { key: 'execution', criteria: ['speed', 'ease'] },
  { key: 'fit', criteria: ['skills', 'risk'] },
]

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score))
}

export function Metrics({
  row,
  lang,
  table = true,
}: {
  row: Row
  lang: Lang
  table?: boolean
}) {
  const copy = getMatrixCopy(lang)
  const score = row.score === null ? null : clampScore(row.score)
  const coverage = row.coverage
  return (
    <>
      <div className="matrix-score-cell" role={table ? 'cell' : undefined}>
        <span className="matrix-score-number">
          <span className="matrix-mobile">{copy.scoreHeading} </span>
          {copy.scoreValue(score)}{' '}
          <span className="matrix-score-denominator">/ 100</span>
        </span>
        <span
          className="matrix-score-track"
          data-available={score !== null}
          aria-hidden="true"
        >
          <span
            className="matrix-score-fill"
            style={{ width: `${score ?? 0}%` }}
          />
        </span>
      </div>
      <div className="matrix-evidence-cell" role={table ? 'cell' : undefined}>
        <span
          className="matrix-evidence-segments"
          role="img"
          aria-label={copy.evidenceLabel(coverage)}
        >
          {Array.from({ length: 4 }, (_, segmentIndex) => (
            <span
              className="matrix-evidence-segment"
              data-filled={segmentIndex < coverage}
              key={segmentIndex}
            />
          ))}
        </span>
        <span className="matrix-evidence-count">
          <span className="matrix-mobile">{copy.evidenceHeading} </span>
          {copy.evidenceValue(coverage)}
        </span>
      </div>
    </>
  )
}

export function Rating({
  lang,
  criterion,
  currentValue,
  onChange,
}: {
  lang: Lang
  criterion: Criterion
  currentValue: number | null
  onChange: (n: number | null) => void
}) {
  const copy = getMatrixCopy(lang)
  const labels = criterionLabels(lang)
  const helpId = useId()
  return (
    <article className="matrix-criterion-card" key={criterion}>
      <div className="matrix-criterion-heading">
        <span className="matrix-criterion-name">{labels[criterion]}</span>
        <span className="matrix-criterion-direction">
          5 = {criterionDirection(lang, criterion)}
        </span>
      </div>
      <div
        className="matrix-rating-group"
        role="group"
        aria-label={`${labels[criterion]} · ${copy.scoreScale}`}
      >
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            className="matrix-rating-button"
            type="button"
            key={value}
            aria-label={copy.rateCriterion(labels[criterion], value)}
            aria-pressed={currentValue === value}
            data-active={currentValue === value}
            onClick={() => onChange(value)}
          >
            {value}
          </button>
        ))}
        <button
          className="matrix-rating-button"
          type="button"
          aria-label={copy.unknown}
          aria-describedby={helpId}
          aria-pressed={currentValue === null}
          data-active={currentValue === null}
          data-unknown="true"
          onClick={() => onChange(null)}
        >
          ?
        </button>
        <span className="matrix-sr-only" id={helpId}>
          {copy.unknownHelp}
        </span>
      </div>
    </article>
  )
}

export function Matrix({
  lang,
  rows,
  selected,
  weights,
  onSelect,
  onEdit,
  onRate,
  onWeights,
}: MatrixProps) {
  const copy = getMatrixCopy(lang)
  const labels = criterionLabels(lang)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const idPrefix = useId()
  const [draftWeights, setDraftWeights] = useState<Weights>(weights)
  const selectedRow = rows.find((row) => row.idea.id === selected)
  const totalWeight = criteria.reduce(
    (sum, criterion) => sum + draftWeights[criterion],
    0,
  )
  const weightShares = useMemo(
    () => (totalWeight > 0 ? normalize(draftWeights) : null),
    [draftWeights, totalWeight],
  )

  function openWeightDialog() {
    setDraftWeights(weights)
    if (dialogRef.current && !dialogRef.current.open)
      dialogRef.current.showModal()
  }

  function closeWeightDialog() {
    dialogRef.current?.close()
  }

  function applyWeights() {
    if (totalWeight <= 0) return
    onWeights({ ...draftWeights })
    closeWeightDialog()
  }

  function setWeight(criterion: Criterion, value: number) {
    setDraftWeights((current) => ({ ...current, [criterion]: value }))
  }

  return (
    <section className="idea-matrix" aria-label={copy.title}>
      <section
        className="matrix-panel"
        aria-labelledby={`${idPrefix}-comparison-title`}
      >
        <div className="matrix-panel-heading">
          <div className="matrix-heading-copy">
            <h2 id={`${idPrefix}-comparison-title`}>{copy.title}</h2>
          </div>
          <div className="matrix-heading-actions">
            <span
              className="matrix-count"
              aria-label={copy.ideaCount(rows.length)}
            >
              {copy.ideaCount(rows.length)}
            </span>
            <button
              className="matrix-weights-button"
              type="button"
              title={copy.openWeights}
              aria-label={copy.openWeights}
              aria-haspopup="dialog"
              aria-controls={`${idPrefix}-weight-dialog`}
              onClick={openWeightDialog}
            >
              <SlidersHorizontal aria-hidden="true" weight="regular" />
              <span>{copy.weights}</span>
            </button>
          </div>
        </div>

        {rows.length > 0 ? (
          <div role="table" aria-label={copy.title}>
            <div className="matrix-table-head" role="row">
              <span role="columnheader">{copy.ideaHeading}</span>
              <span role="columnheader">{copy.scoreHeading}</span>
              <span role="columnheader">{copy.evidenceHeading}</span>
              <span className="matrix-sr-only" role="columnheader">
                {copy.actionHeading}
              </span>
            </div>
            <div className="matrix-idea-list" role="rowgroup">
              {rows.map((row) => {
                const iconIndex = Number.isInteger(row.idea.icon)
                  ? Math.max(0, Math.min(ideaIcons.length - 1, row.idea.icon))
                  : 0
                const IdeaIcon = ideaIcons[iconIndex]
                const tone = ideaTones[iconIndex]
                const rank = row.rank

                return (
                  <div
                    className="matrix-idea-row"
                    role="row"
                    key={row.idea.id}
                    data-selected={row.idea.id === selected}
                  >
                    <div className="matrix-idea-cell" role="cell">
                      <button
                        className="matrix-idea-picker"
                        type="button"
                        aria-pressed={row.idea.id === selected}
                        onClick={() => onSelect(row.idea.id)}
                      >
                        <span className="matrix-rank" aria-hidden="true">
                          {rank === null ? '·' : String(rank).padStart(2, '0')}
                        </span>
                        <span
                          className="matrix-idea-icon"
                          data-tone={tone}
                          aria-hidden="true"
                        >
                          <IdeaIcon weight="regular" />
                        </span>
                        <span className="matrix-idea-copy">
                          <span className="matrix-idea-title-row">
                            <span className="matrix-idea-name">
                              {row.idea.name}
                            </span>
                            {row.tied && (
                              <span className="matrix-tie-label">
                                {copy.tieLabel}
                              </span>
                            )}
                          </span>
                          <span className="matrix-idea-audience">
                            {row.idea.audience}
                          </span>
                        </span>
                      </button>
                    </div>

                    <Metrics row={row} lang={lang} />

                    <div className="matrix-edit-cell" role="cell">
                      <button
                        className="matrix-edit-button"
                        type="button"
                        aria-label={copy.editIdea(row.idea.name)}
                        title={copy.editIdea(row.idea.name)}
                        onClick={() => onEdit(row.idea.id)}
                      >
                        <PencilSimple aria-hidden="true" weight="regular" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <p className="matrix-empty-state">{copy.noIdeas}</p>
        )}
      </section>

      <section
        className="matrix-panel"
        aria-labelledby={`${idPrefix}-criteria-title`}
      >
        <div className="matrix-panel-heading matrix-criteria-heading">
          <div className="matrix-heading-copy">
            <h2 id={`${idPrefix}-criteria-title`}>{copy.criteriaTitle}</h2>
            {selectedRow && (
              <p className="matrix-current-idea">
                {copy.criteriaFor(selectedRow.idea.name)}
              </p>
            )}
          </div>
        </div>
        <div className="matrix-criteria-body">
          <p className="matrix-criteria-help">
            {selectedRow ? copy.criterionHelp : copy.noSelectedIdea}
          </p>
          {selectedRow && (
            <div className="matrix-criteria-groups">
              {criterionGroups.map((group) => (
                <section className="matrix-criteria-group" key={group.key}>
                  <h3>{copy.groups[group.key]}</h3>
                  <div className="matrix-criteria-list">
                    {group.criteria.map((criterion) => (
                      <Rating
                        key={criterion}
                        lang={lang}
                        criterion={criterion}
                        currentValue={selectedRow.idea.ratings[criterion]}
                        onChange={(value) =>
                          onRate(selectedRow.idea.id, criterion, value)
                        }
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

      <dialog
        className="matrix-weight-dialog"
        id={`${idPrefix}-weight-dialog`}
        ref={dialogRef}
        aria-labelledby={`${idPrefix}-weight-title`}
        aria-describedby={`${idPrefix}-weight-help`}
      >
        <div className="matrix-dialog-heading">
          <div>
            <h2 id={`${idPrefix}-weight-title`}>{copy.weightDialogTitle}</h2>
            <p id={`${idPrefix}-weight-help`}>{copy.weightDialogHelp}</p>
          </div>
          <button
            className="matrix-icon-button"
            type="button"
            aria-label={copy.close}
            title={copy.close}
            onClick={closeWeightDialog}
          >
            <X aria-hidden="true" weight="regular" />
          </button>
        </div>
        <div className="matrix-dialog-content">
          {criteria.map((criterion) => {
            const sliderId = `${idPrefix}-weight-${criterion}`
            const share = weightShares?.[criterion] ?? 0
            const percentage = new Intl.NumberFormat(lang, {
              style: 'percent',
              maximumFractionDigits: 1,
            }).format(share)

            return (
              <div className="matrix-weight-control" key={criterion}>
                <div className="matrix-weight-label-row">
                  <label className="matrix-weight-label" htmlFor={sliderId}>
                    {labels[criterion]}
                  </label>
                  <span className="matrix-weight-share">
                    {copy.weightShare(percentage)}
                  </span>
                </div>
                <input
                  className="matrix-weight-range"
                  id={sliderId}
                  type="range"
                  min="0"
                  max="5"
                  step="0.5"
                  value={draftWeights[criterion]}
                  aria-valuetext={copy.weightShare(percentage)}
                  aria-label={copy.weightScale(labels[criterion])}
                  onChange={(event) =>
                    setWeight(criterion, Number(event.currentTarget.value))
                  }
                />
              </div>
            )
          })}
        </div>
        {totalWeight <= 0 && (
          <p className="matrix-dialog-error" role="alert">
            {copy.zeroWeights}
          </p>
        )}
        <div className="matrix-dialog-actions">
          <button
            className="matrix-button"
            type="button"
            onClick={closeWeightDialog}
          >
            {copy.cancel}
          </button>
          <button
            className="matrix-button matrix-button-primary"
            type="button"
            disabled={totalWeight <= 0}
            onClick={applyWeights}
          >
            {copy.applyWeights}
          </button>
        </div>
      </dialog>
    </section>
  )
}
