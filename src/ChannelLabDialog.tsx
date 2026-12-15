import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  Browsers,
  Package,
  Storefront,
  CheckCircle,
  PencilSimple,
  ArrowUp,
} from '@phosphor-icons/react'
import { formatMoney, parseMoney } from './engine'
import { Modal, moneyInput } from './Forms'
import { translate } from './i18n'
import {
  calculateChannel,
  channels,
  createLab,
  parseLabDecimal,
  validLab,
  type Assumptions,
  type Channel,
  type ChannelLab,
} from './channels'
import { channelCopy, channelNames, type ChannelField } from './channelCopy'
import type { Idea, Lang, Money } from './model'
import './channels.css'

type ChannelLabDialogProps = {
  lang: Lang
  idea: Idea
  currency: string
  lab?: ChannelLab
  pending: boolean
  close: () => void
  save: (lab: ChannelLab) => void
  experiment: (lab: ChannelLab, channel: Channel) => void
  initialChannel?: Channel
}

type RawAssumptions = Record<ChannelField, string>
type RawLab = Record<Channel, RawAssumptions>
type FieldErrors = Partial<Record<ChannelField, string>>
type DraftState = {
  lab: ChannelLab
  raw: RawLab
  errors: Record<Channel, FieldErrors>
}
type ParsedInput = {
  value: Money | number | string | null
  error: string | null
}

const fieldOrder: ChannelField[] = [
  'price',
  'volume',
  'variable',
  'flatFee',
  'feePercent',
  'shipping',
  'hours',
  'fixed',
]

const icons = {
  direct: Storefront,
  marketplace: Browsers,
  wholesale: Package,
} satisfies Record<Channel, typeof Storefront>

function cloneLab(value: ChannelLab): ChannelLab {
  return {
    direct: { ...value.direct },
    marketplace: { ...value.marketplace },
    wholesale: { ...value.wholesale },
  }
}

function localizedDecimal(value: string | null, lang: Lang): string {
  if (value === null) return ''
  return lang === 'fr-CA' ? value.replace('.', ',') : value
}

function assumptionsToRaw(
  assumptions: Assumptions,
  lang: Lang,
  currency: string,
): RawAssumptions {
  return {
    price: moneyInput(assumptions.price, lang, currency),
    volume: assumptions.volume === null ? '' : String(assumptions.volume),
    variable: moneyInput(assumptions.variable, lang, currency),
    flatFee: moneyInput(assumptions.flatFee, lang, currency),
    feePercent: localizedDecimal(assumptions.feePercent, lang),
    shipping: moneyInput(assumptions.shipping, lang, currency),
    hours: localizedDecimal(assumptions.hours, lang),
    fixed: moneyInput(assumptions.fixed, lang, currency),
  }
}

function initialState(
  source: ChannelLab,
  lang: Lang,
  currency: string,
): DraftState {
  const lab = cloneLab(source)
  return {
    lab,
    raw: {
      direct: assumptionsToRaw(lab.direct, lang, currency),
      marketplace: assumptionsToRaw(lab.marketplace, lang, currency),
      wholesale: assumptionsToRaw(lab.wholesale, lang, currency),
    },
    errors: { direct: {}, marketplace: {}, wholesale: {} },
  }
}

function parseField(
  field: ChannelField,
  raw: string,
  lang: Lang,
  currency: string,
  copy: ReturnType<typeof channelCopy>,
): ParsedInput {
  const value = raw.trim()
  if (value === '') return { value: null, error: null }

  if (
    field === 'price' ||
    field === 'variable' ||
    field === 'flatFee' ||
    field === 'shipping' ||
    field === 'fixed'
  ) {
    try {
      const amount = parseMoney(value, lang, currency)
      if (amount !== null && amount < 0n)
        return { value: null, error: copy.invalidMoney }
      return { value: amount, error: null }
    } catch {
      return { value: null, error: copy.invalidMoney }
    }
  }

  if (field === 'volume') {
    if (!/^\d+$/.test(value)) return { value: null, error: copy.invalidVolume }
    const count = Number(value)
    if (!Number.isSafeInteger(count) || count < 0)
      return { value: null, error: copy.invalidVolume }
    return { value: count, error: null }
  }

  try {
    const decimal = parseLabDecimal(value, lang)
    if (decimal === null) return { value: null, error: null }
    // The parser returns a canonical non-negative decimal.
    const [whole, fraction] = decimal.split('.')
    if (
      field === 'feePercent' &&
      (BigInt(whole) > 100n || (whole === '100' && fraction))
    )
      return { value: null, error: copy.invalidPercent }
    if (field === 'hours' && decimal === '0')
      return { value: null, error: copy.invalidHours }
    return { value: decimal, error: null }
  } catch {
    return {
      value: null,
      error: field === 'feePercent' ? copy.invalidPercent : copy.invalidHours,
    }
  }
}

