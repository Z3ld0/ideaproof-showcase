import assert from 'node:assert/strict'
import { readFile, mkdir, readdir } from 'node:fs/promises'
import { createServer } from 'node:https'
import { createServer as loopback } from 'node:http'
import { X509Certificate, createHash } from 'node:crypto'
import { extname } from 'node:path'
import { generate } from 'selfsigned'
import { chromium, webkit, devices } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { guideQA } from './guide-qa.mjs'

const base = process.env.BASE_PATH || '/herramientas/ideaproof/'
const dir = 'output/playwright'
await mkdir(dir, { recursive: true })
const data = new Map()
for (const file of await readdir('dist', {
  recursive: true,
  withFileTypes: true,
})) {
  if (file.isDirectory()) continue
  const path = (file.parentPath + '/' + file.name).replaceAll('\\', '/')
  data.set(base + path.slice('dist/'.length), await readFile(path))
}
data.set(base, data.get(base + 'index.html'))
const mime = {
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}
const keys = await generate([{ name: 'commonName', value: 'localhost' }], {
  algorithm: 'sha256',
})
let revision = 0
const fingerprint = createHash('sha256')
  .update(
    new X509Certificate(keys.cert).publicKey.export({
      type: 'spki',
      format: 'der',
    }),
  )
  .digest('base64')
