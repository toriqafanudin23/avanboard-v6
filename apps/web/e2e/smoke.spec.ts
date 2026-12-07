import { expect, test } from '@playwright/test';

test('landing tampil tanpa galat konsol dan tanpa pelanggaran CSP', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(msg.text());
  });
  page.on('pageerror', (err) => problems.push(err.message));

  const res = await page.goto('/');
  expect(res?.headers()['content-security-policy']).toContain("script-src 'self'");
  await expect(page.getByRole('heading', { level: 1, name: 'Avanboard' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(problems).toEqual([]);
});

test('rute tak dikenal menampilkan 404 dengan tombol kembali', async ({ page }) => {
  await page.goto('/tidak-ada');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('404');
  await page.getByRole('button', { name: 'Ke beranda' }).click();
  await expect(page).toHaveURL('/');
});
