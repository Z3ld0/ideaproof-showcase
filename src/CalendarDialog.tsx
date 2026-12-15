import { useState, type FormEvent } from 'react'
import { DownloadSimple, GlobeHemisphereWest } from '@phosphor-icons/react'
import { Modal } from './Forms'
import { calendarFile, calendarZone } from './calendar'
import { experimentCopy } from './experimentCopy'
import { downloadFile } from './export'
import { translate } from './i18n'
import type { Lang } from './model'

export function CalendarDialog({
  lang,
  date,
  close,
}: {
  lang: Lang
  date: string
  close: () => void
}) {
  const t = translate(lang),
    x = experimentCopy(lang)
  const [alarm, setAlarm] = useState(false)
  const [error, setError] = useState('')
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const minutes = String(fields.get('minutes') ?? '').trim()
    if (
      alarm &&
      (!/^\d+$/.test(minutes) || !Number.isSafeInteger(Number(minutes)))
    ) {
      setError(x('badAlarm'))
      return
    }
    try {
      const file = calendarFile({
        lang,
        date: String(fields.get('date')),
        time: String(fields.get('time')),
        alarmMinutes: alarm ? Number(minutes) : null,
      })
      downloadFile(file, 'text/calendar;charset=utf-8', 'IdeaProof.ics')
      close()
    } catch {
      setError(x('badTime'))
    }
  }
  return (
    <Modal lang={lang} title={x('calendar')} close={close}>
      <form
        className="experimentForm"
        noValidate
        onSubmit={submit}
        autoComplete="off"
        onInput={() => setError('')}
      >
        <div className="sheetBody stack">
          <p>{x('privacy')}</p>
          <div className="fields">
            <label className="field">
              {x('day')}
              <input type="date" name="date" defaultValue={date} required />
            </label>
            <label className="field">
              {x('time')}
              <input type="time" name="time" required />
            </label>
          </div>
          <p className="inline">
            <GlobeHemisphereWest />
            {x('zone')} · {calendarZone()}
          </p>
          <label className="expCheck">
            <input
              type="checkbox"
              name="alarm"
              checked={alarm}
              onChange={(e) => setAlarm(e.target.checked)}
            />
            {x('alarm')}
          </label>
          {alarm && (
            <label className="field">
              {x('minutes')}
              <input
                inputMode="numeric"
                name="minutes"
                required
                defaultValue="0"
              />
            </label>
          )}
          <p className="hint">
            {x('import')} {x('independent')}
          </p>
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
        </div>
        <footer>
          <button type="button" className="btn" onClick={close}>
            {t('cancel')}
          </button>
          <button className="btn primary">
            <DownloadSimple />
            {x('download')}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
