import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const LANGUAGES = ['en-CA', 'es-MX', 'fr-CA']
const STEPS = [1, 2, 3, 4]

function guideDialog(page) {
  return page.locator('dialog.guide[open]')
}

function guideStep(dialog, number) {
  return dialog.locator(`.guide-main[data-step="${number}"]`)
}

function guideAction(dialog, action) {
  return dialog.locator(`[data-guide-${action}]`)
}

async function assertFocusInside(dialog) {
  assert.equal(
    await dialog.evaluate((element) =>
      element.contains(document.activeElement),
    ),
    true,
    'Keyboard focus must stay inside the open guide dialog.',
  )
}

async function assertReducedMotion(page, dialog) {
  assert.equal(
    await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
    true,
    'The test page must keep reduced motion emulated.',
  )
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      }),
  )
  assert.equal(
    await dialog.evaluate((element) =>
      element
        .getAnimations({ subtree: true })
        .some((animation) => animation.playState === 'running'),
    ),
    false,
    'The guide must not run animations when reduced motion is requested.',
  )
}

async function assertNoCoveredButtons(page, dialog) {
  const buttons = dialog.locator('button:visible')
  for (let index = 0; index < (await buttons.count()); index += 1) {
    const button = buttons.nth(index)
    await button.scrollIntoViewIfNeeded()
    const uncovered = await button.evaluate((element) => {
      const bounds = element.getBoundingClientRect()
      if (
        bounds.width === 0 ||
        bounds.height === 0 ||
        bounds.left < 0 ||
        bounds.top < 0 ||
        bounds.right > window.innerWidth ||
        bounds.bottom > window.innerHeight
      ) {
        return false
      }
      const target = document.elementFromPoint(
        bounds.left + bounds.width / 2,
        bounds.top + bounds.height / 2,
      )
      return target === element || element.contains(target)
    })
    assert.equal(
      uncovered,
      true,
      'A visible guide button is outside the viewport or covered.',
    )
  }
  await assertMobileWidths(page)
}

async function assertMobileWidths(page) {
  const widths = await page.evaluate(() => {
    const dialog = document.querySelector('dialog.guide[open]')
    return {
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      dialogClient: dialog?.clientWidth ?? 0,
      dialogScroll: dialog?.scrollWidth ?? 0,
    }
  })
  assert(
    widths.viewport > 0,
    'The mobile viewport must have a measurable width.',
  )
  assert(
    widths.document <= widths.viewport,
    'The page has horizontal overflow on iPhone.',
  )
  assert(
    widths.body <= widths.viewport,
    'The page body has horizontal overflow on iPhone.',
  )
  assert(
    widths.dialogClient > 0,
    'The guide dialog must have a measurable width on iPhone.',
  )
  assert(
    widths.dialogScroll <= widths.dialogClient,
    'The guide dialog has horizontal overflow on iPhone.',
  )
}

async function assertStep(page, number, device) {
  const dialog = guideDialog(page)
  await dialog.waitFor({ state: 'visible' })
  for (const candidate of STEPS) {
    assert.equal(
      await guideStep(dialog, candidate).isVisible(),
      candidate === number,
      `Only guide step ${number} should be visible.`,
    )
  }
  await assertFocusInside(dialog)
  await assertReducedMotion(page, dialog)
  if (device === 'iphone') await assertNoCoveredButtons(page, dialog)
  return guideStep(dialog, number)
}

async function assertGuideClosed(page) {
  await guideDialog(page).waitFor({ state: 'hidden' })
}

async function assertFocusReturned(trigger) {
  assert.equal(
    await trigger.evaluate((element) => document.activeElement === element),
    true,
    'Closing the guide must return focus to the control that opened it.',
  )
}

async function testKeyboardTrap(page, dialog) {
  const focusable = dialog.locator(
    'button:not([disabled]):visible, a[href]:visible, input:not([disabled]):visible, select:not([disabled]):visible, textarea:not([disabled]):visible, [tabindex]:not([tabindex="-1"]):visible',
  )
  assert(
    (await focusable.count()) > 0,
    'The guide needs keyboard-focusable controls.',
  )

  await focusable.last().focus()
  await page.keyboard.press('Tab')
  await assertFocusInside(dialog)
  await page.keyboard.press('Shift+Tab')
  await assertFocusInside(dialog)
}

