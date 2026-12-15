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
const locales = ['es-MX', 'en-CA', 'fr-CA']
const password = 'Cuaderno de café · さくら · 42'
const marker = 'Prueba de integridad'
const sessionKey = 'ideaproof.session.v1'

async function exercise(device, browserType, profile, lang) {
  const browser = await browserType.launch()
  const context = await browser.newContext({
    ...profile,
    locale: lang,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage(),
    errors = [],
    downloads = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('download', (d) => downloads.push(d.suggestedFilename()))
  context.on('request', (req) => {
    if (/^https?:/.test(req.url()) && !req.url().startsWith(url))
      errors.push(req.url())
  })
  const loc = (s) => page.locator(s),
    dialog = loc('dialog[open]')
  const field = (k) => dialog.locator('[name="' + k + '"]')
  const submit = () => dialog.locator('footer .primary').click()
  const close = () => dialog.locator('header button').click()
  const openLab = () => loc('.lab-entry').click()
  const card = (k) =>
    dialog.locator('[data-testid="channel-lab-card"][data-channel="' + k + '"]')
  const choose = (k) =>
    dialog
      .locator('[data-testid="channel-lab-select"][data-channel="' + k + '"]')
      .click()
  const input = (k) => dialog.locator('input[data-field="' + k + '"]')
  const prepare = dialog.getByTestId('channel-lab-prepare-experiment')
  const plan = () => loc('nav button').last().click()
  const matrix = () => loc('nav button').first().click()
  const state = () => page.evaluate((k) => localStorage.getItem(k), sessionKey)
  const keyboard = async (el) => {
    await el.focus()
    await el.press('Enter')
  }
  const values = () => loc('.matrix-idea-row').allTextContents()
  const normal = (amount) =>
    new Intl.NumberFormat(lang, {
      style: 'currency',
      currency: 'CAD',
      currencyDisplay: 'code',
    })
      .format(amount)
      .replace(/\s/g, '')
  async function shot(key) {
    await page.evaluate(() => document.fonts.ready)
    const overflow = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          'dialog[open],.backupPanel,.channel-lab-dialog,.channel-comparison-card,.channel-lab-actions',
        ),
      ]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => [
          el.tagName,
          el.className,
          el.scrollWidth,
          el.clientWidth,
        ]),
    )
    assert.deepEqual(
      overflow,
      [],
      device + ' ' + key + ' horizontal overflow ' + JSON.stringify(overflow),
    )
    await page.screenshot({
      path: dir + '/lab-' + device + '-' + key + '.png',
      scale: 'css',
    })
  }
  async function axe() {
    if (device !== 'desktop') return
    const result = await new AxeBuilder({ page })
      .include('dialog[open]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    assert.deepEqual(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
      [],
    )
  }
  async function setFields(fields) {
    for (const [k, value] of Object.entries(fields))
      await input(k).fill(
        String(value).replace('.', lang === 'fr-CA' ? ',' : '.'),
      )
  }
  async function selectFile(bytes, pass) {
    await field('file').setInputFiles({
      name: 'IdeaProof.ideaproof',
      mimeType: 'application/octet-stream',
      buffer: bytes,
    })
    await field('password').fill(pass)
  }
  async function restoreFromMenu() {
    await loc('.more').click()
    await dialog.locator('.backup-restore').click()
  }
  try {
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await loc('.matrix-idea-picker').first().waitFor()
    const baseline = await values()
    const idea = await loc('.matrix-idea-name').first().textContent()
    await keyboard(loc('.lab-entry'))
    assert.equal(await dialog.getByTestId('channel-lab-card').count(), 3)
    assert.ok(await prepare.isDisabled())
    await setFields({
      volume: 10,
      flatFee: 0,
      feePercent: 0,
      shipping: 0,
      hours: 8,
    })
    assert.ok(await prepare.isEnabled())
    await choose('marketplace')
    await setFields({
      volume: 10,
      flatFee: 10,
      feePercent: 101,
      shipping: 20,
      hours: 8,
    })
    assert.equal(await input('feePercent').getAttribute('aria-invalid'), 'true')
    await setFields({ feePercent: 10 })
    await choose('wholesale')
    await setFields({
      price: 200,
      volume: 10,
      flatFee: 10,
      feePercent: 0,
      shipping: 0,
      hours: 8,
    })
    await choose('marketplace')
    assert.ok(await prepare.isEnabled())
    for (const [channel, contribution, perHour] of [
      ['direct', 300, 250],
      ['marketplace', 220, 150],
      ['wholesale', -10, -137.5],
    ]) {
      const body = (await card(channel).innerText()).replace(/\s/g, '')
      assert.ok(
        body.includes(normal(contribution)),
        [channel, body, normal(contribution)].join(' · '),
      )
      assert.ok(
        body.includes(normal(perHour)),
        [channel, body, normal(perHour)].join(' · '),
      )
    }
    await dialog.evaluate((d) => (d.scrollTop = 0))
    await shot('comparison')
    const wrappedAmounts = await dialog
      .locator('.channel-metric strong')
      .evaluateAll((items) =>
        items
          .filter(
            (el) =>
              el.textContent.includes('CAD') &&
              el.offsetHeight > parseFloat(getComputedStyle(el).lineHeight) + 1,
          )
          .map((el) => el.textContent),
      )
    assert.deepEqual(wrappedAmounts, [])
    await axe()
    await input('shipping').evaluate((el) =>
      el.scrollIntoView({ block: 'center' }),
    )
    await shot('editor')
    await dialog.getByTestId('channel-lab-save').click()
    await dialog.waitFor({ state: 'detached' })
    assert.deepEqual(await values(), baseline)
    await loc('.matrix-idea-picker').nth(1).click()
    await openLab()
    assert.equal(await input('volume').inputValue(), '')
    await close()
    await loc('.matrix-idea-picker').first().click()
    for (const locale of locales) {
      await loc('.language select').selectOption(locale)
      await openLab()
      await choose('marketplace')
      assert.equal(
        await input('price').inputValue(),
        locale === 'fr-CA' ? '500,00' : '500.00',
      )
      assert.equal(await input('feePercent').inputValue(), '10')
      await close()
    }
    await loc('.language select').selectOption(lang)
    await plan()
    assert.equal(await loc('.expPending').count(), 0)
    await openLab()
    await choose('marketplace')
    await prepare.click()
    const action = await field('action').inputValue()
    assert.ok(action.includes('CAD'))
    assert.ok((await field('signal').inputValue()).includes('10'))
    await close()
    assert.equal(await input('feePercent').inputValue(), '10')
    assert.equal(await loc('.expPending').count(), 0)
    await prepare.click()
    await field('date').fill('2031-06-18')
    for (const [outcome, rule] of [
      ['met', 'go'],
      ['missed', 'stop'],
      ['unclear', 'pivot'],
    ])
      await field(outcome).selectOption(rule)
    assert.ok(!(await field('remember').isChecked()))
    if (device === 'android') await field('remember').check()
    await submit()
    await loc('.expPending').waitFor()
    assert.ok((await loc('.expPending').innerText()).includes(action))
    await openLab()
    await choose('marketplace')
    assert.ok(await prepare.isDisabled())
    await close()
    await matrix()
    assert.deepEqual(await values(), baseline)
    if (device !== 'android') assert.equal(await state(), null)
    console.log(
      device,
      lang,
      'offline, 3 channels, independent ideas, draft, no implicit matrix changes OK',
    )
    await loc('.actions .export').click()
    await dialog.locator('.backup-create').click()
    await field('backupIdea').nth(1).uncheck()
    await field('backupIdea').nth(2).uncheck()
    assert.ok(await field('backupExperiment').isChecked())
    await field('password').fill(password)
    await field('repeat').fill('different')
    await submit()
    await dialog.locator('[role=alert]').waitFor()
    assert.deepEqual(downloads, [])
    await field('repeat').fill(password)
    await dialog.evaluate((d) => (d.scrollTop = 0))
    await shot('backup')
    await axe()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      submit(),
    ])
    await dialog.waitFor({ state: 'detached' })
    const bytes = await readFile(await download.path())
    assert.deepEqual(downloads, ['IdeaProof.ideaproof'])
    assert.equal(bytes.subarray(0, 9).toString(), 'IDEAPROOF')
    for (const secret of [password, idea, action, 'marketplace'])
      assert.ok(!bytes.includes(Buffer.from(secret)))
    await download.delete()
    await loc('.matrix-edit-button').first().click()
    await field('name').fill(marker)
    await submit()
    await dialog.waitFor({ state: 'detached' })
    const changed = await values(),
      snapshot = await state()
    assert.ok(changed[0].includes(marker))
    if (device === 'android') assert.ok(snapshot.includes(marker))
    await restoreFromMenu()
    const damaged = Buffer.from(bytes)
    damaged[damaged.length - 1] ^= 1
    const foreign = Buffer.from(bytes)
    foreign[0] ^= 1
    const future = Buffer.from(bytes)
    future[9] += 1
    const messages = []
    for (const [file, pass] of [
      [bytes, 'wrong'],
      [damaged, password],
      [foreign, password],
      [future, password],
    ]) {
      await selectFile(file, pass)
      await submit()
      await dialog.locator('[role=alert]').waitFor()
      messages.push(await dialog.locator('[role=alert]').textContent())
      assert.equal(await loc('[data-confirm-restore]').count(), 0)
      assert.deepEqual(await values(), changed)
      assert.equal(await state(), snapshot)
    }
    assert.equal(messages[0], messages[1])
    assert.equal(new Set(messages).size, 3)
    await selectFile(bytes, password)
    await submit()
    const preview = loc('[data-restore-preview]')
    await preview.waitFor()
    assert.equal(await preview.locator('h4').count(), 1)
    assert.ok((await preview.innerText()).includes(idea))
    assert.ok((await preview.innerText()).includes(action))
    assert.deepEqual(await values(), changed)
    assert.equal(await state(), snapshot)
    await shot('preview')
    await axe()
    await dialog.locator('footer button').first().click()
    assert.deepEqual(await values(), changed)
    assert.equal(await state(), snapshot)
    if (device !== 'android') {
      await loc('.demo').click()
      await submit()
      await loc('.zero .backup-restore').click()
    } else await restoreFromMenu()
    await selectFile(bytes, password)
    await submit()
    await preview.waitFor()
    await loc('[data-confirm-restore]').click()
    await dialog.waitFor({ state: 'detached' })
    assert.equal(await loc('.matrix-idea-row').count(), 1)
    assert.equal(await loc('.matrix-idea-name').textContent(), idea)
    await openLab()
    await choose('marketplace')
    assert.equal(await input('feePercent').inputValue(), '10')
    assert.equal(
      await input('shipping').inputValue(),
      lang === 'fr-CA' ? '20,00' : '20.00',
    )
    await close()
    await plan()
    assert.ok((await loc('.expPending').innerText()).includes(action))
    assert.deepEqual(downloads, ['IdeaProof.ideaproof'])
    assert.equal(
      await page.evaluate(() =>
        JSON.stringify(localStorage).includes('さくら'),
      ),
      false,
    )
    if (device !== 'android') assert.equal(await state(), null)
    else {
      const saved = JSON.parse(await state()).session
      assert.equal(saved.ideas.length, 1)
      assert.equal(saved.ideas[0].name, idea)
      assert.equal(saved.ideas[0].evidence.sales, 0)
      assert.equal(
        saved.plans['sample-0'].lab.marketplace.shipping.minor,
        '2000',
      )
      await page.reload({ waitUntil: 'domcontentloaded' })
      await openLab()
      await choose('marketplace')
      assert.equal(await input('feePercent').inputValue(), '10')
    }
    assert.deepEqual(errors, [])
    console.log(
      device,
      lang,
      'encrypted archive, selection, wrong password, corruption, app/version, cancel, preview, confirm, persistence OK',
    )
  } catch (error) {
    await page.screenshot({
      path: dir + '/lab-' + device + '-error.png',
      scale: 'css',
    })
    console.error(
      device,
      errors,
      await loc('body')
        .innerText()
        .then((s) => s.slice(-520)),
    )
    throw error
  } finally {
    await browser.close()
  }
}
try {
  const runs = await Promise.allSettled([
    exercise(
      'desktop',
      chromium,
      { viewport: { width: 1440, height: 1000 } },
      'es-MX',
    ),
    exercise('android', chromium, devices['Pixel 7'], 'en-CA'),
    exercise(
      'iphone',
      webkit,
      { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } },
      'fr-CA',
    ),
  ])
  const failures = runs.filter((r) => r.status === 'rejected')
  if (failures.length)
    throw new AggregateError(
      failures.map((r) => r.reason),
      'Lab checks failed',
    )
} finally {
  await server.close()
}
