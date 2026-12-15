import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowClockwise,
  CalendarDots,
  CaretDown,
  CheckCircle,
  Clock,
  CloudCheck,
  DotsThree,
  DownloadSimple,
  FileText,
  FileLock,
  FolderOpen,
  Scales,
  Flask,
  GridFour,
  Info,
  LockKey,
  PencilSimple,
  PlayCircle,
  Plus,
  Question,
  SlidersHorizontal,
  Trash,
  Wallet,
  X,
} from '@phosphor-icons/react'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './style.css'
import { Matrix } from './Matrix'
import { Artwork } from './Artwork'
import { Costs, Decision, Plan, Recommendation } from './Panels'
import { CurrencyForm, IdeaForm, Modal, ResourceForm } from './Forms'
import { analyze, formatMoney } from './engine'
import { download } from './export'
import { browserLanguage, languages, translate } from './i18n'
import { Guide, LanguagePicker } from './Guide'
import { ExperimentsPanel } from './ExperimentsPanel'
import { BackupDialog } from './BackupDialog'
import { backupCopy } from './backupCopy'
import { ChannelLabDialog } from './ChannelLabDialog'
import { channelExperiment, type ChannelDraft } from './channelExperiment'
import { ExperimentEditor } from './ExperimentEditor'
import { experimentCopy } from './experimentCopy'
import {
  clearExperiments,
  forgetSession,
  restoreSession,
  storeSession,
  sessionKey,
} from './experimentStore'
import { guideCopy } from './guideCopy'
import { type Idea, type Lang } from './model'
import {
  blank,
  demo,
  empty,
  localizeDemo,
  newPlan,
  type Session,
} from './session'
import {
  applyUpdate,
  installApp,
  onInstallChange,
  onUpdate,
  registerPwa,
  setManifest,
} from './pwa'

type Dialog =
  | 'options'
  | 'edit'
  | 'add'
  | 'currency'
  | 'resources'
  | 'reset'
  | 'load'
  | 'export'
  | 'help'
  | 'install'
  | 'guide'
  | 'forget'
  | 'clear'
  | 'lab'
  | 'trial'
  | 'create'
  | 'restore'
  | null
function initialLanguage() {
  try {
    const saved = localStorage.getItem('ideaproof.lang')
    if (languages.includes(saved as Lang)) return saved as Lang
  } catch {
    /* Private browsing may disable preferences. */
  }
  return browserLanguage(navigator.languages ?? [navigator.language])
}