async function testLanguages(dialog, expectedStep) {
  const language = dialog.locator('select')
  assert.equal(
    await language.count(),
    1,
    'The guide must expose one language selector.',
  )
  const originalLanguage = await language.inputValue()
  const options = await language
    .locator('option')
    .evaluateAll((nodes) => nodes.map((option) => option.value))
  for (const locale of LANGUAGES) {
    assert(
      options.includes(locale),
      `The guide language selector is missing ${locale}.`,
    )
    await language.selectOption(locale)
    assert.equal(
      await language.inputValue(),
      locale,
      `The guide did not select ${locale}.`,
    )
    assert.equal(
      await guideStep(dialog, expectedStep).isVisible(),
      true,
      'Changing language must preserve the guide step.',
    )
    await assertFocusInside(dialog)
  }
  await language.selectOption(originalLanguage)
  assert.equal(
    await language.inputValue(),
    originalLanguage,
    'Language checks must restore the prior preference.',
  )
  assert.equal(
    await guideStep(dialog, expectedStep).isVisible(),
    true,
    'Restoring the language must preserve the guide step.',
  )
}

async function startGuide(page, device) {
  if (device === 'desktop') {
    const help = page.locator('.help').first()
    assert.equal(
      await help.isVisible(),
      true,
      'Desktop must expose the Help control.',
    )
    await help.click()
    const replay = page.locator('[data-guide-replay]')
    await replay.waitFor({ state: 'visible' })
    await replay.click()
  } else {
    const entry = page.locator('[data-guide-start]').first()
    await entry.waitFor({ state: 'visible' })
    await entry.click()
  }
  await guideDialog(page).waitFor({ state: 'visible' })
}

async function advanceToStepFour(page, device) {
  const dialog = guideDialog(page)
  await assertStep(page, 1, device)
  await guideAction(dialog, 'next').click()
  const second = await assertStep(page, 2, device)
  await dialog.locator('[data-increase]').click()
  assert.match(
    (await second.locator('.matrix-evidence-count').innerText()).replace(
      /\s/g,
      '',
    ),
    /2\/4/,
  )
  await guideAction(dialog, 'next').click()
  const third = await assertStep(page, 3, device)
  await testLanguages(dialog, 3)
  await third.locator('.feature .primary').click()
  return assertStep(page, 4, device)
}

async function advanceFromStepTwo(page, device) {
  const dialog = guideDialog(page)
  const second = await assertStep(page, 2, device)
  await dialog.locator('[data-increase]').click()
  assert.match(
    (await second.locator('.matrix-evidence-count').innerText()).replace(
      /\s/g,
      '',
    ),
    /2\/4/,
  )
  await guideAction(dialog, 'next').click()
  return assertStep(page, 3, device)
}

