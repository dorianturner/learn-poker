import { expect, test } from '@playwright/test';

// Runs against `next dev` with the dev-only sign-in and a throwaway PGlite database.
test('guest progress merges on sign-in, syncs, exports and deletes', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/g/btn-vs-bb-flop?mode=practice');
  await page.getByRole('button', { name: /^Start/ }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole('group', { name: 'Actions' }).getByRole('button').first().click();
    await page.getByRole('region', { name: 'Feedback' }).getByRole('button', { name: /Next|See result/ }).click();
  }
  await expect(page.getByRole('button', { name: /Play again/ })).toBeVisible();

  await page.getByRole('button', { name: 'Dev sign-in' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/api/auth'));
  await expect(page.locator('.account-btn')).toBeVisible({ timeout: 30_000 });

  // the guest decisions reach the server
  await expect.poll(async () => (await (await page.request.get('/api/progress')).json()).progress?.decisions?.length ?? 0, { timeout: 30_000 }).toBeGreaterThanOrEqual(10);

  // a second "device" (fresh storage, same account) pulls them down
  await page.evaluate(() => indexedDB.deleteDatabase('poker-training'));
  await page.goto('/progress');
  await expect(page.getByText('BTN vs BB flop').first()).toBeVisible({ timeout: 30_000 });

  // export
  await page.locator('.account-btn').click();
  const download = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Export progress' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.json$/);

  // delete
  page.on('dialog', (d) => d.accept());
  await page.locator('.account-btn').click();
  await page.getByRole('menuitem', { name: 'Delete account' }).click();
  await expect(page.getByRole('button', { name: /Sign in with Google/ })).toBeVisible({ timeout: 30_000 });
  expect((await page.request.get('/api/progress')).status()).toBe(401);
});
