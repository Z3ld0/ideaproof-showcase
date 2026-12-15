import { useState } from 'react'
import {
  ArrowRight,
  CalendarBlank,
  Check,
  Flask,
  Info,
  PencilSimple,
  Wallet,
} from '@phosphor-icons/react'
import { Artwork } from './Artwork'
import { economics, formatMoney, parseMoney } from './engine'
import { ruleText, rules } from './export'
import { moneyInput } from './Forms'
import { translate } from './i18n'
import type { Idea, Lang, Resources, Result } from './model'
import { decision, experiment } from './plan'
import type { Progress } from './session'

interface ViewProps {
  idea: Idea
  lang: Lang
  result: Result
  progress: Progress
  resources: Resources
}
export function Recommendation({
  idea,
  lang,
  result,
  progress,
  resources,
  open,
}: ViewProps & { open: () => void }) {
  const t = translate(lang)
  const next = experiment(
    lang,
    result.reason,
    idea,
    progress,
    resources.currency,
    result.rows,
  )
  return (
    <>
      <section className="panel feature">
        <h2>
          <Flask weight="duotone" />
          {t('next')}
        </h2>
        <Artwork />
        <div className="featureBody">
          <div className="overline">{idea.name}</div>
          <h3>{next.title}</h3>
          <p>{next.body}</p>
          <div className="meta">
            <span>
              <CalendarBlank />
              {t('week')} {next.week + 1}
            </span>
            <span title={t('cap')}>
              <Wallet />
              {formatMoney(progress.cap, lang, resources.currency)}
            </span>
          </div>
          <button className="btn primary full" onClick={open}>
            {t('seePlan')}
            <ArrowRight weight="bold" />
          </button>
        </div>
      </section>
      <button className="quick" onClick={open}>
        <Flask weight="duotone" />
        <span>
          <small>{t('next')}</small>
          <b>{next.title}</b>
        </span>
        <ArrowRight />
      </button>
    </>
  )
}

export function Decision({ lang, result }: { lang: Lang; result: Result }) {
  const winner = result.rows.find((r) => r.idea.id === result.winner)
  return (
    <div className="decision" role="status">
      <Info />
      <div>
        {winner && (
          <b>
            {translate(lang)('priority')} · {winner.idea.name}{' '}
          </b>
        )}
        {decision(lang, result.reason)}
      </div>
    </div>
  )
}

export function Costs({
  lang,
  idea,
  currency,
  edit,
}: {
  lang: Lang
  idea: Idea
  currency: string
  edit: () => void
}) {
  const t = translate(lang)
  const { contribution, margin, breakEven } = economics(idea)
  return (
    <section className="panel costs">
      <div className="row">
        <h2>{t('finances')}</h2>
        <button className="icon" aria-label={t('edit')} onClick={edit}>
          <PencilSimple />
        </button>
      </div>
      {contribution === null ? (
        <p>{t('incomplete')}</p>
      ) : (
        <>
          <dl>
            <div>
              <dt>{t('contribution')}</dt>
              <dd>{formatMoney(contribution, lang, currency)}</dd>
            </div>
            {margin !== null && (
              <div>
                <dt>{t('margin')}</dt>
                <dd>
                  {new Intl.NumberFormat(lang, {
                    style: 'percent',
                    maximumFractionDigits: 2,
                  }).format(margin / 100)}
                </dd>
              </div>
            )}
            {breakEven !== null && (
              <div>
                <dt>{t('breakEven')}</dt>
                <dd>
                  {breakEven.toLocaleString(lang)}{' '}
                  {t(breakEven === 1n ? 'sale' : 'sales').toLocaleLowerCase(
                    lang,
                  )}
                </dd>
              </div>
            )}
          </dl>
          <p className="hint">{t(breakEven === null ? 'noBreak' : 'first')}</p>
        </>
      )}
      {idea.quote !== null && (
        <details>
          <summary>
            {t('quote')} · {formatMoney(idea.quote, lang, idea.quoteCurrency)}
          </summary>
          <p className="hint">{t('quoteNote')}</p>
        </details>
      )}
    </section>
  )
}