function serve(req, res) {
  let bytes = data.get(req.url)
  if (!bytes) {
    res.writeHead(404)
    res.end()
    return
  }
  if (req.url.endsWith('sw.js'))
    bytes = bytes
      .toString()
      .replace(/(const CACHE_NAME = "[^"]+)/, '$1-qa' + revision)
  if (req.url === base || req.url.endsWith('index.html'))
    bytes = bytes
      .toString()
      .replace(
        '<head>',
        '<head><meta name="qa-revision" content="' + revision + '">',
      )
  res.writeHead(200, {
    'Content-Type': mime[extname(req.url)] ?? 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
  })
  res.end(bytes)
}
const server = createServer({ key: keys.private, cert: keys.cert }, serve)
const local = loopback(serve)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
await new Promise((resolve) => local.listen(0, '127.0.0.1', resolve))
let url = 'https://127.0.0.1:' + server.address().port + base
const languageMap = {
  'en-CA': 'Update available',
  'es-MX': 'Actualización disponible',
  'fr-CA': 'Mise à jour disponible',
}
const locales = Object.keys(languageMap)
async function pick(page, l) {
  await page.locator('.language select').selectOption(l)
  await page.locator('html[lang="' + l + '"]').waitFor({ state: 'attached' })
  assert.ok(
    (await page.locator('#manifest').getAttribute('href')).endsWith(
      'manifest.' + l + '.webmanifest',
    ),
  )
  await signature(page)
}
async function signature(page) {
  const year = await page.evaluate(() => new Date().getFullYear())
  const footer = page.locator('.signature')
  assert.equal(
    await footer.innerText(),
    'Made by Yediel Cojuc · Z3ld0 · ' + year,
  )
  assert.equal(
    await footer.locator('a').getAttribute('href'),
    'https://www.ycojuc.dev/',
  )
  assert.ok(
    await footer.evaluate(
      (node) =>
        node.scrollWidth <= node.clientWidth &&
        node.getBoundingClientRect().right <= innerWidth,
    ),
  )
}
async function shot(page, file) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: dir + '/' + file + '.png',
    scale: 'css',
    fullPage: file === 'plan',
  })
}
async function checkA11y(page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  assert.deepEqual(
    results.violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ]),
    [],
  )
}
async function exercise(page) {
  const first = page.locator('.matrix-edit-button').first()
  const field = (name) => page.locator('dialog[open] [name="' + name + '"]')
  const save = () => page.locator('dialog[open] footer .primary').click()
  const close = () => page.locator('.sheet[open] header button').click()
  const currency = (code) => page.locator('[data-iso="' + code + '"]')
  const initial = await page.locator('.matrix-evidence-count').allTextContents()
  await page.locator('.matrix-rating-button').first().click()
  assert.deepEqual(
    await page
      .locator('.matrix-evidence-count')
      .allTextContents()
      .then((a) => a.sort()),
    initial.sort(),
  )
  await page.locator('.matrix-rating-button').nth(3).click()
  await page.locator('.matrix-weights-button').click()
  await page.locator('.matrix-weight-range').first().press('End')
  await page.locator('.matrix-button-primary').click()
  assert.ok(
    await page
      .locator('.matrix-weights-button')
      .evaluate((el) => el === document.activeElement),
  )
  await page.locator('nav button').last().click()
  await page.locator('.task').last().click()
  await page.locator('textarea').first().fill('QA-in-memory')
  await page.locator('[name=cap]').fill('20')
  await page.locator('nav button').first().click()
  await first.click()
  await field('name').fill('QA-private')
  await field('fixed').fill('1,000.00')
  await save()
  for (const [code, places] of [
    ['CAD', 2],
    ['USD', 2],
    ['MXN', 2],
    ['EUR', 2],
    ['JPY', 0],
    ['KWD', 3],
  ]) {
    if (code !== 'CAD') {
      await page.locator('button.tool').click()
      assert.deepEqual(
        await page
          .locator('[data-iso]')
          .evaluateAll((els) => els.slice(0, 4).map((el) => el.dataset.iso)),
        ['CAD', 'USD', 'MXN', 'EUR'],
      )
      await page.getByRole('searchbox').fill(code)
      await currency(code).click()
      await page.locator('.sheet .primary').click()
      assert.equal(await page.locator('.sheet [role=alert]').count(), 1)
      await field('rate').fill('1')
      await field('date').fill('2026-12-15')
      await field('source').fill('QA simulation')
      await page.locator('.sheet .primary').click()
    }
    for (const l of locales) {
      await pick(page, l)
      assert.equal(await page.locator('button.tool').textContent(), code)
      await first.click()
      const sep = l === 'fr-CA' ? ',' : '.'
      assert.equal(
        await field('price').inputValue(),
        places ? '500' + sep + '0'.repeat(places) : '500',
      )
      assert.equal(await field('quoteCurrency').inputValue(), 'CAD')
      assert.equal(await field('name').inputValue(), 'QA-private')
      const number = l === 'fr-CA' ? '1 000' : '1,000'
      await field('fixed').fill(
        number + (places ? sep + '0'.repeat(places) : ''),
      )
      await save()
      assert.equal(await page.locator('.sheet[open]').count(), 0)
      assert.match(await page.locator('.costs dd').last().textContent(), /^4 /)
    }
  }
  await page.locator('nav button').last().click()
  assert.equal(
    await page.locator('textarea').first().inputValue(),
    'QA-in-memory',
  )
  assert.equal(await page.locator('.task input').last().isChecked(), true)
  assert.equal(await page.locator('[name=cap]').inputValue(), '20,000')
  await page.locator('.actions .export').click()
  for (const ext of ['json', 'txt']) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page
        .locator('dialog button')
        .filter({ hasText: ext.toUpperCase() })
        .click(),
    ])
    const report = await readFile(await download.path(), 'utf8')
    assert.ok(
      report.includes('QA-in-memory') &&
        report.includes('QA-private') &&
        report.includes('KWD') &&
        report.includes('500.000'),
    )
    if (ext === 'json')
      assert.equal(JSON.parse(report).IdeaProof, 'Validateur d’idées de projet')
    await download.delete()
  }
  await close()
  const stores = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    cookies: document.cookie,
    db: await indexedDB.databases(),
    cache: await Promise.all(
      (await caches.keys()).map(async (k) =>
        (await (await caches.open(k)).keys()).map((r) => r.url),
      ),
    ),
  }))
  assert.deepEqual(stores.local, ['ideaproof.lang'])
  assert.deepEqual(stores.session, [])
  assert.deepEqual(stores.cookies, '')
  assert.deepEqual(stores.db, [])
  assert.ok(
    stores.cache
      .flat()
      .every(
        (s) =>
          s.startsWith(url) && !s.includes('?') && !s.includes('QA-private'),
      ),
  )
  await page.locator('nav button').first().click()
  await page.locator('.demo').click()
  await page.locator('.sheet footer .primary').click()
  assert.equal(await page.locator('.matrix-idea-row').count(), 0)
  await page.locator('.zero .primary').click()
  await field('name').fill('QA-only')
  await field('price').fill('12.34')
  await save()
  assert.equal(await field('price').getAttribute('aria-invalid'), 'true')
  await field('price').fill('12,345')
  await save()
  assert.equal(await page.locator('.matrix-idea-name').textContent(), 'QA-only')
  console.log(
    'Session: 6 currencies × 3 locales, weights/focus, validation, checklist, exports, privacy and reset OK',
  )
}

