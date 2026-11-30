// P1 exit check: the worked example from docs/design/02-scoring-engine.md (loaded by supabase/seed.sql)
// produces "Winner: B" on tiebreak step 2, score entry changes the outcome, and finalize freezes it.
// The test puts every score back, so it can run against a local dev database.
import { expect, request, test, type Page } from '@playwright/test'

const API = process.env.VITE_SUPABASE_URL!
const KEY = process.env.VITE_SUPABASE_ANON_KEY!
const MAILPIT = 'http://127.0.0.1:54324'
const CONTEST = '/c/00000000-0000-0000-0000-0000000000c1'

async function signIn(page: Page, email = 'producer@test.dev', heading = 'Your organizations') {
  const api = await request.newContext()
  await api.delete(`${MAILPIT}/api/v1/messages`)
  const otp = await api.post(`${API}/auth/v1/otp`, { headers: { apikey: KEY }, data: { email, create_user: true } })
  expect(otp.ok(), await otp.text()).toBeTruthy()
  let id = ''
  await expect.poll(async () => (id = (await (await api.get(`${MAILPIT}/api/v1/messages`)).json()).messages?.[0]?.ID ?? '')).not.toBe('')
  const html: string = (await (await api.get(`${MAILPIT}/api/v1/message/${id}`)).json()).HTML
  await page.goto(html.match(/href="([^"]+)"/)![1]!.replace(/&amp;/g, '&'))
  await page.getByRole('link', { name: 'Dashboard' }).click() // the link lands on the home page; its banner links to the dashboard
  await expect(page.getByRole('heading', { name: heading })).toBeVisible()
}

async function setScore(page: Page, judge: string, contestant: string, component: string, value: string) {
  await page.goto(`${CONTEST}/scores`)
  await page.getByLabel('Judge', { exact: true }).selectOption({ label: judge })
  await page.getByLabel('Contestant', { exact: true }).selectOption({ label: contestant })
  const cell = page.getByRole('textbox', { name: component, exact: true })
  await cell.fill(value)
  await cell.press('Enter')
  await expect(page.getByRole('status')).toHaveText('All saved')
}

const banner = (page: Page) => page.getByRole('status').first()

test('worked example: tiebreak, score entry and finalize', async ({ page }) => {
  page.on('dialog', d => d.accept())
  await signIn(page)

  await page.goto(`${CONTEST}/standings`)
  await expect(banner(page)).toHaveText(/Winner: 2 · B · 117 pts \(78\.0%\) · won on tiebreak step 2/)
  const rows = page.locator('tbody > tr').filter({ has: page.locator('button[aria-expanded]') })
  await expect(rows.nth(0)).toContainText('2 · B')
  await expect(rows.nth(1)).toContainText('1 · A')
  await expect(page.getByText('Below the 70% minimum')).toBeVisible()

  // J3 gives A 1.5 more on Speech Content: A's Speech becomes 49.5, total 118.5, an outright win.
  await setScore(page, 'J3', '1 · A', 'Content', '9.5')
  await page.goto(`${CONTEST}/standings`)
  await expect(banner(page)).toHaveText(/Winner: 1 · A · 118\.5 pts/)

  await setScore(page, 'J3', '1 · A', 'Content', '8')
  await page.goto(`${CONTEST}/standings`)
  await expect(banner(page)).toHaveText(/Winner: 2 · B/)

  await page.getByRole('button', { name: 'Finalize results' }).click()
  await expect(banner(page)).toContainText('Finalized')
  await page.goto(`${CONTEST}/scores`)
  await expect(page.getByText('Scores are read-only')).toBeVisible()

  await page.goto(`${CONTEST}/standings`)
  await page.getByRole('button', { name: 'Reopen scoring' }).click()
  await expect(page.getByRole('button', { name: 'Finalize results' })).toBeVisible()
})

