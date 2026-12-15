import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react'
import {
  Check,
  MagnifyingGlass,
  Minus,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react'
import { guideCopy } from './guideCopy'
import { codes, published, currencyName, digits } from './currencies'
import { decimal, parseMoney, parseRate, formatMoney } from './engine'
import { translate, type T } from './i18n'
import {
  signals,
  type Idea,
  type Lang,
  type Money,
  type Resources,
} from './model'
import { convertSession, empty, type Session } from './session'

type Common = { lang: Lang; close: () => void }
type Fields = Record<string, string>
export function Modal({
  lang,
  title,
  close,
  children,
  wide = false,
}: Common & { title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'sheet' + (wide ? ' wide' : '')}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <header>
        <h2 id="dialog-title">{title}</h2>
        <button
          type="button"
          className="icon"
          aria-label={translate(lang)('close')}
          onClick={close}
        >
          <X />
        </button>
      </header>
      {children}
    </dialog>
  )
}

function Field({
  label,
  name,
  value,
  error,
  numeric,
  children,
  placeholder,
  change,
}: {
  label: string
  name: string
  value?: string | number
  error?: string
  numeric?: boolean
  children?: ReactNode
  placeholder?: string
  change?: (v: string) => void
}) {
  return (
    <label className="field">
      {label}
      {children ?? (
        <input
          name={name}
          autoComplete="off"
          inputMode={numeric ? 'decimal' : undefined}
          defaultValue={value}
          onChange={(e) => change?.(e.target.value)}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? 'error-' + name : undefined}
        />
      )}
      {error && (
        <span className="error" id={'error-' + name}>
          {error}
        </span>
      )}
    </label>
  )
}
function readForm(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  const data = new FormData(e.currentTarget)
  return (key: string) => String(data.get(key) ?? '').trim()
}
function invalid(
  form: HTMLFormElement,
  errors: Fields,
  set: (v: Fields) => void,
) {
  set(errors)
  const key = Object.keys(errors)[0]
  if (!key) return false
  const node = form.elements.namedItem(key) as HTMLElement | null
  node?.focus()
  return true
}
function moneyIn(
  value: string,
  lang: Lang,
  code: string,
  errors: Fields,
  key: string,
): Money {
  try {
    const amount = parseMoney(value, lang, code)
    if (amount !== null && amount < 0n) throw Error()
    return amount
  } catch {
    errors[key] = translate(lang)('invalid')
    return null
  }
}
function hoursIn(str: string, lang: Lang, errors: Fields) {
  if (!str) return null
  const n = Number(lang === 'fr-CA' ? str.replace(',', '.') : str)
  if (
    !(lang === 'fr-CA' ? /^\d+(,\d+)?$/ : /^\d+(\.\d+)?$/).test(str) ||
    n > 7 * 24
  )
    errors.hours = translate(lang)('hoursError')
  return n
}
export function moneyInput(v: Money, lang: Lang, code: string) {
  if (v === null) return ''
  const raw = decimal(v, code)
  return lang === 'fr-CA' ? raw.replace('.', ',') : raw
}
function numberInput(v: number | null, lang: Lang) {
  return v === null
    ? ''
    : new Intl.NumberFormat(lang, {
        useGrouping: false,
        maximumSignificantDigits: 21,
      }).format(v)
}
function actions(t: T, close: () => void) {
  return (
    <footer>
      <button type="button" className="btn" onClick={close}>
        {t('cancel')}
      </button>
      <button className="btn primary">
        <Check weight="bold" />
        {t('save')}
      </button>
    </footer>
  )
}
const example = (lang: Lang, code: string) =>
  new Intl.NumberFormat(lang, {
    minimumFractionDigits: digits(code),
    maximumFractionDigits: digits(code),
  }).format(1234)

export function EvidenceInput({
  lang,
  name,
  count,
  error,
  change,
}: {
  lang: Lang
  name: (typeof signals)[number]
  count: number
  error?: string
  change?: (n: number) => void
}) {
  const id = useId()
  const label = translate(lang)(name)
  const copy = guideCopy(lang)
  const [text, setText] = useState(String(count))
  const valid = /^\d*$/.test(text) && Number.isSafeInteger(Number(text))
  function update(raw: string) {
    setText(raw)
    change?.(
      /^\d*$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : 0,
    )
  }
  const message = error || (!valid ? translate(lang)('integer') : '')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        <button
          type="button"
          aria-label={copy.decrease + ' · ' + label}
          disabled={!valid || !Number(text)}
          onClick={() => update(String(Number(text) - 1))}
        >
          <Minus />
        </button>
        <input
          id={id}
          name={name}
          inputMode="numeric"
          autoComplete="off"
          value={text}
          onChange={(e) => update(e.target.value)}
          aria-invalid={!!message}
          aria-describedby={message ? id + '-error' : undefined}
        />
        <button
          type="button"
          data-increase
          aria-label={copy.increase + ' · ' + label}
          disabled={!valid || Number(text) === Number.MAX_SAFE_INTEGER}
          onClick={() => update(String(Number(text) + 1))}
        >
          <Plus />
        </button>
      </div>
      {message && (
        <span className="error" id={id + '-error'}>
          {message}
        </span>
      )}
    </div>
  )
}