function App() {
  const [year] = useState(() => new Date().getFullYear())
  const [lang, setLang] = useState<Lang>(initialLanguage)
  const [workspace, setWorkspace] = useState(() => {
    try {
      const saved = restoreSession(lang)
      if (saved) return { ...saved, restored: true, failed: false }
    } catch {
      return {
        session: demo(lang),
        selected: 'sample-0',
        restored: false,
        failed: true,
      }
    }
    return {
      session: demo(lang),
      selected: 'sample-0',
      restored: false,
      failed: false,
    }
  })
  const { session, selected } = workspace
  const setSession = (session: Session) =>
    setWorkspace((prev) => ({ ...prev, session }))
  const setSelected = (selected: string) =>
    setWorkspace((prev) => ({ ...prev, selected }))
  const [remembered, remember] = useState(workspace.restored)
  const [storageIssue, setStorageIssue] = useState<
    'readError' | 'storageError' | null
  >(workspace.failed ? 'readError' : null)
  const [draft, setDraft] = useState<Idea | null>(null)
  const [trial, setTrial] = useState<ChannelDraft>()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [isPlan, setPlan] = useState(false)
  const [offline, setOffline] = useState(false)
  const [install, setInstall] = useState(false)
  const [update, setUpdate] = useState(false)
  const [later, setLater] = useState(false)
  const [failed, setFailed] = useState(false)
  const { ideas, weights, resources, plans } = session
  const { currency, budget, hours } = resources
  const t = useMemo(() => translate(lang), [lang])
  const x = experimentCopy(lang)
  const b = backupCopy(lang)
  const result = analyze(ideas, weights, resources)
  const idea = ideas.find((i) => i.id === selected) ?? ideas[0]
  const progress = plans[idea?.id] ?? newPlan()
  const close = () => {
    setTrial(undefined)
    setDraft(null)
    setDialog(null)
  }
  const props = { lang, close }
  const view = { lang, idea, result, progress, resources }
  function forget() {
    remember(false)
    try {
      forgetSession()
      setStorageIssue(null)
    } catch {
      setStorageIssue('storageError')
    }
  }
  useEffect(() => {
    if (!remembered) return
    try {
      storeSession(session, lang, selected)
      setStorageIssue(null)
    } catch {
      setStorageIssue('storageError')
      remember(false)
    }
  }, [session, lang, selected, remembered])
  useEffect(() => {
    // A different tab may have removed the copy or changed the experiment log.
    function stopSaving(event: StorageEvent) {
      if (event.key === sessionKey || event.key === null) remember(false)
    }
    window.addEventListener('storage', stopSaving)
    return () => window.removeEventListener('storage', stopSaving)
  }, [])
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.title = 'IdeaProof · ' + t('subtitle')
    document
      .querySelector('meta[name=description]')
      ?.setAttribute('content', t('desc'))
    setManifest(lang)
  }, [lang, t])
  useEffect(() => {
    if (!import.meta.env.PROD) return
    const off = onInstallChange(setInstall)
    const unsubscribe = onUpdate(() => {
      setUpdate(true)
      setLater(false)
    })
    void registerPwa().then(setOffline)
    return () => {
      off()
      unsubscribe()
    }
  }, [])
  function language(next: Lang) {
    setSession(localizeDemo(session, lang, next))
    setLang(next)
    try {
      localStorage.setItem('ideaproof.lang', next)
    } catch {
      /* Keep it in memory. */
    }
  }
  function replace(next: Session) {
    if (
      (remembered || storageIssue) &&
      (!next.ideas.length || dialog === 'load' || dialog === 'reset')
    )
      forget()
    if (!next.ideas.some((i) => i.id === selected))
      setSelected(next.ideas[0]?.id ?? '')
    if (!next.ideas.length) setPlan(false)
    setSession(next)
    setDraft(null)
    close()
  }
  function edit(id?: string) {
    const current = ideas.find((i) => i.id === id)
    if (!current && ideas.length >= 5) return
    setDraft(
      current ??
        blank(
          currency,
          [0, 1, 2, 3, 4].find((n) => !ideas.some((i) => i.icon === n)) ?? 0,
        ),
    )
    setDialog(current ? 'edit' : 'add')
  }
  function go(plan: boolean) {
    setPlan(plan)
    window.scrollTo(0, 0)
  }
  function saveIdea(next: Idea) {
    const list =
      dialog === 'add'
        ? [...ideas, next]
        : ideas.map((i) => (i.id === next.id ? next : i))
    replace({ ...session, ideas: list })
    setSelected(next.id)
  }
  const monetary =
    budget === null ? t('budget') : formatMoney(budget, lang, currency)
  const status = offline ? t('offline') : remembered ? x('saved') : t('local')
  const add = (
    <button
      className="btn primary"
      onClick={() => edit()}
      disabled={ideas.length >= 5}
    >
      <Plus weight="bold" />
      {t('add')}
    </button>
  )
  const exportButton = (
    <button className="btn export" onClick={() => setDialog('export')}>
      <DownloadSimple />
      {t('export')}
    </button>
  )
  const restoreButton = (
    <button
      type="button"
      className="btn backup-restore"
      onClick={() => setDialog('restore')}
    >
      <FolderOpen />
      {b('restore')}
    </button>
  )
  const createButton = (
    <button
      type="button"
      className="btn backup-create"
      onClick={() => setDialog('create')}
    >
      <FileLock />
      {b('create')}
    </button>
  )
  return (
    <>
      <header className="siteHead">
        <div className="wrap top">
          <button className="brand" onClick={() => go(false)}>
            <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
            <span>
              <b>IdeaProof</b>
              <small>{t('subtitle')}</small>
            </span>
          </button>
          <nav aria-label={t('main')}>
            <button
              aria-current={!isPlan ? 'page' : undefined}
              onClick={() => go(false)}
            >
              <GridFour weight={!isPlan ? 'fill' : 'regular'} />
              {t('desk')}
            </button>
            <button
              aria-current={isPlan ? 'page' : undefined}
              disabled={!idea}
              onClick={() => go(true)}
            >
              <CalendarDots />
              {t('plan')}
            </button>
          </nav>
          <div className="tools">
            <button
              className="tool"
              aria-label={t('currency') + ' · ' + currency}
              onClick={() => setDialog('currency')}
            >
              {currency}
              <CaretDown />
            </button>
            <LanguagePicker lang={lang} language={language} />
            <span className="divider" />
            <button
              className="icon help"
              aria-label={t('help')}
              title={t('help')}
              onClick={() => setDialog('help')}
            >
              <Question />
            </button>
            <button
              className="icon more"
              aria-label={t('options')}
              onClick={() => setDialog('options')}
            >
              <DotsThree weight="bold" />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {storageIssue && (
          <section className="notice" role="alert">
            <Info />
            <p>{x(storageIssue)}</p>
            <button className="btn" onClick={() => setDialog('forget')}>
              {x('forget')}
            </button>
          </section>
        )}
        {update && !later && (
          <section className="notice" role="status">
            <ArrowClockwise />
            <div>
              <b>{t(failed ? 'retry' : 'newVersion')}</b>
              <p>{t('warning')}</p>
            </div>
            {exportButton}
            <button
              className="btn primary"
              onClick={() => void applyUpdate().catch(() => setFailed(true))}
            >
              {t('reload')}
            </button>
            <button
              className="icon"
              aria-label={t('later')}
              onClick={() => setLater(true)}
            >
              <X />
            </button>
          </section>
        )}
        <div className="overview">
          <div>
            <div className="headline">
              <h1>{t(isPlan ? 'plan' : 'desk')}</h1>
              {session.demo && (
                <button
                  className="demo"
                  title={t('fresh')}
                  onClick={() => setDialog('reset')}
                >
                  <Flask weight="fill" />
                  {t('example')}
                  <X />
                </button>
              )}
            </div>
            <div className="intro-line">
              <button
                className="resource"
                title={t('resources')}
                onClick={() => setDialog('resources')}
              >
                <span>
                  <Wallet />
                  {monetary}
                </span>
                <i />
                <span>
                  <Clock />
                  {hours === null
                    ? t('available')
                    : new Intl.NumberFormat(lang).format(hours) +
                      ' ' +
                      t('perWeek')}
                </span>
                <PencilSimple />
              </button>
              <button
                className="guide-entry"
                data-guide-start
                aria-haspopup="dialog"
                onClick={(e) => {
                  e.currentTarget.focus({ preventScroll: true })
                  setDialog('guide')
                }}
              >
                <PlayCircle weight="duotone" />
                {guideCopy(lang).start}
              </button>
            </div>
          </div>
          {idea && (
            <div className="actions">
              <button
                type="button"
                className="btn lab-entry"
                aria-haspopup="dialog"
                title={idea.name}
                onClick={() => setDialog('lab')}
              >
                <Scales weight="duotone" />
                {b('channels')}
              </button>
              {exportButton}
              {!isPlan && add}
            </div>
          )}
        </div>
        {!idea ? (
          <section className="panel zero">
            <Artwork />
            <h2>{t('emptyTitle')}</h2>
            <p>{t('emptyHint')}</p>
            <div className="actions">
              {add}
              <button className="btn" onClick={() => replace(demo(lang))}>
                {t('load')}
              </button>
              {restoreButton}
            </div>
          </section>
        ) : isPlan ? (
          <Plan
            {...view}
            key={idea.id + lang + currency}
            select={setSelected}
            update={(next) =>
              setSession({ ...session, plans: { ...plans, [idea.id]: next } })
            }
          >
            <ExperimentsPanel
              lang={lang}
              idea={idea}
              progress={progress}
              session={session}
              remembered={remembered}
              save={(next, consent) => {
                setSession(next)
                remember(consent)
              }}
            />
          </Plan>
        ) : (
          <div className="workgrid">
            <div className="maincol">
              <Matrix
                lang={lang}
                rows={result.rows}
                selected={idea.id}
                weights={weights}
                onSelect={setSelected}
                onEdit={edit}
                onRate={(id, key, value) =>
                  setSession({
                    ...session,
                    ideas: ideas.map((i) =>
                      i.id === id
                        ? { ...i, ratings: { ...i.ratings, [key]: value } }
                        : i,
                    ),
                  })
                }
                onWeights={(weights) => setSession({ ...session, weights })}
              />
            </div>
            <aside>
              <Recommendation {...view} open={() => go(true)} />
              <Decision lang={lang} result={result} />
              <Costs
                lang={lang}
                idea={idea}
                currency={currency}
                edit={() => edit(idea.id)}
              />
            </aside>
          </div>
        )}
      </main>
      <footer className={'wrap bottom' + (idea && !isPlan ? ' withQuick' : '')}>
        <span className="signature" lang="en-CA">
          Made by <a href="https://www.ycojuc.dev/">Yediel Cojuc</a> · Z3ld0 ·{' '}
          {year}
        </span>
        <button onClick={() => setDialog('help')}>
          {offline ? <CloudCheck /> : <LockKey />}
          {status}
        </button>
        <button onClick={() => setDialog('install')}>
          <DownloadSimple />
          {t('install')}
        </button>
      </footer>

      {dialog === 'options' && (
        <Modal {...props} title={t('options')}>
          <div className="sheetBody menu">
            <button onClick={() => setDialog('resources')}>
              <SlidersHorizontal />
              {t('resources')}
            </button>
            <button onClick={() => setDialog('help')}>
              <Question />
              {t('help')}
            </button>
            <button onClick={() => setDialog('install')}>
              <DownloadSimple />
              {t('install')}
            </button>
            {idea && createButton}
            {restoreButton}
            {update && (
              <button
                onClick={() => {
                  setLater(false)
                  close()
                  window.scrollTo(0, 0)
                }}
              >
                <ArrowClockwise />
                {t('newVersion')}
              </button>
            )}
            <button onClick={() => setDialog('load')}>
              <Flask />
              {t('load')}
            </button>
            {Object.values(plans).some((p) => p.experiments?.length) && (
              <button
                className="danger"
                data-clear-log
                onClick={() => setDialog('clear')}
              >
                <Trash />
                {x('clear')}
              </button>
            )}
            {(remembered || storageIssue) && (
              <button
                className="danger"
                data-forget-session
                onClick={() => setDialog('forget')}
              >
                <Trash />
                {x('forget')}
              </button>
            )}
            <button className="danger" onClick={() => setDialog('reset')}>
              <Trash />
              {t('reset')}
            </button>
            <p className="hint">{t('privacy')}</p>
          </div>
        </Modal>
      )}
      {(dialog === 'forget' || dialog === 'clear') && (
        <Modal {...props} title={x(dialog)}>
          <div className="sheetBody stack">
            <p>{x(dialog === 'forget' ? 'forgetHint' : 'clearHint')}</p>
          </div>
          <footer className="expConfirm">
            <button className="btn" onClick={close}>
              {t('cancel')}
            </button>
            <button
              className="btn primary"
              onClick={() => {
                if (dialog === 'forget') forget()
                else setSession(clearExperiments(session))
                close()
              }}
            >
              {x(dialog)}
            </button>
          </footer>
        </Modal>
      )}
      {(dialog === 'reset' || dialog === 'load') && (
        <Modal {...props} title={t(dialog === 'reset' ? 'fresh' : 'load')}>
          <div className="sheetBody stack">
            <p>{t('confirmClear')}</p>
            {exportButton}
          </div>
          <footer>
            <button className="btn" onClick={close}>
              {t('cancel')}
            </button>
            <button
              className="btn primary"
              onClick={() =>
                replace(dialog === 'reset' ? empty(currency) : demo(lang))
              }
            >
              {t(dialog)}
            </button>
          </footer>
        </Modal>
      )}
      {dialog === 'currency' && (
        <CurrencyForm {...props} session={session} save={replace} />
      )}
      {dialog === 'resources' && (
        <ResourceForm
          {...props}
          resources={resources}
          save={(r) => {
            const revised = Object.fromEntries(
              Object.entries(plans).map(([id, p]) => [
                id,
                {
                  ...p,
                  cap: p.cap > (r.budget ?? 0n) ? (r.budget ?? 0n) : p.cap,
                },
              ]),
            )
            replace({ ...session, resources: r, plans: revised })
          }}
        />
      )}
      {(dialog === 'edit' || dialog === 'add') && draft && (
        <IdeaForm
          {...props}
          currency={currency}
          idea={draft}
          editing={dialog === 'edit'}
          save={saveIdea}
          remove={() => {
            const nextPlans = { ...session.plans }
            delete nextPlans[draft.id]
            replace({
              ...session,
              ideas: ideas.filter((i) => i.id !== draft.id),
              plans: nextPlans,
            })
          }}
        />
      )}
      {dialog === 'guide' && (
        <Guide {...props} currency={currency} language={language} />
      )}
      {dialog === 'help' && (
        <Modal {...props} title={t('help')}>
          <div className="sheetBody stack">
            <p>{t('about')}</p>
            <p>{t('rules')}</p>
            <p>{t('resourceHint')}</p>
            <button
              className="btn"
              data-guide-replay
              onClick={() => setDialog('guide')}
            >
              <PlayCircle />
              {guideCopy(lang).replay}
            </button>
            <p>{t('privacy')}</p>
            <div className="inline">
              <Info />
              {t('by')}
            </div>
          </div>
        </Modal>
      )}
      {dialog === 'install' && (
        <Modal {...props} title={t('install')}>
          <div className="sheetBody stack">
            {install && (
              <button
                className="btn primary"
                onClick={() => void installApp().then(close)}
              >
                {t('install')}
              </button>
            )}
            <p>{t('ios')}</p>
            <p>{t('android')}</p>
            <div className="inline">
              <CheckCircle />
              {status}
            </div>
          </div>
        </Modal>
      )}
      {dialog === 'lab' && idea && (
        <ChannelLabDialog
          {...props}
          idea={idea}
          currency={currency}
          lab={trial?.lab ?? progress.lab}
          initialChannel={trial?.channel}
          pending={!!progress.experiments?.some((e) => !e.result)}
          save={(lab) =>
            replace({
              ...session,
              plans: { ...plans, [idea.id]: { ...progress, lab } },
            })
          }
          experiment={(lab, channel) => {
            setTrial({ lab, channel })
            setDialog('trial')
          }}
        />
      )}
      {dialog === 'trial' && trial && idea && (
        <ExperimentEditor
          lang={lang}
          resources={resources}
          planCap={progress.cap}
          remembered={remembered}
          initial={channelExperiment(trial, lang, currency)}
          close={() => setDialog('lab')}
          save={(experiment, consent) => {
            const next = {
              ...progress,
              lab: trial.lab,
              cap:
                experiment.cap > progress.cap ? experiment.cap : progress.cap,
              experiments: [experiment, ...(progress.experiments ?? [])],
            }
            replace({ ...session, plans: { ...plans, [idea.id]: next } })
            remember(consent)
            go(true)
          }}
        />
      )}
      {(dialog === 'create' || dialog === 'restore') && (
        <BackupDialog
          {...props}
          mode={dialog}
          session={session}
          selected={selected}
          remembered={remembered}
          restore={({ session, selected }) => {
            replace(session)
            setSelected(selected)
            go(false)
          }}
        />
      )}
      {dialog === 'export' && (
        <Modal {...props} title={t('export')}>
          <div className="sheetBody stack backupMenu">
            <p>{t('exportHint')}</p>
            <button
              className="btn"
              onClick={() => download(session, lang, result, 'txt')}
            >
              <FileText />
              {t('report')} · TXT
            </button>
            <button
              className="btn"
              onClick={() => download(session, lang, result, 'json')}
            >
              <DownloadSimple />
              {t('data')} · JSON
            </button>
            <div className="backupLinks">
              {createButton}
              {restoreButton}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