// P2: a judge signs in with the email on their seat, scores only their own sheet and submits it; the sheet locks
// until a producer unlocks it with a reason. Ends unlocked, as the seed has it.
test('judge submits a sheet; producer unlocks it', async ({ browser }) => {
  const judge = await (await browser.newContext()).newPage()
  judge.on('dialog', d => d.accept())
  await signIn(judge, 'judge1@test.dev', 'Judging')
  await judge.getByRole('link', { name: /Mr Great Lakes Leather/ }).click()
  await expect(judge.getByText('Judging as J1')).toBeVisible()
  await judge.getByRole('button', { name: 'Submit Speech' }).click()
  await expect(judge.getByText('🔒 Submitted')).toBeVisible()
  await expect(judge.getByRole('textbox', { name: 'Content' })).toBeDisabled()

  const producer = await (await browser.newContext()).newPage()
  producer.on('dialog', d => d.accept('Wrong contestant'))
  await signIn(producer)
  await producer.goto(`${CONTEST}/scores`)
  await expect(producer.getByText('🔒 Submitted')).toBeVisible()
  await producer.getByRole('button', { name: 'Unlock' }).click()
  await expect(producer.getByRole('button', { name: 'Submit for J1' })).toHaveCount(3)
})

// P3: a judge's comment is approved on the Comments tab, the result is published, and the public page shows it
// without signing in. Ends unpublished and back in scoring, as the seed has it.
test('comment, approve, publish, public page', async ({ browser }) => {
  const judge = await (await browser.newContext()).newPage()
  await signIn(judge, 'judge1@test.dev', 'Judging')
  await judge.getByRole('link', { name: /Mr Great Lakes Leather/ }).click()
  await judge.getByLabel(/Overall comment for/).fill('Great stage presence.')
  await judge.getByLabel(/Overall comment for/).blur()
  await expect(judge.getByRole('alert')).toHaveCount(0)

  const producer = await (await browser.newContext()).newPage()
  producer.on('dialog', d => d.accept())
  await signIn(producer)
  await producer.goto(`${CONTEST}/comments`)
  await expect(producer.getByRole('textbox', { name: /Shared version of J1's Overall comment/ })).toHaveValue('Great stage presence.')
  await producer.getByRole('checkbox', { name: 'Approved' }).first().check()
  await expect(producer.getByText(/1 approved/)).toBeVisible()

  await producer.goto(`${CONTEST}/standings`)
  await producer.getByRole('button', { name: 'Finalize results' }).click()
  await producer.getByRole('button', { name: 'Publish results' }).click()
  await expect(producer.getByText('Published at')).toBeVisible()

  const visitor = await (await browser.newContext()).newPage()
  await visitor.goto(`/r/${CONTEST.split('/').pop()}`)
  await expect(visitor.locator('p', { hasText: 'Winner:' })).toContainText('B')
  await expect(visitor.getByText('Great stage presence.')).toHaveCount(0) // comments are never public

  await producer.getByRole('button', { name: 'Unpublish' }).click()
  await producer.getByRole('button', { name: 'Reopen scoring' }).click()
  await expect(producer.getByRole('button', { name: 'Finalize results' })).toBeVisible()
})

// Venue Wi-Fi drops mid-entry (design doc 06, risk 1): the score waits on the phone, survives the phone dying while
// offline, and saves once the connection is back. Ends with the seed's value saved again.
test('judge sheet keeps scores through a dropped connection', async ({ browser }) => {
  const SHEET = `/judge/${CONTEST.split('/').pop()}`
  const content = (p: Page) => p.getByRole('textbox', { name: 'Content' })
  const saveState = (p: Page) => p.getByRole('status')
  const phone = await browser.newContext()
  let judge = await phone.newPage()
  await signIn(judge, 'judge1@test.dev', 'Judging')
  await judge.goto(SHEET)
  const original = await content(judge).inputValue()

  // Offline, then the phone dies. Only what's in its storage survives: closing the whole context (not just the page)
  // while still offline guarantees the old page can't send anything once the network is back.
  await phone.setOffline(true)
  await content(judge).fill('9.5')
  await content(judge).press('Tab')
  await expect(saveState(judge)).toHaveText(/^Offline: your scores are kept on this phone/)
  const storage = await phone.storageState()
  await phone.close()

  // Back online, the sheet sends what was left on the phone; a reload shows it came back from the server.
  const rebooted = await browser.newContext({ storageState: storage })
  judge = await rebooted.newPage()
  await judge.goto(SHEET)
  await expect(saveState(judge)).toHaveText('All saved')
  await judge.reload()
  await expect(content(judge)).toHaveValue('9.5')

  // Drops and returns without leaving the page.
  await rebooted.setOffline(true)
  await content(judge).fill(original)
  await content(judge).press('Tab')
  await expect(saveState(judge)).toHaveText(/^Offline/)
  await rebooted.setOffline(false)
  await expect(saveState(judge)).toHaveText('All saved')
  await judge.reload()
  await expect(content(judge)).toHaveValue(original)
})

// P2 from the producer's side: a contest copied from the worked example, a judge invited by email, and the judge's
// first sign-in claiming the seat, scoring and submitting. It runs in the seed's rehearsal event (dated today, so
// scoring can start). A scored contest can't go back to draft or be deleted, so each run leaves one there; db:reset clears them.
test('producer invites a judge, who signs in, scores and submits', async ({ browser }) => {
  const stamp = Date.now()
  const email = `judge-${stamp}@test.dev`
  const name = `Invite test ${stamp}`
  const producer = await (await browser.newContext()).newPage()
  producer.on('dialog', d => d.accept())
  await signIn(producer)
  await producer.goto('/e/00000000-0000-0000-0000-0000000000e2')
  await producer.getByLabel('New contest (title)').fill(name)
  await producer.getByLabel('Scoresheet').selectOption({ label: 'Mr Great Lakes Leather (GLL Weekend 2027)' })
  await producer.getByRole('button', { name: 'Add contest' }).click()
  await producer.waitForURL(/\/c\/[^/]+\/setup$/)
  const contest = producer.url().replace(/\/setup$/, '')

  await producer.goto(`${contest}/people`)
  await producer.getByLabel('Name', { exact: true }).fill('Invited contestant')
  await producer.getByRole('button', { name: 'Add contestant' }).click()
  await producer.getByLabel('Judge name').fill('Invited judge')
  await producer.getByLabel('Email (to score on their phone)').fill(email)
  await producer.getByRole('button', { name: 'Add judge' }).click()
  await expect(producer.getByText('not signed in yet')).toBeVisible()
  await producer.goto(`${contest}/setup`)
  await producer.getByRole('button', { name: 'Start scoring' }).click()
  await expect(producer.getByRole('button', { name: 'Back to draft' })).toBeVisible()

  const judge = await (await browser.newContext()).newPage()
  judge.on('dialog', d => d.accept())
  await signIn(judge, email, 'Judging')
  await judge.getByRole('link', { name: new RegExp(name) }).click()
  await expect(judge.getByText('Judging as Invited judge')).toBeVisible()
  for (const component of ['Content', 'Delivery']) {
    await judge.getByRole('textbox', { name: component }).fill('9')
    await judge.getByRole('textbox', { name: component }).press('Tab')
  }
  await expect(judge.getByRole('status')).toHaveText('All saved')
  await judge.getByRole('button', { name: 'Submit Speech' }).first().click() // the sheet's own button; the other submits all finished sheets
  await expect(judge.getByText('🔒 Submitted')).toBeVisible()

  await producer.goto(`${contest}/people`)
  await expect(producer.getByText('✓ signed in')).toBeVisible()
  await producer.goto(`${contest}/scores`)
  await expect(producer.getByText('🔒 Submitted')).toBeVisible()
})
