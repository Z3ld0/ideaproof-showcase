import { useRef, useState, useEffect, type FormEvent } from 'react'
import {
  FileLock,
  LockKey,
  DownloadSimple,
  FolderOpen,
  WarningCircle,
} from '@phosphor-icons/react'
import { Modal } from './Forms'
import { translate } from './i18n'
import { backupCopy } from './backupCopy'
import {
  defaultSelection,
  makeBackup,
  previewBackup,
  sections,
  type RestorePreview,
  type Selection,
} from './backup'
import { BackupError } from './backupCrypto'
import { downloadFile } from './export'
import type { Lang } from './model'
import type { Session } from './session'
import './backup.css'

type Props = {
  lang: Lang
  session: Session
  selected: string
  remembered: boolean
  mode: 'create' | 'restore'
  close: () => void
  restore: (preview: RestorePreview) => void
}

function change(list: string[], id: string) {
  return list.includes(id) ? list.filter((k) => k !== id) : [...list, id]
}

function ChooseData({
  lang,
  session,
  value,
  update,
}: {
  lang: Lang
  session: Session
  value: Selection
  update: (value: Selection) => void
}) {
  const x = backupCopy(lang)
  const experiments = session.ideas
    .filter((i) => value.ideaIds.includes(i.id))
    .flatMap(
      (i) =>
        session.plans[i.id]?.experiments?.map((e) => ({ idea: i.name, e })) ??
        [],
    )
  return (
    <>
      <fieldset>
        <legend>{x('ideas')}</legend>
        <div className="backupChoices">
          {session.ideas.map((i) => (
            <label className="backupChoice" key={i.id}>
              <input
                type="checkbox"
                name="backupIdea"
                value={i.id}
                checked={value.ideaIds.includes(i.id)}
                onChange={() =>
                  update({ ...value, ideaIds: change(value.ideaIds, i.id) })
                }
              />
              {i.name}
            </label>
          ))}
        </div>
        <p className="hint">{x('resources')}</p>
      </fieldset>
      <fieldset>
        <legend>{x('include')}</legend>
        {sections.map((key) => (
          <label key={key} className="backupChoice">
            <input
              type="checkbox"
              name={key}
              checked={value[key]}
              onChange={() => update({ ...value, [key]: !value[key] })}
            />
            {x(key)}
          </label>
        ))}
      </fieldset>
      {!!experiments.length && (
        <fieldset>
          <legend>{x('experiments')}</legend>
          {experiments.map(({ idea, e }) => (
            <label key={e.id} className="backupChoice">
              <input
                type="checkbox"
                name="backupExperiment"
                value={e.id}
                checked={value.experimentIds.includes(e.id)}
                onChange={() =>
                  update({
                    ...value,
                    experimentIds: change(value.experimentIds, e.id),
                  })
                }
              />
              <span>
                {e.action}
                <small>
                  {idea} · {e.date} · {x(e.result ? 'completed' : 'pending')}
                </small>
              </span>
            </label>
          ))}
          <p className="hint">{x('testHint')}</p>
        </fieldset>
      )}
    </>
  )
}

