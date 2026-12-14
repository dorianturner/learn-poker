import { expect, test, type Page } from '@playwright/test';

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 760;

test('home shows the learning path and the shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Stage 1');
  if (isPhone(page)) {
    await expect(page.getByRole('navigation', { name: 'Tabs' })).toBeVisible();
  } else {
    await expect(page.locator('.sidebar')).toBeVisible();
  }
});

test('search finds a note and opens it with Enter', async ({ page }) => {
  await page.goto('/');
  if (isPhone(page)) await page.getByRole('button', { name: /search/i }).first().click();
  else await page.keyboard.press('/');
  await page.keyboard.type('pot odds and');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/n\/pot-odds-and-equity/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pot odds');
});

test('a sprint runs to its result and is saved across reloads', async ({ page }) => {
  await page.clock.install();
  await page.goto('/g/pot-odds-blitz?mode=practice');
  await page.getByRole('button', { name: /^Start/ }).click();
  await page.clock.runFor(3500);
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press(String((i % 3) + 1));
    await page.clock.runFor(400);
  }
  await page.clock.runFor(50_000);
  await expect(page.getByRole('button', { name: /Play again/ })).toBeVisible();
  await page.reload();
  await page.goto('/progress');
  const main = page.locator('main');
  await expect(main.getByText('Pot odds blitz').first()).toBeVisible();
  await expect(main.getByText(/Practice/).first()).toBeVisible();
});

test('a postflop round gives solver feedback and a grade', async ({ page }) => {
  await page.goto('/g/btn-vs-bb-flop?mode=practice');
  await page.getByRole('button', { name: /^Start/ }).click();
  for (let i = 0; i < 10; i++) {
    const action = page.getByRole('group', { name: 'Actions' }).getByRole('button').first();
    await action.click();
    const feedback = page.getByRole('region', { name: 'Feedback' });
    await expect(feedback).toContainText(/bb/);
    await expect(feedback).toContainText(/Solved:/);
    await feedback.getByRole('button', { name: /Next|See result/ }).click();
  }
  await expect(page.getByText(/grade/i).first()).toBeVisible();
});

test('paint the range scores painted combos', async ({ page }) => {
  await page.goto('/g/paint-the-range?mode=practice');
  await page.getByRole('button', { name: /^Start/ }).click();
  const aa = page.locator('.rgrid [data-hc="AA"]').first();
  await aa.click();
  await expect(aa).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Feedback' })).toContainText(/%/);
});

test('hand histories import, score and show in review', async ({ page }) => {
  await page.goto('/real/import');
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/stars.txt');
  await expect(page.getByText(/2 hands read/)).toBeVisible();
  await page.getByRole('link', { name: 'Review hands' }).click();
  await expect(page.getByRole('cell', { name: 'Ks Qs' })).toBeVisible();
  await page.getByRole('cell', { name: 'Ks Qs' }).click();
  await expect(page.getByText(/Open or fold/).first()).toBeVisible();
});

test('session log shows a win rate with a confidence interval', async ({ page }) => {
  await page.goto('/real/sessions');
  await page.getByLabel('Hands').fill('1200');
  await page.getByLabel('Result (bb)').fill('30');
  await page.getByRole('radio', { name: '2' }).click();
  await page.getByRole('button', { name: 'Save session' }).click();
  await expect(page.getByText(/2\.5 ± /)).toBeVisible();
});

test('works offline once installed', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service worker offline test runs in Chromium');
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // wait until the precache is complete (the worker activates after install)
  await page.waitForFunction(async () => (await caches.keys()).some((k) => k.includes('precache')) && !!navigator.serviceWorker.controller, null, { timeout: 30_000 });
  await context.setOffline(true);
  await page.goto('/n/outs-and-the-rule-of-2-and-4');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Outs');
  await page.goto('/g/hand-ranking-duel');
  await page.getByRole('button', { name: /^Start/ }).click();
  await expect(page.getByRole('group', { name: 'Actions' }).getByRole('button').first()).toBeVisible();
  await context.setOffline(false);
});