export function IdeaForm({
  lang,
  close,
  idea,
  currency,
  editing,
  save,
  remove,
}: Common & {
  idea: Idea
  currency: string
  editing: boolean
  save: (i: Idea) => void
  remove: () => void
}) {
  const t = translate(lang)
  const [errors, setErrors] = useState<Fields>({})
  const [quoteCurrency, setCode] = useState(idea.quoteCurrency)
  const [lock, setLock] = useState(idea.quote !== null)
  const [confirm, setConfirm] = useState(false)
  function submit(e: FormEvent<HTMLFormElement>) {
    const read = readForm(e)
    const errors: Fields = {}
    const next = { ...idea, quoteCurrency, evidence: { ...idea.evidence } }
    for (const key of [
      'name',
      'audience',
      'problem',
      'offer',
      'skills',
    ] as const)
      next[key] = read(key)
    if (!next.name) errors.name = t('required')
    next.hours = hoursIn(read('hours'), lang, errors)
    for (const key of ['price', 'variable', 'fixed'] as const)
      next[key] = moneyIn(read(key), lang, currency, errors, key)
    for (const key of signals) {
      const str = read(key)
      if (str && (!/^\d+$/.test(str) || !Number.isSafeInteger(Number(str))))
        errors[key] = t('integer')
      next.evidence[key] = Number(str)
    }
    next.quote = moneyIn(read('quote'), lang, quoteCurrency, errors, 'quote')
    if (next.quote !== null && !next.evidence.quotes) next.evidence.quotes = 1
    if (!invalid(e.currentTarget, errors, setErrors)) save(next)
  }
  return (
    <Modal
      lang={lang}
      title={editing ? t('edit') : t('add')}
      close={close}
      wide
    >
      <form onSubmit={submit} autoComplete="off" noValidate>
        <div className="sheetBody">
          <p className="hint">{t('optional')}</p>
          <div className="fields">
            {(['name', 'audience', 'problem', 'offer', 'skills'] as const).map(
              (k) => (
                <Field
                  key={k}
                  label={t(k) + (k === 'name' ? ' *' : '')}
                  name={k}
                  value={idea[k]}
                  error={errors[k]}
                />
              ),
            )}
            <Field
              label={t('needed')}
              name="hours"
              numeric
              value={numberInput(idea.hours, lang)}
              error={errors.hours}
            />
          </div>
          <h3>
            {t('finances')} · {currency}
          </h3>
          <div className="fields three">
            {(['price', 'variable', 'fixed'] as const).map((k) => (
              <Field
                key={k}
                label={t(k)}
                name={k}
                numeric
                value={moneyInput(idea[k], lang, currency)}
                placeholder={example(lang, currency)}
                error={errors[k]}
              />
            ))}
          </div>
          <h3>{t('evidence')}</h3>
          <p className="hint">{t('records')}</p>
          <div className="fields">
            {signals.map((k) => (
              <EvidenceInput
                key={k}
                name={k}
                lang={lang}
                count={idea.evidence[k]}
                error={errors[k]}
              />
            ))}
            <Field label={t('quoteCurrency')} name="quoteCurrency">
              <select
                name="quoteCurrency"
                disabled={lock}
                value={quoteCurrency}
                onChange={(e) => setCode(e.target.value)}
              >
                {codes.map((code) => (
                  <option key={code} value={code}>
                    {code} · {currencyName(code, lang)}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={t('quote') + ' · ' + quoteCurrency}
              name="quote"
              numeric
              value={moneyInput(idea.quote, lang, idea.quoteCurrency)}
              change={(v) => setLock(!!v.trim())}
              error={errors.quote}
            />
          </div>
          <p className="hint">{t('quoteNote')}</p>
          {editing && (
            <div className="destructive">
              {confirm ? (
                <>
                  <p>{t('removePrompt')}</p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setConfirm(false)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="button" className="btn danger" onClick={remove}>
                    {t('remove')}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="textlink danger"
                  onClick={() => setConfirm(true)}
                >
                  <Trash />
                  {t('remove')}
                </button>
              )}
            </div>
          )}
        </div>
        {actions(t, close)}
      </form>
    </Modal>
  )
}

export function ResourceForm({
  lang,
  close,
  resources,
  save,
}: Common & { resources: Resources; save: (r: Resources) => void }) {
  const t = translate(lang)
  const [errors, setErrors] = useState<Fields>({})
  function submit(e: FormEvent<HTMLFormElement>) {
    const read = readForm(e)
    const errs: Fields = {}
    const budget = moneyIn(
      read('budget'),
      lang,
      resources.currency,
      errs,
      'budget',
    )
    const hours = hoursIn(read('hours'), lang, errs)
    if (!invalid(e.currentTarget, errs, setErrors))
      save({ ...resources, budget, hours })
  }
  return (
    <Modal lang={lang} close={close} title={t('resources')}>
      <form autoComplete="off" onSubmit={submit}>
        <div className="sheetBody stack">
          <p>{t('resourceHint')}</p>
          <Field
            name="budget"
            label={t('budget') + ' · ' + resources.currency}
            numeric
            value={moneyInput(resources.budget, lang, resources.currency)}
            placeholder={example(lang, resources.currency)}
            error={errors.budget}
          />
          <Field
            name="hours"
            label={t('available')}
            numeric
            value={numberInput(resources.hours, lang)}
            error={errors.hours}
          />
          <p className="hint">{t('optional')}</p>
        </div>
        {actions(t, close)}
      </form>
    </Modal>
  )
}

export function CurrencyForm({
  lang,
  close,
  session,
  save,
}: Common & { session: Session; save: (s: Session) => void }) {
  const t = translate(lang)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState('')
  const [error, setError] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const { currency: from, budget } = session.resources
  function choose(code: string) {
    if (code === from) return close()
    if (
      session.ideas.length ||
      budget !== null ||
      session.resources.hours !== null ||
      session.conversions.length
    )
      return setTarget(code)
    save({ ...session, resources: { ...session.resources, currency: code } })
  }
  function convert(e: FormEvent<HTMLFormElement>) {
    const read = readForm(e)
    try {
      const fx = {
        from,
        to: target,
        date: read('date'),
        source: read('source'),
        rate: parseRate(read('rate'), lang),
      }
      if (
        !fx.source ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fx.date) ||
        new Date(fx.date).toISOString().slice(0, 10) !== fx.date
      )
        throw Error()
      save(convertSession(session, fx))
    } catch {
      setError(true)
    }
  }
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
  const results = codes.filter((c) =>
    fold(c + ' ' + currencyName(c, lang)).includes(fold(query.trim())),
  )
  return (
    <Modal
      lang={lang}
      close={close}
      title={target ? t('change') : t('currency')}
    >
      {!target ? (
        <div className="sheetBody">
          <label className="search">
            <MagnifyingGlass />
            <input
              type="search"
              autoComplete="off"
              aria-label={t('search')}
              placeholder={t('search')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="codes">
            {results.map((code) => (
              <button
                key={code}
                type="button"
                data-iso={code}
                aria-pressed={from === code}
                onClick={() => choose(code)}
              >
                <b>{code}</b>
                <span>{currencyName(code, lang)}</span>
                {code === from && <Check />}
              </button>
            ))}
            {!results.length && <p>{t('none')}</p>}
          </div>
          <small>SIX · ISO 4217 · {published}</small>
        </div>
      ) : (
        <form onSubmit={convert} autoComplete="off" noValidate>
          <div className="sheetBody stack">
            <h3>
              {from} → {target}
            </h3>
            <p>{t('fxNote')}</p>
            {budget !== null && (
              <strong>
                {t('budget')} · {formatMoney(budget, lang, from)}
              </strong>
            )}
            <Field
              label={t('rate') + ' · 1 ' + from + ' → ' + target}
              name="rate"
              numeric
            />
            <Field label={t('date')} name="date" />
            <Field label={t('source')} name="source" />
            {error && (
              <p className="error" role="alert">
                {t('fxError')}
              </p>
            )}
            <button className="btn primary">{t('convert')}</button>
            <div className="destructive">
              {confirm && <p>{t('confirmClear')}</p>}
              <button
                type="button"
                className="textlink danger"
                onClick={() =>
                  confirm ? save(empty(target)) : setConfirm(true)
                }
              >
                {confirm ? t('reset') : t('fresh')}
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  )
}
