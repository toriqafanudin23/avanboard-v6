import { expect, test, type Page } from '@playwright/test';

// Alur masuk di tingkat UI dengan API ditiru (page.route): tanpa server dan email sungguhan.
// Alur penuh dengan API + Postgres + penangkap email menyusul (rencana 13.1).
test.use({ locale: 'id-ID' });

const USER = { id: '3f0c1d52-9a4e-4c7b-8e21-5d6f7a8b9c0d', email: 'guru@sekolah.id', name: 'guru' };
const TOKEN = 'B'.repeat(43);
const json = (status: number, body: unknown) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

async function fakeApi(page: Page, opts: { loggedIn?: boolean } = {}) {
  await page.route('**/api/auth/me', (r) =>
    r.fulfill(opts.loggedIn ? json(200, { user: USER }) : json(401, { error: 'x', code: 'UNAUTHENTICATED' })),
  );
  await page.route('**/api/auth/start', (r) => r.fulfill(json(202, { ok: true })));
  await page.route('**/api/auth/verify-code', (r) => r.fulfill(json(200, { user: USER })));
  await page.route('**/api/auth/peek-link', (r) => r.fulfill(json(200, { email: USER.email })));
  await page.route('**/api/auth/verify-link', (r) => r.fulfill(json(200, { user: USER })));
  await page.route('**/api/auth/logout', (r) => r.fulfill(json(200, { ok: true })));
}

test('masuk dengan kode: landing -> email -> kode -> dashboard -> keluar', async ({ page }) => {
  await fakeApi(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Masuk' }).click();
  await expect(page).toHaveURL('/masuk');

  await page.getByLabel('Email').fill(USER.email);
  await page.getByRole('button', { name: 'Kirim tautan dan kode' }).click();
  const code = page.getByLabel('Kode 6 digit');
  await expect(code).toBeFocused();
  await code.fill('123456'); // 6 digit -> terkirim otomatis

  await expect(page).toHaveURL('/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Halo, guru');

  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page).toHaveURL('/');
});

test('masuk dengan tautan: layar konfirmasi menampilkan email lalu dashboard', async ({ page }) => {
  await fakeApi(page);
  await page.goto(`/masuk/tautan#t=${TOKEN}`);
  await expect(page.getByText(`Masuk sebagai ${USER.email}?`)).toBeVisible();
  await page.getByRole('button', { name: 'Lanjutkan masuk' }).click();
  await expect(page).toHaveURL('/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Halo, guru');
});

test('penjaga rute: /dashboard tanpa sesi -> /masuk?next=...', async ({ page }) => {
  await fakeApi(page);
  await page.goto('/dashboard');
  await expect(page).toHaveURL('/masuk?next=%2Fdashboard');
});

test('halaman masuk dan tautan memakai Referrer-Policy: no-referrer', async ({ page }) => {
  await fakeApi(page);
  const res = await page.goto(`/masuk/tautan#t=${TOKEN}`);
  expect(res?.headers()['referrer-policy']).toBe('no-referrer');
});