async function test(device, browserType, settings, locale) {
  const browser = await browserType.launch(
    browserType === chromium
      ? { args: ['--ignore-certificate-errors-spki-list=' + fingerprint] }
      : {},
  )
  const context = await browser.newContext({
    ...settings,
    locale,
    reducedMotion: 'reduce',
  })
  try {
    const errors = []
    const page = await context.newPage()
    page.on('pageerror', (e) => {
      console.error(device, e.message)
      errors.push(e.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log(device, msg.text())
    })
    context.on('request', (req) => {
      if (req.url().startsWith('http') && !req.url().startsWith(url))
        errors.push('external: ' + req.url())
    })
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.locator('.matrix-idea-name').first().waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), locale)
    assert.ok(await page.evaluate(() => isSecureContext))
    const sw = await page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration()
      return r?.scope
    })
    assert.equal(sw, url, device + ' SW')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    console.log(device, 'SW controls', url)
    for (const l of locales) {
      await pick(page, l)
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        device + ' overflow ' + l,
      )
    }
    await pick(page, locale)
    await shot(page, device)
    await page.locator('.bottom').scrollIntoViewIfNeeded()
    await page
      .locator('.bottom')
      .screenshot({ path: dir + '/footer-' + device + '.png', scale: 'css' })
    await page.evaluate(() => window.scrollTo(0, 0))
    if (device === 'desktop') {
      await checkA11y(page)
      const client = await context.newCDPSession(page)
      const install = await client.send('Page.getInstallabilityErrors')
      console.log('Chromium installability', JSON.stringify(install))
      assert.deepEqual(install.installabilityErrors, [])
      await page.locator('nav button').last().click()
      await shot(page, 'plan')
      await checkA11y(page)
      await page.locator('nav button').first().click()
      await exercise(page)
    } else {
      if (device === 'android') await checkA11y(page)
      await page.locator('.quick').click()
      await page.locator('.task').first().click()
      await page.locator('nav button').first().click()
      await page.locator('.bottom button').last().click()
      assert.match(await page.locator('.sheet').innerText(), /iPhone/)
      if (device === 'android') {
        await page.locator('.sheet header button').click()
        await page.evaluate(() => {
          const event = new Event('beforeinstallprompt', { cancelable: true })
          event.prompt = async () => {
            window.qaPrompt = true
          }
          event.userChoice = Promise.resolve({ outcome: 'accepted' })
          window.dispatchEvent(event)
        })
        await page.locator('.bottom button').last().click()
        await page.locator('.sheet .primary').click()
        assert.ok(await page.evaluate(() => window.qaPrompt))
      } else await page.locator('.sheet header button').click()
    }
    await page.evaluate(async () => {
      await caches.open('unrelated-site')
    })
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('.matrix-idea-name').first().waitFor()
    for (const l of locales) await pick(page, l)
    assert.ok(!(await page.locator('body').innerText()).includes('QA-only'))
    await pick(page, locale)
    if (device !== 'android') await guideQA(page, dir, device)
    await page.locator('nav button').last().click()
    assert.equal(await page.locator('.week').count(), 4)
    console.log(device, 'offline reload / locales / plan OK')
    await context.setOffline(false)
    await page.locator('.task').last().click()
    revision++
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await page.locator('.notice').waitFor()
    for (const lang of locales) {
      await pick(page, lang)
      assert.equal(
        await page.locator('.notice b').textContent(),
        languageMap[lang],
      )
    }
    assert.equal(await page.locator('.task input').last().isChecked(), true)
    await pick(page, locale)
    if (device === 'desktop') await shot(page, 'update')
    await Promise.all([
      page.waitForEvent('load'),
      page.locator('.notice .primary').click(),
    ])
    await page.locator('.matrix-idea-name').first().waitFor()
    assert.equal(
      await page.locator('[name=qa-revision]').getAttribute('content'),
      String(revision),
    )
    const cachesAfter = await page.evaluate(() => caches.keys())
    assert.ok(cachesAfter.includes('unrelated-site'))
    assert.equal(
      cachesAfter.filter((k) => k.startsWith('ideaproof-static-')).length,
      1,
    )
    const start = await page.evaluate(async () => {
      const manifest = await fetch(
        document.querySelector('#manifest').href,
      ).then((r) => r.json())
      return new URL(manifest.start_url, location.origin).href
    })
    assert.equal(start, url)
    assert.equal(await page.locator('html').getAttribute('lang'), locale)
    await page.close()
    await context.setOffline(true)
    const launched = await context.newPage()
    await launched.goto(start, { waitUntil: 'domcontentloaded' })
    await launched.locator('.matrix-idea-row').first().waitFor()
    assert.equal(await launched.locator('html').getAttribute('lang'), locale)
    console.log(device, 'new offline page at manifest start_url OK')
    const year = await launched.evaluate(() => new Date().getFullYear())
    for (const date of [
      new Date(year, 11, 31, 12),
      new Date(year + 1, 0, 1, 12),
    ]) {
      await launched.clock.setFixedTime(date)
      await launched.reload({ waitUntil: 'domcontentloaded' })
      await launched.locator('.signature').waitFor()
      await signature(launched)
      assert.match(
        await launched.locator('.signature').innerText(),
        new RegExp(date.getFullYear() + '$'),
      )
    }
    console.log(device, 'year rollover offline OK')
    assert.deepEqual(errors, [])
    console.log(
      device,
      'update prompt × 3 locales, explicit reload and new version OK',
    )
  } finally {
    await context.close()
    await browser.close()
  }
}
try {
  await test(
    'desktop',
    chromium,
    { viewport: { width: 1440, height: 1000 } },
    'es-MX',
  )
  await test('android', chromium, devices['Pixel 7'], 'en-CA')
  url = 'http://127.0.0.1:' + local.address().port + base
  await test('iphone', webkit, devices['iPhone 13'], 'fr-CA')
} finally {
  for (const s of [server, local]) {
    s.closeAllConnections()
    s.close()
  }
}