export function Week({
  lang,
  w,
  n,
  progress,
  update,
}: {
  lang: Lang
  w: ReturnType<typeof experiment>['weeks'][number]
  n: number
  progress: Progress
  update: (p: Progress) => void
}) {
  const t = translate(lang)
  return (
    <section className="week" key={n}>
      <div className="overline">
        {t('week')} {n + 1} · {t('days')} {w.range}
      </div>
      <h2>{w.title}</h2>
      {w.tasks.map((task, j) => {
        const index = n * 2 + j
        return (
          <label key={j} className="task">
            <input
              type="checkbox"
              checked={progress.checks[index] ?? false}
              onChange={(e) => {
                const checks = progress.checks.slice()
                checks[index] = e.target.checked
                update({ ...progress, checks })
              }}
            />
            <span>
              <Check weight="bold" />
            </span>
            {task}
          </label>
        )
      })}
    </section>
  )
}

export function Plan({
  children,
  idea,
  lang,
  result,
  progress,
  resources,
  update,
  select,
}: ViewProps & {
  children: React.ReactNode
  update: (p: Progress) => void
  select: (id: string) => void
}) {
  const t = translate(lang)
  const { weeks } = experiment(
    lang,
    result.reason,
    idea,
    progress,
    resources.currency,
    result.rows,
  )
  const { budget, currency } = resources
  const [error, setError] = useState('')
  const [capDraft, setCapDraft] = useState<string | null>(null)
  function updateCap(value: string) {
    setCapDraft(value)
    try {
      const amount = parseMoney(value, lang, currency)
      if (amount === null || amount < 0n) throw Error()
      if (amount > (budget ?? 0n)) {
        setError(t('aboveCap'))
        return
      }
      update({ ...progress, cap: amount })
      setError('')
    } catch {
      setError(t('invalid'))
    }
  }
  return (
    <div className="workgrid">
      <section className="panel plan">
        <div className="row">
          <select
            value={idea.id}
            aria-label={t('idea')}
            onChange={(e) => select(e.target.value)}
          >
            {result.rows.map((r) => (
              <option key={r.idea.id} value={r.idea.id}>
                {r.idea.name}
              </option>
            ))}
          </select>
          <span>
            {t('done')} · {progress.checks.filter(Boolean).length}/
            {weeks.flatMap((w) => w.tasks).length}
          </span>
        </div>
        <Decision lang={lang} result={result} />
        {children}
        {weeks.map((w, n) => (
          <Week
            key={n}
            lang={lang}
            w={w}
            n={n}
            progress={progress}
            update={update}
          />
        ))}
      </section>
      <div className="stack">
        <section className="panel goals">
          <h2>
            <Wallet />
            {t('cap')}
          </h2>
          <p className="hint">{t('capHint')}</p>
          <label className="field">
            {t('cap')} · {currency}
            <input
              name="cap"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={!!error}
              value={capDraft ?? moneyInput(progress.cap, lang, currency)}
              onChange={(e) => updateCap(e.target.value)}
              onBlur={() => {
                setCapDraft(null)
                setError('')
              }}
            />
            {error && (
              <span role="alert" className="error">
                {error}
              </span>
            )}
          </label>
          <p className="hint">
            {t('budget')} ·{' '}
            {budget === null
              ? t('unknown')
              : formatMoney(budget, lang, currency)}
          </p>
        </section>
        <section className="panel goals">
          <h2>{t('goal')}</h2>
          {rules.map((k) => (
            <label className="field" key={k}>
              {t(k)}
              <textarea
                autoComplete="off"
                rows={3}
                value={ruleText(t, progress, k)}
                onChange={(e) =>
                  update({
                    ...progress,
                    rules: { ...progress.rules, [k]: e.target.value },
                  })
                }
              />
            </label>
          ))}
        </section>
      </div>
    </div>
  )
}