function Preview({
  lang,
  preview,
  remembered,
}: {
  lang: Lang
  preview: RestorePreview
  remembered: boolean
}) {
  const x = backupCopy(lang),
    t = translate(lang)
  const { session, includes, created } = preview
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
    heading.current?.closest('dialog')?.scrollTo(0, 0)
  }, [])
  return (
    <div className="sheetBody backupReview" data-restore-preview>
      <h3 tabIndex={-1} ref={heading}>
        <FileLock weight="duotone" />
        IdeaProof · {session.resources.currency}
      </h3>
      <p className="hint">
        {new Intl.DateTimeFormat(lang, {
          dateStyle: 'long',
          timeStyle: 'short',
        }).format(new Date(created))}
        {session.demo ? ' · ' + t('example') : ''}
      </p>
      <div className="backupContents">
        {session.ideas.map((i) => {
          const p = session.plans[i.id],
            experiments = p?.experiments ?? []
          return (
            <section key={i.id}>
              <h4>{i.name}</h4>
              <p className="hint">
                {p?.lab ? x('lab') + ' · ' : ''}
                {x('experiments')} · {experiments.length}
              </p>
              {experiments.map((e) => (
                <p key={e.id}>
                  {e.action}{' '}
                  <small>
                    · {e.date} · {x(e.result ? 'completed' : 'pending')}
                  </small>
                </p>
              ))}
            </section>
          )
        })}
      </div>
      <dl>
        {sections.map((key) => (
          <div key={key}>
            <dt>{x(key)}</dt>
            <dd>
              {x(
                includes[key] &&
                  (key !== 'lab' ||
                    Object.values(session.plans).some((p) => p.lab))
                  ? 'included'
                  : 'notIncluded',
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="hint">{x('resources')}</p>
      <div className="backupWarning">
        <WarningCircle />
        <div>
          <p>{x('warning')}</p>
          <p>{x(remembered ? 'saved' : 'memory')}</p>
        </div>
      </div>
    </div>
  )
}

export function BackupDialog({
  lang,
  session,
  selected,
  mode,
  close,
  restore,
  remembered,
}: Props) {
  const x = backupCopy(lang),
    t = translate(lang),
    creating = mode === 'create'
  const [selection, update] = useState(() => defaultSelection(session))
  const [preview, setPreview] = useState<RestorePreview>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const cancelled = useRef(false)
  const message = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (error) message.current?.focus()
  }, [error])
  useEffect(
    () => () => {
      cancelled.current = true
    },
    [],
  )
  function cancel() {
    cancelled.current = true
    close()
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || cancelled.current) return
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    const input = form.get('file')
    if (creating && !selection.ideaIds.length) return setError(x('select'))
    if (!creating && (!(input instanceof File) || !input.name))
      return setError(x('missingFile'))
    if (!password) return setError(x('passwordEmpty'))
    if (creating && password !== form.get('repeat'))
      return setError(x('mismatch'))
    setBusy(true)
    setError('')
    try {
      if (creating) {
        const bytes = await makeBackup(
          session,
          lang,
          selected,
          selection,
          password,
        )
        if (cancelled.current) return
        downloadFile(bytes, 'application/octet-stream', 'IdeaProof.ideaproof')
        close()
      } else if (input instanceof File) {
        const bytes = new Uint8Array(await input.arrayBuffer())
        if (cancelled.current) return
        const data = await previewBackup(bytes, password, lang)
        if (!cancelled.current) setPreview(data)
      }
    } catch (e) {
      if (cancelled.current) return
      setError(
        e instanceof BackupError
          ? x(e.code === 'password' ? 'passwordEmpty' : e.code)
          : x(creating ? 'error' : 'damaged'),
      )
    } finally {
      if (!cancelled.current) setBusy(false)
    }
  }
  const cancelButton = (
    <button type="button" className="btn" onClick={cancel}>
      {t('cancel')}
    </button>
  )
  return (
    <Modal
      lang={lang}
      title={x(preview ? 'previewTitle' : mode)}
      close={cancel}
      wide={creating || !!preview}
    >
      {preview ? (
        <div className="backupPanel">
          <Preview lang={lang} preview={preview} remembered={remembered} />
          <footer>
            {cancelButton}
            <button
              type="button"
              className="btn primary"
              data-confirm-restore
              onClick={() => restore(preview)}
            >
              {x('confirm')}
            </button>
          </footer>
        </div>
      ) : (
        <form
          className="backupPanel"
          onSubmit={submit}
          onInput={() => setError('')}
          noValidate
          autoComplete="off"
        >
          <div className="sheetBody stack" inert={busy}>
            {creating ? (
              <ChooseData
                lang={lang}
                session={session}
                value={selection}
                update={update}
              />
            ) : (
              <>
                <p>{x('private')}</p>
                <label className="backupFile">
                  <FolderOpen weight="duotone" />
                  <span>
                    {x('file')}
                    {name && <small>{name}</small>}
                  </span>
                  <input
                    type="file"
                    name="file"
                    accept=".ideaproof,application/octet-stream"
                    onChange={(e) => {
                      setName(e.target.files?.[0]?.name ?? '')
                      setError('')
                    }}
                    required
                  />
                </label>
              </>
            )}
            <div className={creating ? 'fields' : ''}>
              <label className="field">
                {x('password')}
                <input
                  type="password"
                  autoComplete="new-password"
                  name="password"
                  required
                />
              </label>
              {creating && (
                <label className="field">
                  {x('repeat')}
                  <input
                    type="password"
                    autoComplete="new-password"
                    name="repeat"
                    required
                  />
                </label>
              )}
            </div>
            {creating && <p className="hint">{x('noReset')}</p>}
            {error && (
              <p role="alert" tabIndex={-1} ref={message} className="error">
                {error}
              </p>
            )}
          </div>
          <footer>
            {cancelButton}
            <button type="submit" className="btn primary" disabled={busy}>
              {creating ? <DownloadSimple /> : <LockKey />}
              <span aria-live="polite">
                {x(busy ? 'working' : creating ? 'download' : 'preview')}
              </span>
            </button>
          </footer>
        </form>
      )}
    </Modal>
  )
}