function missingFields(assumptions: Assumptions): ChannelField[] {
  return fieldOrder.filter((field) => assumptions[field] === null)
}

function hasFieldErrors(errors: Record<Channel, FieldErrors>): boolean {
  return channels.some((channel) => Object.keys(errors[channel]).length > 0)
}

function count(value: number | bigint, lang: Lang): string {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(value)
}

function money(
  value: Money,
  lang: Lang,
  currency: string,
  missing: string,
): string {
  return value === null ? missing : formatMoney(value, lang, currency)
}

function Metric({
  label,
  value,
  strong = false,
  testId,
  missing = false,
}: {
  label: string
  value: string
  strong?: boolean
  testId?: string
  missing?: boolean
}) {
  return (
    <div
      className={'channel-metric' + (strong ? ' channel-metric-emphasis' : '')}
      data-testid={testId}
      data-missing={missing}
    >
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export function ChannelLabDialog({
  lang,
  idea,
  currency,
  lab,
  pending,
  close,
  save,
  experiment,
  initialChannel,
}: ChannelLabDialogProps) {
  const copy = channelCopy(lang)
  const names = channelNames(lang)
  const t = translate(lang)
  const [selected, setSelected] = useState<Channel>(initialChannel ?? 'direct')
  const [state, setState] = useState<DraftState>(() =>
    initialState(lab ?? createLab(idea), lang, currency),
  )
  const [saveError, setSaveError] = useState(false)
  const id = useId()
  const comparisonRef = useRef<HTMLElement>(null)
  const editorRef = useRef<HTMLHeadingElement>(null)
  function pick(channel: Channel) {
    setSelected(channel)
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => {
        editorRef.current?.focus({ preventScroll: true })
        editorRef.current?.scrollIntoView({ block: 'start' })
      })
    }
  }
  const inputRefs = useRef<Partial<Record<string, HTMLInputElement>>>({})
  const assumptions = state.lab[selected]
  const errors = state.errors[selected]
  const missing = missingFields(assumptions)
  const incomplete = missing.length > 0
  const anyInvalid = hasFieldErrors(state.errors) || !validLab(state.lab)
  const canPrepare =
    !pending && !incomplete && Object.keys(errors).length === 0 && !anyInvalid
  const invalidChannels = channels.filter(
    (channel) => Object.keys(state.errors[channel]).length > 0,
  )
  const comparisons = useMemo(
    () => ({
      direct: calculateChannel(state.lab.direct),
      marketplace: calculateChannel(state.lab.marketplace),
      wholesale: calculateChannel(state.lab.wholesale),
    }),
    [state.lab],
  )

  function updateField(channel: Channel, field: ChannelField, raw: string) {
    const parsed = parseField(field, raw, lang, currency, copy)
    setState((current) => {
      const nextErrors = { ...current.errors[channel] }
      if (parsed.error) nextErrors[field] = parsed.error
      else delete nextErrors[field]
      const channelAssumptions = {
        ...current.lab[channel],
        [field]: parsed.value,
      } as Assumptions
      return {
        lab: {
          ...current.lab,
          [channel]: channelAssumptions,
        },
        raw: {
          ...current.raw,
          [channel]: {
            ...current.raw[channel],
            [field]: raw,
          },
        },
        errors: {
          ...current.errors,
          [channel]: nextErrors,
        },
      }
    })
    setSaveError(false)
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (anyInvalid) {
      setSaveError(true)
      const invalidChannel = invalidChannels[0]
      const invalidField = invalidChannel
        ? Object.keys(state.errors[invalidChannel])[0]
        : undefined
      if (invalidChannel && invalidField)
        inputRefs.current[`${invalidChannel}.${invalidField}`]?.focus()
      return
    }
    save(cloneLab(state.lab))
    close()
  }

  function prepareExperiment() {
    if (!canPrepare) return
    experiment(cloneLab(state.lab), selected)
  }

  function renderEditorField(field: ChannelField) {
    const fieldId = `${id}-${selected}-${field}`
    const errorId = `${fieldId}-error`
    const error = errors[field]
    const isMoney =
      field === 'price' ||
      field === 'variable' ||
      field === 'flatFee' ||
      field === 'shipping' ||
      field === 'fixed'
    const inputMode = field === 'volume' ? 'numeric' : 'decimal'
    const suffix = field === 'feePercent' ? '%' : ''

    return (
      <label className="channel-field" htmlFor={fieldId} key={field}>
        <span className="channel-field-label">
          {copy.fields[field]}
          {isMoney ? ` · ${currency}` : ''}
        </span>
        <span className="channel-input-wrap">
          <input
            ref={(node) => {
              inputRefs.current[`${selected}.${field}`] = node ?? undefined
            }}
            id={fieldId}
            name={`${selected}-${field}`}
            type="text"
            inputMode={inputMode}
            autoComplete="off"
            spellCheck={false}
            value={state.raw[selected][field]}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : undefined}
            data-testid="channel-lab-input"
            data-channel={selected}
            data-field={field}
            onChange={(event) =>
              updateField(selected, field, event.currentTarget.value)
            }
          />
          {suffix && (
            <span className="channel-input-suffix" aria-hidden="true">
              {suffix}
            </span>
          )}
        </span>
        {error && (
          <span className="error" id={errorId}>
            {error}
          </span>
        )}
      </label>
    )
  }

  return (
    <Modal lang={lang} title={copy.title} close={close} wide>
      <div className="channel-lab-dialog" data-testid="channel-lab-dialog">
        <section
          ref={comparisonRef}
          className="channel-comparison-section"
          aria-labelledby={`${id}-results-title`}
        >
          <div className="channel-context">
            <div className="channel-idea-context">
              <span>{copy.idea}</span>
              <strong>{idea.name}</strong>
            </div>
            <div
              className="channel-recorded-sales"
              data-testid="channel-lab-recorded-sales"
            >
              <span>{copy.recordedSales}</span>
              <strong>{count(idea.evidence.sales, lang)}</strong>
            </div>
          </div>
          <div className="channel-section-title">
            <h3 id={`${id}-results-title`}>{copy.results}</h3>
            <p>{copy.recordedSalesHint}</p>
          </div>
          <div className="channel-comparison-grid">
            {channels.map((channel) => {
              const Icon = icons[channel]
              const result = comparisons[channel]
              const current = state.lab[channel]
              const breakEven =
                result.contribution !== null && result.contribution <= 0n
                  ? copy.notReachable
                  : result.breakEven === null
                    ? copy.missing
                    : count(result.breakEven, lang)
              return (
                <article
                  className="channel-comparison-card"
                  data-selected={channel === selected}
                  data-channel={channel}
                  data-testid="channel-lab-card"
                  key={channel}
                >
                  <button
                    className="channel-card-select"
                    type="button"
                    aria-pressed={channel === selected}
                    data-testid="channel-lab-select"
                    data-channel={channel}
                    onClick={() => pick(channel)}
                  >
                    <span className="channel-card-mark" aria-hidden="true">
                      <Icon weight="regular" />
                    </span>
                    <span className="channel-card-name">
                      <strong>{names[channel]}</strong>
                      <small>
                        {money(current.price, lang, currency, copy.missing)}
                      </small>
                    </span>
                    {channel === selected ? (
                      <CheckCircle
                        className="channel-choice"
                        weight="fill"
                        aria-hidden="true"
                      />
                    ) : (
                      <PencilSimple
                        className="channel-choice"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                  <div
                    className="channel-card-volume"
                    data-testid="channel-lab-volume"
                    data-channel={channel}
                  >
                    <span>{copy.fields.volume}</span>
                    <strong>
                      {current.volume === null
                        ? copy.missing
                        : count(current.volume, lang)}
                    </strong>
                  </div>
                  <div className="channel-card-results">
                    <Metric
                      label={copy.contribution}
                      value={money(
                        result?.contribution ?? null,
                        lang,
                        currency,
                        copy.missing,
                      )}
                      strong
                      missing={result?.contribution === null || result === null}
                    />
                    <Metric
                      label={copy.breakEven}
                      testId={`channel-lab-break-even-${channel}`}
                      value={breakEven}
                      missing={breakEven === copy.missing}
                    />
                    <Metric
                      label={copy.total}
                      value={money(
                        result?.total ?? null,
                        lang,
                        currency,
                        copy.missing,
                      )}
                      missing={result?.total === null || result === null}
                    />
                    <Metric
                      label={copy.perHour}
                      value={money(
                        result?.perHour ?? null,
                        lang,
                        currency,
                        copy.missing,
                      )}
                      missing={result?.perHour === null || result === null}
                      testId={`channel-lab-per-hour-${channel}`}
                    />
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <form className="channel-editor" noValidate onSubmit={handleSave}>
          <div className="channel-section-title channel-editor-heading">
            <div>
              <span className="channel-micro-label">{copy.editor}</span>
              <h3 ref={editorRef} tabIndex={-1}>
                {names[selected]}
              </h3>
            </div>
            <p>{copy.estimateHint}</p>
          </div>
          <div
            className="channel-editor-fields"
            data-testid="channel-lab-editor"
          >
            {fieldOrder.map(renderEditorField)}
          </div>

          <div className="channel-live" aria-live="polite">
            <span>
              {copy.commission} ·{' '}
              {money(
                comparisons[selected].commission,
                lang,
                currency,
                copy.missing,
              )}
            </span>
            <span>
              {copy.perHour} ·{' '}
              <strong>
                {money(
                  comparisons[selected].perHour,
                  lang,
                  currency,
                  copy.missing,
                )}
              </strong>
            </span>
            <button
              type="button"
              className="channel-back"
              onClick={() => {
                comparisonRef.current
                  ?.querySelector<HTMLButtonElement>(
                    'button[aria-pressed="true"]',
                  )
                  ?.focus({ preventScroll: true })
                comparisonRef.current?.scrollIntoView({ block: 'start' })
              }}
            >
              <ArrowUp aria-hidden="true" />
              {copy.showResults}
            </button>
          </div>
          <div className="channel-experiment-status" aria-live="polite">
            {pending && (
              <p className="channel-status-warning">{copy.pending}</p>
            )}
            {incomplete && (
              <p className="channel-status-hint">
                {copy.missingHypothesis(
                  missing.map((field) => copy.fields[field]),
                )}
              </p>
            )}
            {!pending && !incomplete && (
              <p className="channel-status-hint">{copy.experimentHint}</p>
            )}
          </div>

          {invalidChannels.length > 0 && (
            <p
              className="channel-status-error"
              role="alert"
              data-testid="channel-lab-invalid-channels"
            >
              {copy.invalidChannels(
                invalidChannels.map((channel) => names[channel]),
              )}
            </p>
          )}
          {saveError && (
            <p
              className="error"
              role="alert"
              data-testid="channel-lab-save-error"
            >
              {copy.invalidDraft}
            </p>
          )}

          <footer className="channel-lab-actions">
            <button className="btn" type="button" onClick={close}>
              {t('cancel')}
            </button>
            <button
              className="btn channel-experiment-button"
              type="button"
              disabled={!canPrepare}
              data-testid="channel-lab-prepare-experiment"
              onClick={prepareExperiment}
            >
              {copy.prepareExperiment}
            </button>
            <button
              className="btn primary"
              type="submit"
              disabled={anyInvalid}
              data-testid="channel-lab-save"
            >
              {copy.saveLab}
            </button>
          </footer>
        </form>
      </div>
    </Modal>
  )
}