export async function guideQA(page, dir, device) {
  assert(
    ['desktop', 'iphone'].includes(device),
    'device must be desktop or iphone.',
  )
  await mkdir(dir, { recursive: true })

  assert.equal(
    await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
    true,
    'The QA context must emulate reduced motion before guideQA starts.',
  )
  if (device === 'iphone') {
    assert.equal(
      await page.evaluate(() => window.innerWidth),
      390,
      'The iPhone viewport must be 390 px wide.',
    )
  }

  const editButton = page.locator('.matrix-edit-button').first()
  await editButton.waitFor({ state: 'visible' })
  await editButton.click()
  const ideaName = page.locator('dialog[open] [name="name"]')
  await ideaName.waitFor({ state: 'visible' })
  const preservedName =
    device === 'desktop' ? 'Taller de café' : 'Atelier de café'
  await ideaName.fill(preservedName)
  await page.locator('dialog[open] footer .primary').click()
  await ideaName.waitFor({ state: 'hidden' })

  const entry = page.locator('[data-guide-start]').first()
  await entry.waitFor({ state: 'visible' })
  await entry.focus()
  await page.keyboard.press('Enter')
  const openedDialog = guideDialog(page)
  await assertStep(page, 1, device)
  await testKeyboardTrap(page, openedDialog)
  await page.keyboard.press('Escape')
  await assertGuideClosed(page)
  await assertFocusReturned(entry)

  await entry.click()
  let step = await assertStep(page, 1, device)
  await testLanguages(guideDialog(page), 1)

  const score = step.locator('.matrix-score-number')
  const scoreBefore = (await score.innerText()).trim()
  const ratings = step.locator('.matrix-rating-button')
  assert.equal(
    await ratings.count(),
    6,
    'Demand rating must offer 1, 2, 3, 4, 5 and unknown.',
  )
  let scoreChanged = false
  for (let index = 0; index < (await ratings.count()); index += 1) {
    await ratings.nth(index).click()
    if ((await score.innerText()).trim() !== scoreBefore) {
      scoreChanged = true
      break
    }
  }
  assert.equal(
    scoreChanged,
    true,
    'Changing the demand rating must recalculate the displayed score.',
  )

  const firstCoverage = step.locator('.matrix-evidence-count')
  assert.match(
    (await firstCoverage.innerText()).replace(/\s/g, ''),
    /1\/4/,
    'Guide evidence must start at 1/4.',
  )
  await guideAction(guideDialog(page), 'next').focus()
  await page.keyboard.press('Enter')

  step = await assertStep(page, 2, device)
  await testLanguages(guideDialog(page), 2)
  const interviews = step.locator('[name="interviews"]')
  assert.equal(await interviews.inputValue(), '0')
  await guideDialog(page).locator('[data-increase]').click()
  const secondCoverage = step.locator('.matrix-evidence-count')
  assert.match(
    (await secondCoverage.innerText()).replace(/\s/g, ''),
    /2\/4/,
    'Adding interviews must change evidence coverage to 2/4.',
  )
  await secondCoverage.scrollIntoViewIfNeeded()
  await page.screenshot({
    path: path.join(dir, `guide-${device}-2.png`),
    animations: 'disabled',
    scale: 'css',
  })

  await guideAction(guideDialog(page), 'back').click()
  await assertStep(page, 1, device)
  await guideAction(guideDialog(page), 'next').click()
  await assertStep(page, 2, device)
  await guideDialog(page).locator('[data-increase]').click()
  await guideAction(guideDialog(page), 'skip').click()
  await assertGuideClosed(page)
  await assertFocusReturned(entry)

  await startGuide(page, device)
  await assertStep(page, 1, device)
  await testLanguages(guideDialog(page), 1)
  await guideAction(guideDialog(page), 'next').click()
  await assertStep(page, 2, device)
  await testLanguages(guideDialog(page), 2)
  step = await advanceFromStepTwo(page, device)
  await testLanguages(guideDialog(page), 3)
  await step.locator('.feature .primary').click()

  step = await assertStep(page, 4, device)
  await testLanguages(guideDialog(page), 4)
  assert.equal(
    await step.locator('.task input').count(),
    2,
    'The final guide step must show two task inputs.',
  )
  await step.locator('.task input').first().scrollIntoViewIfNeeded()
  await page.screenshot({
    path: path.join(dir, `guide-${device}-4.png`),
    animations: 'disabled',
    scale: 'css',
  })
  await step.locator('.task').first().click()
  assert.ok(await step.locator('.task input').first().isChecked())

  await guideAction(guideDialog(page), 'back').click()
  await assertStep(page, 3, device)
  step = guideStep(guideDialog(page), 3)
  await step.locator('.feature .primary').click()
  step = await assertStep(page, 4, device)
  assert.ok(await step.locator('.task input').first().isChecked())
  await guideAction(guideDialog(page), 'restart').click()
  await assertStep(page, 1, device)

  await guideAction(guideDialog(page), 'next').click()
  step = await advanceFromStepTwo(page, device)
  await step.locator('.feature .primary').click()
  await assertStep(page, 4, device)
  await guideAction(guideDialog(page), 'exit').click()
  await assertGuideClosed(page)

  await startGuide(page, device)
  await advanceToStepFour(page, device)
  await guideAction(guideDialog(page), 'own').click()
  await assertGuideClosed(page)
  await page.locator('[data-guide-start]').waitFor({ state: 'visible' })

  await page.locator('.matrix-edit-button').first().click()
  const savedName = page.locator('dialog[open] [name="name"]')
  await savedName.waitFor({ state: 'visible' })
  assert.equal(
    await savedName.inputValue(),
    preservedName,
    'The guide must preserve work entered before it started.',
  )
  await page.keyboard.press('Escape')
  await savedName.waitFor({ state: 'hidden' })
  console.log(
    device,
    'guide offline, 3 languages, keyboard, reduced motion, restart and session isolation OK',
  )
}
