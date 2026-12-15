import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium, webkit, devices } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { preview } from 'vite'

const dir = 'output/playwright'
await mkdir(dir, { recursive: true })
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
})
const url = server.resolvedUrls.local[0]
const examples = {
  'es-MX': [
    'Taller de cerámica',
    'Ofrecer una clase de prueba',
    'Alguien pregunta por la segunda clase',
    'Preguntaron por el siguiente sábado.',
    'Nadie respondió al mensaje.',
    'Guardar próximo experimento',
    'Seguir',
    'Cambiar',
    'Recordatorio de IdeaProof',
  ],
  'en-CA': [
    'Pottery studio',
    'Offer a trial class',
    'Someone asks about a second class',
    'They asked about next Saturday.',
    'No one replied to the message.',
    'Save next experiment',
    'Continue',
    'Change',
    'IdeaProof reminder',
  ],
  'fr-CA': [
    'Atelier de poterie',
    'Proposer un cours d’essai',
    'Une personne demande un deuxième cours',
    'On a demandé si le cours se donnait samedi.',
    'Personne n’a répondu au message.',
    'Enregistrer le prochain test',
    'Poursuivre',
    'Adapter',
    'Rappel IdeaProof',
  ],
}
async function exercise(device, browserType, profile, lang) {
  const [idea, action, signal, notes, unclear, create, go, pivot, title] =
    examples[lang]
  const browser = await browserType.launch()
  const context = await browser.newContext({
    ...profile,
    locale: lang,
    timezoneId: 'America/Toronto',
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  context.on('request', (req) => {
    if (/^https?:/.test(req.url()) && !req.url().startsWith(url))
      errors.push(req.url())
  })
  const loc = (s) => page.locator(s)
  const dialog = loc('dialog[open]')
  const field = (name) => dialog.locator('[name="' + name + '"]')
  const save = () => dialog.locator('footer .primary').click()
  const close = () => dialog.locator('header button').click()
  const plan = () => loc('nav button').last().click()
  const key = 'ideaproof.session.v1'
  const stored = () => page.evaluate((k) => localStorage.getItem(k), key)
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready)
    const overflow = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          'dialog[open],.experiments,.experimentForm,.expSummary',
        ),
      ]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className || el.tagName),
    )
    assert.deepEqual(
      overflow,
      [],
      device + ' ' + name + ' overflow ' + overflow.join(),
    )
    await page.screenshot({
      path: dir + '/experiment-' + device + '-' + name + '.png',
      scale: 'css',
    })
  }
  async function axe(selector) {
    if (device !== 'desktop') return
    const report = await new AxeBuilder({ page })
      .include(selector)
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    assert.deepEqual(
      report.violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
      [],
    )
  }
  async function file(button, ext) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button.click(),
    ])
    assert.ok(download.suggestedFilename().endsWith('.' + ext))
    const contents = await readFile(await download.path(), 'utf8')
    await download.delete()
    return contents
  }
  async function fillEditor() {
    await field('action').fill(action)
    await field('date').fill('2030-07-11')
    await field('signal').fill(signal)
    await field('met').selectOption('go')
    await field('missed').selectOption('stop')
    await field('unclear').selectOption('pivot')
  }
  try {
    await page.addInitScript(() => {
      window.notificationRequests = 0
      if (window.Notification)
        Notification.requestPermission = () => {
          window.notificationRequests++
          return Promise.resolve('denied')
        }
    })
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
      localStorage.setItem('another-app.lang', 'untouched')
    })
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await loc('.demo').waitFor()
    assert.equal(await loc('html').getAttribute('lang'), lang)
    await loc('.language select').selectOption(lang)
    await loc('.demo').click()
    await save()
    await loc('.zero').waitFor()
    assert.ok(await loc('nav button').last().isDisabled())
    await loc('.zero .primary').click()
    await field('name').fill(idea)
    await save()
    await loc('.resource').click()
    await field('budget').fill('247')
    await field('hours').fill('6')
    await save()
    await plan()
    await shot('empty')
    const start = page.getByRole('button', { name: create, exact: true })
    await start.focus()
    await start.press('Enter')
    await save()
    await dialog.locator('[role=alert]').waitFor()
    await fillEditor()
    await field('cap').fill('248')
    await save()
    assert.equal(await field('cap').getAttribute('aria-invalid'), 'true')
    assert.ok((await dialog.locator('[role=alert]').textContent()).length > 0)
    await field('cap').fill(lang === 'fr-CA' ? '12,50' : '12.50')
    await save()
    await dialog.locator('[role=alert]').waitFor()
    await field('raise').check()
    assert.equal(await field('remember').isChecked(), false)
    await dialog.evaluate((el) => (el.scrollTop = 0))
    await shot('editor')
    await axe('dialog')
    await save()
    await loc('.expPending').waitFor()
    assert.equal(await stored(), null)
    assert.equal(
      await loc('.goals [name=cap]').inputValue(),
      lang === 'fr-CA' ? '12,50' : '12.50',
    )
    await loc('.expControls button').first().click()
    await field('signal').fill(signal + ' ?')
    await save()
    assert.ok((await loc('.expPending').innerText()).includes(signal + ' ?'))
    await loc('.expControls button').first().click()
    await field('signal').fill(signal)
    await field('remember').check()
    await save()
    await loc('.expSaved').waitFor()
    assert.ok((await stored()).includes(action))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await plan()
    assert.ok((await loc('.expPending').innerText()).includes(signal))
    await shot('pending')
    for (const alarm of [false, true]) {
      await loc('.expButtons .btn').last().click()
      await save()
      await dialog.locator('[role=alert]').waitFor()
      assert.equal(await field('date').inputValue(), '2030-07-11')
      assert.ok((await dialog.innerText()).includes('America/Toronto'))
      await field('time').fill('09:30')
      assert.ok(!(await field('alarm').isChecked()))
      if (alarm) {
        await field('alarm').check()
        await field('minutes').fill('-1')
        await save()
        await dialog.locator('[role=alert]').waitFor()
        await field('minutes').fill('25')
        await field('time').fill('10:30')
        await field('date').fill('2030-07-12')
        await dialog.locator('header h2').click()
        await shot('calendar')
        await axe('dialog')
      }
      const ics = await file(dialog.locator('footer .primary'), 'ics')
      assert.ok(ics.includes('SUMMARY:' + title + '\r\n'))
      assert.ok(
        ics.includes('URL:https://www.ycojuc.dev/herramientas/ideaproof/\r\n'),
      )
      assert.ok(
        ics.includes(
          alarm ? 'DTSTART:20300712T143000Z' : 'DTSTART:20300711T133000Z',
        ),
      )
      assert.equal(ics.includes('VALARM'), alarm)
      if (alarm) assert.ok(ics.includes('TRIGGER:-PT25M'))
      for (const value of [
        idea,
        action,
        signal,
        notes,
        'CAD',
        '12.50',
        '12,50',
        '247.00',
      ])
        assert.ok(!ics.includes(value))
    }
    console.log(
      device,
      lang,
      'offline, blank, budget, consent, edit, restore and private calendar OK',
    )

    await loc('.expButtons .primary').click()
    await save()
    await dialog.locator('[role=alert]').first().waitFor()
    await dialog.locator('[name=outcome][value=met]').check()
    await field('notes').fill(notes)
    assert.equal(await dialog.locator('[data-criterion]').count(), 0)
    await field('interviews').fill('1')
    await dialog.locator('input[data-criterion=demand]').check()
    assert.equal(await dialog.locator('.matrix-criterion-card').count(), 1)
    await dialog.locator('.matrix-rating-button').nth(3).click()
    const preview = dialog.locator('[data-testid=experiment-review-preview]')
    await preview.waitFor()
    assert.ok((await preview.innerText()).includes(go))
    await axe('dialog')
    await shot('review')
    await save()
    const history = loc('.expHistory article')
    await history.waitFor()
    await history.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot('result')
    await axe('.experiments')
    const session = JSON.parse(await stored()).session
    const id = session.ideas[0].id
    const complete = session.plans[id].experiments[0]
    assert.deepEqual(complete.result.before, {
      score: null,
      coverage: 0,
      tied: false,
    })
    assert.deepEqual(complete.result.after, {
      score: 80,
      coverage: 1,
      tied: false,
    })
    assert.equal(complete.result.decision, 'go')
    assert.deepEqual(complete.result.ratings, { demand: 4 })
    assert.equal(session.ideas[0].evidence.sales, 0)
    assert.equal(session.ideas[0].evidence.interviews, 1)
    await start.click()
    await fillEditor()
    await save()
    await loc('.expButtons .primary').click()
    await dialog.locator('[name=outcome][value=met]').check()
    await field('sales').fill('1')
    await dialog.locator('input[data-criterion=demand]').check()
    await dialog.locator('.matrix-rating-button').nth(4).click()
    await dialog.locator('[name=outcome][value=unclear]').check()
    await field('notes').fill(unclear)
    assert.equal(await dialog.locator('.matrix-criterion-card').count(), 0)
    await save()
    await dialog.waitFor({ state: 'hidden' })
    assert.ok((await history.innerText()).includes(pivot))
    const second = JSON.parse(await stored()).session
    assert.deepEqual(second.ideas, session.ideas)
    const latest = second.plans[id].experiments[0].result
    assert.deepEqual(latest.before, latest.after)
    assert.equal(latest.decision, 'pivot')
    assert.equal(latest.evidence.sales, 0)
    for (const locale of Object.keys(examples)) {
      await loc('.language select').selectOption(locale)
      assert.ok((await history.innerText()).includes(examples[locale][7]))
      assert.ok((await history.innerText()).includes(unclear))
    }
    await loc('.language select').selectOption(lang)
    await loc('.actions .export').click()
    for (const ext of ['json', 'txt']) {
      const report = await file(
        dialog.locator('button').filter({ hasText: ext.toUpperCase() }),
        ext,
      )
      if (ext === 'json') JSON.parse(report)
      for (const value of [
        idea,
        action,
        signal,
        notes,
        unclear,
        pivot,
        go,
        '12.50',
        'CAD',
      ])
        assert.ok(report.includes(value), value)
    }
    await close()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await plan()
    assert.ok((await history.innerText()).includes(unclear))
    await history.locator('.expControls .icon').click()
    await save()
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(!(await stored()).includes(unclear))
    assert.ok((await stored()).includes(notes))
    await loc('button.more').click()
    await loc('[data-clear-log]').click()
    await save()
    await loc('.expHistory').waitFor({ state: 'detached' })
    const cleared = JSON.parse(await stored()).session
    assert.deepEqual(cleared.ideas, session.ideas)
    assert.deepEqual(cleared.plans[id].experiments, [])
    assert.ok(!(await stored()).includes(action))
    await loc('button.more').click()
    await loc('[data-forget-session]').click()
    await save()
    assert.equal(await stored(), null)
    assert.equal(await loc('.plan .row select').inputValue(), id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await loc('.demo').waitFor()
    assert.ok(!(await loc('body').innerText()).includes(idea))
    assert.equal(
      await page.evaluate(() => localStorage.getItem('another-app.lang')),
      'untouched',
    )
    assert.equal(
      await page.evaluate(() => localStorage.getItem('ideaproof.lang')),
      lang,
    )
    assert.equal(await page.evaluate(() => window.notificationRequests), 0)
    assert.deepEqual(errors, [])
    console.log(
      device,
      lang,
      'selective review, outcome, no inflated confidence, exports and erasure OK',
    )
  } catch (error) {
    await page.screenshot({
      path: dir + '/experiment-' + device + '-error.png',
      scale: 'css',
    })
    console.error(
      device,
      await loc('body')
        .innerText()
        .then((s) => s.slice(-580)),
      errors,
    )
    throw error
  } finally {
    await browser.close()
  }
}
try {
  const profiles = [
    ['desktop', chromium, { viewport: { width: 1440, height: 1000 } }, 'es-MX'],
    [
      'iphone',
      webkit,
      { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } },
      'fr-CA',
    ],
    ['android', chromium, devices['Pixel 7'], 'en-CA'],
  ]
  const runs = await Promise.allSettled(
    profiles.map((args) => exercise(...args)),
  )
  const failures = runs.filter((r) => r.status === 'rejected')
  if (failures.length)
    throw new AggregateError(
      failures.map((r) => r.reason),
      'Experiment checks failed',
    )
} finally {
  await server.close()
}
