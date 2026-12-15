import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowClockwise,
  ArrowLeft,
  ArrowRight,
  Camera,
  CaretDown,
  CheckCircle,
  GlobeHemisphereWest,
  Wallet,
  X,
} from '@phosphor-icons/react'
import { Artwork } from './Artwork'
import { analyze, formatMoney } from './engine'
import { EvidenceInput } from './Forms'
import { guideCopy } from './guideCopy'
import { guideExample } from './guideExample'
import { languageNames, languages, translate } from './i18n'
import { Metrics, Rating } from './Matrix'
import type { Lang } from './model'
import { Recommendation, Week } from './Panels'
import { experiment } from './plan'
import './guide.css'

interface LanguageProps {
  lang: Lang
  language: (next: Lang) => void
}
export function LanguagePicker({ lang, language }: LanguageProps) {
  return (
    <label className="tool language">
      <GlobeHemisphereWest />
      {lang.slice(0, 2).toUpperCase()}
      <CaretDown />
      <select
        value={lang}
        aria-label={translate(lang)('lang')}
        onChange={(e) => language(e.target.value as Lang)}
      >
        {languages.map((l, i) => (
          <option value={l} lang={l} key={l}>
            {languageNames[i]}
          </option>
        ))}
      </select>
    </label>
  )
}

// No session object, mutation handlers, or user-entered amounts cross this boundary.
export function Guide({
  lang,
  currency,
  language,
  close,
}: LanguageProps & { currency: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState(1)
  const [demand, setDemand] = useState<number | null>(3)
  const [interviews, setInterviews] = useState(0)
  const [checks, setChecks] = useState<boolean[]>([])
  const t = translate(lang)
  const g = guideCopy(lang)
  const { ideas, resources, plans, weights } = guideExample(
    lang,
    currency,
    demand,
    interviews,
  )
  const result = analyze(ideas, weights, resources)
  const idea = ideas[0]
  const progress = plans[idea.id]
  const week = experiment(
    lang,
    result.reason,
    idea,
    progress,
    currency,
    result.rows,
  ).weeks[1]
  const copy = g.steps[step - 1]
  const ready = interviews > 0
  useLayoutEffect(() => {
    const node = ref.current!
    const prior = document.activeElement
    const y = window.scrollY
    node.showModal()
    return () => {
      node.close()
      if (prior instanceof HTMLElement && prior.isConnected)
        prior.focus({ preventScroll: true })
      window.scrollTo(0, y)
    }
  }, [])
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    ref.current?.querySelector('.guide-main')?.scrollTo(0, 0)
  }, [step])
  function restart() {
    setStep(1)
    setDemand(3)
    setInterviews(0)
    setChecks([])
    heading.current?.focus({ preventScroll: true })
  }
  function keepFocus(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== 'Tab') return
    const controls = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(
        'button:enabled,input:enabled,select:enabled',
      ),
    ).filter((node) => node.getClientRects().length)
    const start = controls[0],
      end = controls[controls.length - 1]
    if (e.shiftKey && document.activeElement === start) {
      e.preventDefault()
      end.focus()
    } else if (!e.shiftKey && document.activeElement === end) {
      e.preventDefault()
      start.focus()
    }
  }
  return (
    <dialog
      ref={ref}
      className="guide"
      aria-labelledby="tour-title"
      onKeyDown={keepFocus}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <header className="guide-top">
        <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
        <strong>{g.guide}</strong>
        <LanguagePicker lang={lang} language={language} />
        <button
          className="icon"
          data-guide-exit
          aria-label={g.exit}
          title={g.exit}
          onClick={close}
        >
          <X />
        </button>
      </header>
      <div className="guide-main" data-step={step}>
        <div className="coaching">
          <div className="tour-index">
            <span>
              {g.step} {step}/{g.steps.length}
            </span>
            <div aria-hidden="true">
              {g.steps.map((_, i) => (
                <i key={i} data-on={i < step} />
              ))}
            </div>
          </div>
          <h2 tabIndex={-1} ref={heading} id="tour-title">
            {copy.title}
          </h2>
          <p>{copy.why}</p>
          {step === 4 && <p className="assumption">{g.assumption}</p>}
          {step !== 3 && <Artwork />}
        </div>
        <section className="tour-work">
          <div className="sample-id">
            <Camera weight="duotone" />
            <div>
              <span>{g.example}</span>
              <b>{idea.name}</b>
            </div>
          </div>
          {step <= 2 && (
            <>
              <div
                className="tour-stats idea-matrix"
                aria-live="polite"
                aria-atomic="true"
              >
                <Metrics row={result.rows[0]} lang={lang} table={false} />
              </div>
              {step === 1 ? (
                <div className="idea-matrix maincol">
                  <Rating
                    lang={lang}
                    criterion="demand"
                    currentValue={demand}
                    onChange={setDemand}
                  />
                  <p className="hint">
                    {t('price')} · {formatMoney(idea.price!, lang, currency)}
                  </p>
                </div>
              ) : (
                <>
                  <EvidenceInput
                    name="interviews"
                    count={interviews}
                    lang={lang}
                    change={setInterviews}
                  />
                  <div className="signal-note" role="status">
                    {ready && <CheckCircle weight="fill" />}
                    <span>{ready ? g.changed : g.addHint}</span>
                  </div>
                </>
              )}
            </>
          )}
          {step === 3 && (
            <Recommendation
              lang={lang}
              result={result}
              idea={idea}
              progress={progress}
              resources={resources}
              open={() => setStep(4)}
            />
          )}
          {step === 4 && (
            <>
              <div className="inline tour-cap">
                <Wallet />
                {t('cap')} · {formatMoney(progress.cap, lang, currency)}
              </div>
              <Week
                lang={lang}
                w={week}
                n={1}
                progress={{ ...progress, checks: [true, true, ...checks] }}
                update={(p) => setChecks(p.checks.slice(2))}
              />
              <p className="apply">{g.apply}</p>
            </>
          )}
        </section>
      </div>
      <footer>
        <button
          className="icon"
          data-guide-restart
          onClick={restart}
          aria-label={g.restart}
          title={g.restart}
        >
          <ArrowClockwise />
        </button>
        {step < 4 && (
          <button className="subtle" data-guide-skip onClick={close}>
            {g.skip}
          </button>
        )}
        <span className="spacer" />
        {step > 1 && (
          <button
            className="btn go-back"
            aria-label={g.back}
            data-guide-back
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft />
            <span>{g.back}</span>
          </button>
        )}
        {step < 3 && (
          <button
            className="btn primary"
            data-guide-next
            disabled={step === 2 && !ready}
            onClick={() => setStep(step + 1)}
          >
            {g.next}
            <ArrowRight />
          </button>
        )}
        {step === 4 && (
          <button className="btn primary" data-guide-own onClick={close}>
            {g.own}
            <ArrowRight />
          </button>
        )}
      </footer>
    </dialog>
  )
}
