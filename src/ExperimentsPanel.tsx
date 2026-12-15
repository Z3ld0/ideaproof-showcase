import { useRef, useState } from 'react'
import {
  CalendarPlus,
  Flask,
  PencilSimple,
  Trash,
  Notebook,
  DeviceMobile,
  Plus,
} from '@phosphor-icons/react'
import { Modal } from './Forms'
import { CalendarDialog } from './CalendarDialog'
import { ExperimentEditor } from './ExperimentEditor'
import { ExperimentReview, ReviewSummary } from './ExperimentReview'
import { formatMoney } from './engine'
import { experimentCopy } from './experimentCopy'
import { type Experiment, experimentIssue } from './experiments'
import { translate } from './i18n'
import type { Idea, Lang } from './model'
import type { Progress, Session } from './session'
import './experiments.css'

type Props = {
  lang: Lang
  session: Session
  idea: Idea
  progress: Progress
  remembered: boolean
  save: (next: Session, remember: boolean) => void
}
export function ExperimentsPanel({
  lang,
  session,
  idea,
  progress,
  remembered,
  save,
}: Props) {
  const [dialog, open] = useState<
    'editor' | 'review' | 'calendar' | 'remember' | null
  >(null)
  const [remove, setRemove] = useState<Experiment>()
  const panel = useRef<HTMLElement>(null)
  const x = experimentCopy(lang),
    t = translate(lang)
  const { resources } = session
  const entries = progress.experiments ?? []
  const pending = entries.find((e) => !e.result)
  const history = entries.filter((e) => e.result)
  const close = () => {
    open(null)
    setRemove(undefined)
  }
  const common = { lang, close }
  function commit(
    experiments: Experiment[],
    nextIdea = idea,
    cap = progress.cap,
    remember = remembered,
  ) {
    const plan = { ...progress, cap, experiments }
    save(
      {
        ...session,
        ideas: session.ideas.map((i) => (i.id === idea.id ? nextIdea : i)),
        plans: { ...session.plans, [idea.id]: plan },
      },
      remember,
    )
    close()
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true })
      panel.current?.scrollIntoView({ block: 'start' })
    })
  }
  function summary(e: Experiment) {
    const date = new Intl.DateTimeFormat(lang, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(e.date))
    return (
      <div className="expSummary">
        <div className="expTop">
          <div>
            <h3>{e.action}</h3>
            <p className="hint">
              <time dateTime={e.date}>{date}</time> · {x('limit')}{' '}
              {formatMoney(e.cap, lang, e.currency)}
            </p>
          </div>
          <div className="expControls">
            {!e.result && (
              <button
                className="icon"
                aria-label={x('edit')}
                title={x('edit')}
                onClick={() => open('editor')}
              >
                <PencilSimple />
              </button>
            )}
            <button
              className="icon"
              aria-label={x('remove')}
              title={x('remove')}
              onClick={() => setRemove(e)}
            >
              <Trash />
            </button>
          </div>
        </div>
        <p>
          <strong>{x('signal')}</strong> · {e.signal}
        </p>
      </div>
    )
  }
  return (
    <section
      className="experiments"
      aria-label={x('next')}
      tabIndex={-1}
      ref={panel}
    >
      <div className="expTop">
        <h2>
          <Flask weight="duotone" />
          {x('next')}
        </h2>
        {remembered && (
          <small className="expSaved">
            <DeviceMobile />
            {x('saved')}
          </small>
        )}
      </div>
      {pending ? (
        <div className="expPending">
          {summary(pending)}
          {(experimentIssue(pending, resources) ||
            pending.cap > progress.cap) && (
            <p className="error">
              {x(pending.currency === resources.currency ? 'stale' : 'changed')}
            </p>
          )}
          <div className="expButtons">
            <button className="btn primary" onClick={() => open('review')}>
              <Notebook />
              {x('log')}
            </button>
            <button className="btn" onClick={() => open('calendar')}>
              <CalendarPlus />
              {x('calendar')}
            </button>
          </div>
        </div>
      ) : (
        <div className="expEmpty">
          <p>{x('intro')}</p>
          <button className="btn primary" onClick={() => open('editor')}>
            <Plus weight="bold" />
            {x('create')}
          </button>
        </div>
      )}
      {!!history.length && (
        <div className="expHistory">
          <div className="overline">
            {x('history')} · {history.length}
          </div>
          {history.map((e, index) => {
            const review = (
              <>
                {summary(e)}
                <ReviewSummary lang={lang} experiment={e} />
              </>
            )
            if (index === 0) return <article key={e.id}>{review}</article>
            return (
              <details key={e.id}>
                <summary>
                  {e.action} · {e.date}
                </summary>
                {review}
              </details>
            )
          })}
        </div>
      )}
      {!remembered && !!entries.length && (
        <button className="textlink" onClick={() => open('remember')}>
          <DeviceMobile />
          {x('remember')}
        </button>
      )}
      {dialog === 'editor' && (
        <ExperimentEditor
          {...common}
          resources={resources}
          planCap={progress.cap}
          experiment={pending}
          remembered={remembered}
          save={(exp, remember) =>
            commit(
              [exp, ...history],
              idea,
              exp.cap > progress.cap ? exp.cap : progress.cap,
              remember,
            )
          }
        />
      )}
      {dialog === 'review' && pending && (
        <ExperimentReview
          {...common}
          session={session}
          ideaId={idea.id}
          experiment={pending}
          save={(next, result) =>
            commit([{ ...pending, result }, ...history], next)
          }
        />
      )}
      {dialog === 'calendar' && pending && (
        <CalendarDialog {...common} date={pending.date} />
      )}
      {dialog === 'remember' && (
        <Modal {...common} title={x('remember')}>
          <div className="sheetBody">
            <p>{x('rememberHint')}</p>
          </div>
          <footer>
            <button className="btn" onClick={close}>
              {t('cancel')}
            </button>
            <button
              className="btn primary"
              onClick={() => commit(entries, idea, progress.cap, true)}
            >
              {t('save')}
            </button>
          </footer>
        </Modal>
      )}
      {remove && (
        <Modal {...common} title={x('remove')}>
          <div className="sheetBody stack">
            <h3>{remove.action}</h3>
            <p>{x('removeHint')}</p>
            <p className="hint">{x('independent')}</p>
          </div>
          <footer>
            <button className="btn" onClick={close}>
              {t('cancel')}
            </button>
            <button
              className="btn primary"
              onClick={() => commit(entries.filter((e) => e.id !== remove.id))}
            >
              {x('remove')}
            </button>
          </footer>
        </Modal>
      )}
    </section>
  )
}
