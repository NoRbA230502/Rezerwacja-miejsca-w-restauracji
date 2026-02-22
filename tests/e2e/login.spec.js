const { test, expect } = require('@playwright/test');

test('logowanie użytkownika (email/hasło) działa', async ({ page, request }) => {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';

  const password = 'P@ssw0rd!234';
  const phoneDigits = '123456789';

 
  let email = '';
  let registered = false;

  for (let attempt = 0; attempt < 3; attempt++) {
    email = `e2e_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`;

    const res = await request.post(`${baseURL}/api/register`, {
      data: {
        name: 'E2E Test User',
        email,
        password,
        newsletter: false,
        dial_code: '+48',
        phone_national: phoneDigits
      }
    });

    const body = await res.json().catch(() => ({}));
    if (res.ok() && body && body.success) {
      registered = true;
      break;
    }
  }

  expect(registered, 'Nie udało się utworzyć testowego użytkownika').toBeTruthy();


  await page.goto(baseURL);
  await page.evaluate(async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (_) {}
    try {
      localStorage.removeItem('user');
      localStorage.removeItem('isLoggedIn');
    } catch (_) {}
  });
  await page.reload();


  await page.locator('.login-btn').click();
  await expect(page.locator('#footer-modal')).toHaveClass(/active/);


  await page.locator('#login-form-modal input[name="email"]').fill(email);
  await page.locator('#login-form-modal input[name="password"]').fill(password);

  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/login') && r.request().method() === 'POST'),
    page.locator('#login-form-modal button[type="submit"]').click()
  ]);


  await expect(page.locator('.login-btn')).toHaveText(/Moje konto/i);
  await expect(page.locator('.register-btn')).toHaveText(/Wyloguj/i);


  const isLoggedIn = await page.evaluate(() => localStorage.getItem('isLoggedIn'));
  expect(isLoggedIn).toBe('true');
});

test('błędne hasło pokazuje błąd i nie loguje', async ({ page, request }) => {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';

  const password = 'P@ssw0rd!234';
  const wrongPassword = 'wrong-password';
  const phoneDigits = '123456789';


  const email = `e2e_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`;
  const res = await request.post(`${baseURL}/api/register`, {
    data: {
      name: 'E2E Wrong Pass User',
      email,
      password,
      newsletter: false,
      dial_code: '+48',
      phone_national: phoneDigits
    }
  });
  const body = await res.json().catch(() => ({}));
  expect(res.ok() && body && body.success).toBeTruthy();


  await page.goto(baseURL);
  await page.evaluate(async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (_) {}
    try {
      localStorage.removeItem('user');
      localStorage.removeItem('isLoggedIn');
    } catch (_) {}
  });
  await page.reload();


  await page.locator('.login-btn').click();
  await expect(page.locator('#footer-modal')).toHaveClass(/active/);

  await page.locator('#login-form-modal input[name="email"]').fill(email);
  await page.locator('#login-form-modal input[name="password"]').fill(wrongPassword);

  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/login') && r.request().method() === 'POST'),
    page.locator('#login-form-modal button[type="submit"]').click()
  ]);

  await expect(page.locator('#login-error-modal')).toBeVisible();

  const isLoggedIn = await page.evaluate(() => localStorage.getItem('isLoggedIn'));
  expect(isLoggedIn).not.toBe('true');

  await expect(page.locator('.login-btn')).not.toHaveText(/Moje konto/i);
});
