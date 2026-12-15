import { decimal, economics, normalize } from './engine'
import { translate, type T } from './i18n'
import { criterionLabels } from './matrixCopy'
import { criteria, signals, type Lang, type Money, type Result } from './model'
import { decision, experiment } from './plan'
import { newPlan, type Session, type Progress } from './session'
import { experimentCopy } from './experimentCopy'
import type { Experiment, Snapshot } from './experiments'

export const rules = ['go', 'pivot', 'stop'] as const
export function ruleText(
  t: T,
  progress: Progress,
  key: (typeof rules)[number],
) {
  return progress.rules[key] ?? t(`${key}Hint`)
}

export function buildReport(session: Session, lang: Lang, result: Result) {
  const t = translate(lang)
  const { budget, currency, hours } = session.resources
  const amount = (x: Money, iso = currency) =>
    x === null ? null : { amount: decimal(x, iso), currency: iso }
  const names = criterionLabels(lang)
  const x = experimentCopy(lang)
  const snapshot = (s: Snapshot) => ({
    [t('score')]: s.score === null ? null : Number(s.score.toFixed(2)),
    [x('confidence')]: s.coverage + '/4',
    [t('tied')]: s.tied,
  })
  function entry(e: Experiment) {
    const r = e.result
    return {
      [x('action')]: e.action,
      [x('day')]: e.date,
      [x('limit')]: amount(e.cap, e.currency),
      [x('signal')]: e.signal,
      [x('rules')]: {
        [x('met')]: t(e.decisions.met),
        [x('missed')]: t(e.decisions.missed),
        [x('unclear')]: t(e.decisions.unclear),
      },
      [x('result')]: r
        ? {
            [x('signal')]: x(
              (
                {
                  met: 'outcomeMet',
                  missed: 'outcomeMissed',
                  unclear: 'outcomeUnclear',
                } as const
              )[r.outcome],
            ),
            [x('notes')]: r.notes,
            [t('evidence')]: Object.fromEntries(
              signals.map((k) => [t(k), r.evidence[k]]),
            ),
            [t('ratingsLabel')]: Object.fromEntries(
              criteria
                .filter((k) => Object.hasOwn(r.ratings, k))
                .map((k) => [names[k], r.ratings[k]]),
            ),
            [x('before')]: snapshot(r.before),
            [x('after')]: snapshot(r.after),
            [x('recommendation')]: t(r.decision),
          }
        : null,
    }
  }
  const weights = normalize(session.weights)
  const entries = result.rows.map((row) => {
    const i = row.idea
    const plan = session.plans[i.id] ?? newPlan()
    const { weeks } = experiment(
      lang,
      result.reason,
      i,
      plan,
      currency,
      result.rows,
    )
    const f = economics(i)
    return {
      [t('name')]: i.name,
      [t('audience')]: i.audience,
      [t('problem')]: i.problem,
      [t('offer')]: i.offer,
      [t('skills')]: i.skills,
      [t('needed')]: i.hours,
      [t('score')]: row.score === null ? null : Number(row.score.toFixed(2)),
      [t('tied')]: row.tied,
      [t('coverage')]: row.coverage + '/4',
      [t('evidence')]: Object.fromEntries(
        signals.map((k) => [t(k), i.evidence[k]]),
      ),
      [t('quote')]: amount(i.quote, i.quoteCurrency),
      [t('price')]: amount(i.price),
      [t('variable')]: amount(i.variable),
      [t('fixed')]: amount(i.fixed),
      [t('contribution')]: amount(f.contribution),
      [t('margin') + ' (%)']: f.margin,
      [t('breakEven')]: f.breakEven?.toString() ?? null,
      [t('ratingsLabel')]: Object.fromEntries(
        criteria.map((k) => [names[k], i.ratings[k]]),
      ),
      [t('cap')]: amount(plan.cap),
      ...(plan.experiments?.length
        ? { [x('history')]: plan.experiments.map(entry) }
        : {}),
      [t('plan')]: Object.fromEntries(
        weeks.map((w, n) => [
          t('week') + ' ' + (n + 1) + ' · ' + w.range + ' · ' + w.title,
          w.tasks.map(
            (task, j) => (plan.checks[2 * n + j] ? '[x] ' : '[ ] ') + task,
          ),
        ]),
      ),
      [t('goal')]: Object.fromEntries(
        rules.map((k) => [t(k), ruleText(t, plan, k)]),
      ),
    }
  })
  return {
    IdeaProof: t('subtitle'),
    [t('report')]: lang,
    ...(session.demo ? { [t('example')]: true } : {}),
    [t('currency')]: currency,
    [t('budget')]: amount(budget),
    [t('available')]: hours,
    [t('reason')]: decision(lang, result.reason),
    [t('priority')]:
      result.rows.find((r) => r.idea.id === result.winner)?.idea.name ?? null,
    [t('weightsLabel')]: Object.fromEntries(
      criteria.map((k) => [names[k], weights[k]]),
    ),
    [t('rate')]: session.conversions.map((fx) => ({
      [t('rate')]: `1 ${fx.from} = ${fx.rate} ${fx.to}`,
      [t('date')]: fx.date,
      [t('source')]: fx.source,
    })),
    [t('idea')]: entries,
  }
}

function readable(value: unknown, t: T, indent = ''): string {
  if (value === null || value === '') return t('unknown')
  if (typeof value === 'boolean') return value ? '✓' : '–'
  if (typeof value !== 'object') return String(value)
  if ('currency' in value && 'amount' in value)
    return value.amount + ' ' + value.currency
  return (
    '\n' +
    Object.entries(value)
      .map(
        ([key, v]) =>
          indent +
          (Array.isArray(value) ? '' : key + ' · ') +
          readable(v, t, indent + '  '),
      )
      .join('\n')
  )
}
export function download(
  session: Session,
  lang: Lang,
  result: Result,
  format: 'txt' | 'json',
) {
  const report = buildReport(session, lang, result)
  const json = format === 'json'
  const text = json
    ? JSON.stringify(report, null, 2)
    : readable(report, translate(lang)).trim()
  downloadFile(
    text,
    json ? 'application/json' : 'text/plain;charset=UTF-8',
    `IdeaProof-${lang}.${format}`,
  )
}
export function downloadFile(text: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  window.addEventListener('focus', () => URL.revokeObjectURL(url), {
    once: true,
  })
}
