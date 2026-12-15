import { useState, type FormEvent } from 'react'
import { Check } from '@phosphor-icons/react'
import { Modal, moneyInput } from './Forms'
import { translate } from './i18n'
import { experimentCopy } from './experimentCopy'
import {
  experimentIssue,
  type Experiment,
  type DecisionMap,
} from './experiments'
import { rules } from './export'
import { parseMoney, formatMoney } from './engine'
import type { Lang, Resources } from './model'

const issues = {
  action: 'errorAction',
  date: 'errorDate',
  cap: 'errorCap',
  budget: 'errorBudget',
  signal: 'errorSignal',
  currency: 'changed',
  decisions: 'errorDecisions',
  raise: 'errorRaise',
} as const

export function ExperimentEditor({
  lang,
  resources,
  planCap,
  experiment,
  initial,
  remembered,
  close,
  save,
}: {
  lang: Lang
  resources: Resources
  planCap: bigint
  experiment?: Experiment
  initial?: Pick<Experiment, 'action' | 'signal'>
  remembered: boolean
  close: () => void
  save: (experiment: Experiment, remember: boolean) => void
}) {
  const t = translate(lang),
    x = experimentCopy(lang)
  const { currency, budget } = resources
  const changed = experiment && currency !== experiment.currency
  const [limit, setLimit] = useState(
    moneyInput(changed ? null : (experiment?.cap ?? 0n), lang, currency),
  )
  const [issue, setIssue] = useState<keyof typeof issues | null>(null)
  const [raised, setRaised] = useState(false)
  let cap: bigint | null
  try {
    cap = parseMoney(limit, lang, currency)
  } catch {
    cap = null
  }
  const raise = cap !== null && cap > planCap && cap <= (budget ?? 0n)
  const money = (value: bigint) => formatMoney(value, lang, currency)
  const outcomes = ['met', 'missed', 'unclear'] as const
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const field = (key: string) => String(data.get(key) ?? '').trim()
    const draft: Experiment = {
      id: experiment?.id ?? crypto.randomUUID(),
      action: field('action'),
      date: field('date'),
      cap: cap ?? -1n,
      currency,
      signal: field('signal'),
      decisions: Object.fromEntries(
        outcomes.map((k) => [k, field(k)]),
      ) as DecisionMap,
    }
    const err =
      experimentIssue(draft, resources) ?? (raise && !raised ? 'raise' : null)
    if (err) {
      setIssue(err)
      const name =
        err === 'decisions'
          ? outcomes.find((k) => !field(k))
          : err === 'budget'
            ? 'cap'
            : err
      const input = form.elements.namedItem(name ?? '')
      if (input instanceof HTMLElement) {
        input.focus()
        input.scrollIntoView({ block: 'center' })
      }
      return
    }
    save(draft, remembered || data.has('remember'))
  }
  const error = (key: keyof typeof issues) =>
    issue === key ? (
      <span className="error" role="alert">
        {x(issues[key])}
      </span>
    ) : null
  return (
    <Modal
      lang={lang}
      title={x(experiment ? 'edit' : 'create')}
      close={close}
      wide
    >
      <form
        className="experimentForm"
        noValidate
        autoComplete="off"
        onSubmit={submit}
        onInput={() => setIssue(null)}
      >
        <div className="sheetBody stack">
          <label className="field">
            {x('action')}
            <textarea
              rows={2}
              name="action"
              required
              defaultValue={experiment?.action ?? initial?.action}
              placeholder={x('example')}
              aria-invalid={issue === 'action'}
            />
            {error('action')}
          </label>
          <div className="fields expAmounts">
            <label className="field">
              {x('day')}
              <input
                name="date"
                type="date"
                required
                defaultValue={experiment?.date}
                aria-invalid={issue === 'date'}
              />
              {error('date')}
            </label>
            <label className="field">
              {x('limit')} · {currency}
              <input
                name="cap"
                inputMode="decimal"
                required
                value={limit}
                onChange={(e) => {
                  setLimit(e.target.value)
                  setRaised(false)
                }}
                aria-invalid={issue === 'cap' || issue === 'budget'}
              />
              {error('cap')}
              {error('budget')}
            </label>
          </div>
          <div className="expCaps">
            <p className="hint">
              {x('planCap')} · {money(planCap)} &nbsp; / &nbsp; {t('budget')} ·{' '}
              {budget === null ? t('unknown') : money(budget)}
            </p>
            {changed && <p className="error">{x('changed')}</p>}
            {raise && (
              <label className="expCheck">
                <input
                  name="raise"
                  type="checkbox"
                  checked={raised}
                  onChange={(e) => setRaised(e.target.checked)}
                />
                {x('raise')} {money(cap!)}
              </label>
            )}
            {error('raise')}
          </div>
          <label className="field">
            {x('signal')}
            <textarea
              rows={2}
              name="signal"
              required
              defaultValue={experiment?.signal ?? initial?.signal}
              placeholder={x('signalHint')}
              aria-invalid={issue === 'signal'}
            />
            {error('signal')}
          </label>
          <fieldset>
            <legend>{x('rules')}</legend>
            <div className="fields three">
              {outcomes.map((k) => (
                <label className="field" key={k}>
                  {x(k)}
                  <select
                    name={k}
                    required
                    defaultValue={experiment?.decisions[k] ?? ''}
                  >
                    <option value="" disabled>
                      {x('choose')}
                    </option>
                    {rules.map((rule) => (
                      <option key={rule} value={rule}>
                        {t(rule)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {error('decisions')}
          </fieldset>
          {remembered ? (
            <p className="hint">{x('saved')}</p>
          ) : (
            <label className="expCheck">
              <input type="checkbox" name="remember" />
              <span>
                {x('remember')}
                <small>{x('rememberHint')}</small>
              </span>
            </label>
          )}
        </div>
        <footer>
          <button className="btn" type="button" onClick={close}>
            {t('cancel')}
          </button>
          <button className="btn primary">
            <Check weight="bold" />
            {t('save')}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
