import { expect, test, type Page } from '@playwright/test'

// Each test gets a fresh browser profile, so localStorage starts empty.

async function startOnDevice(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Use on this device' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
}

async function chooseSeverity(page: Page, option: string) {
  await page.getByLabel('Severity *').click()
  await page.getByRole('option', { name: option }).click()
}

async function logSymptom(page: Page, name: string) {
  await page.goto('/add')
  await page.getByLabel('Symptom *', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Save Symptom' }).click()
  await expect(page.getByText('Symptom saved successfully')).toBeVisible()
  await page.waitForURL('/')
}

test('logs a symptom and shows it on the dashboard and history', async ({ page }) => {
  await startOnDevice(page)
  await logSymptom(page, 'Headache')

  await expect(page.getByText('Headache')).toBeVisible()

  await page.goto('/history')
  await expect(page.getByRole('heading', { name: 'Headache' })).toBeVisible()
})

test('shows a message when the symptom is missing', async ({ page }) => {
  await startOnDevice(page)
  await page.goto('/add')
  await page.getByRole('button', { name: 'Save Symptom' }).click()

  await expect(page.getByText('Enter a symptom')).toBeVisible()
  await expect(page).toHaveURL('/add')
})

test('shows the severe-symptom note and stays on the page after saving', async ({ page }) => {
  await startOnDevice(page)
  await page.goto('/add')
  await page.getByLabel('Symptom *', { exact: true }).fill('Chest tightness')

  await chooseSeverity(page, '5 — Extreme')
  await expect(page.getByText('You rated this symptom as severe.')).toBeVisible()

  await page.getByRole('button', { name: 'Save Symptom' }).click()
  await expect(page.getByText('Symptom saved.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save Symptom' })).toBeDisabled()
  await expect(page).toHaveURL('/add')
})

test('edits and deletes an entry from history', async ({ page }) => {
  await startOnDevice(page)
  await logSymptom(page, 'Headache')

  await page.goto('/history')
  await page.getByRole('button', { name: 'Actions' }).click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Go to Edit Page' }).click()

  const symptomField = page.getByLabel('Symptom *', { exact: true })
  await expect(symptomField).toHaveValue('Headache')
  await symptomField.fill('Migraine')
  await page.getByRole('button', { name: 'Update Symptom' }).click()
  await page.waitForURL('/history')
  await expect(page.getByRole('heading', { name: 'Migraine' })).toBeVisible()

  await page.getByRole('button', { name: 'Actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No symptoms logged yet')).toBeVisible()
})

test('exports history as a CSV named with the local date', async ({ page }) => {
  await startOnDevice(page)
  await logSymptom(page, 'Headache')
  await page.goto('/history')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toMatch(/^symptoms-export-\d{4}-\d{2}-\d{2}\.csv$/)
  const path = await download.path()
  const { readFile } = await import('node:fs/promises')
  expect(await readFile(path, 'utf8')).toContain('Headache')
})

test('keeps entries when exiting and choosing to keep them', async ({ page }) => {
  await startOnDevice(page)
  await logSymptom(page, 'Headache')

  await page.getByRole('button', { name: 'Exit', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('1 entry saved in this browser')
  await page.getByRole('button', { name: 'Keep and exit' }).click()

  await expect(page.getByRole('button', { name: 'Use on this device' })).toBeVisible()
  await startOnDevice(page)
  await expect(page.getByText('Headache')).toBeVisible()
})

test('deletes entries only after confirming', async ({ page }) => {
  await startOnDevice(page)
  await logSymptom(page, 'Headache')

  await page.getByRole('button', { name: 'Exit', exact: true }).click()
  await page.getByRole('button', { name: 'Delete my entries' }).click()
  await expect(page.getByRole('dialog')).toContainText("It can't be undone")
  await page.getByRole('button', { name: 'Delete permanently' }).click()

  await startOnDevice(page)
  await expect(page.getByText('No symptoms logged yet')).toBeVisible()
})

test('loads sample data into an empty on-device account', async ({ page }) => {
  await startOnDevice(page)
  await page.getByRole('button', { name: 'Load sample data' }).click()

  await expect(page.getByText('No symptoms logged yet')).toBeHidden()
  await expect(page.getByRole('button', { name: 'View All History' })).toBeVisible()
})
