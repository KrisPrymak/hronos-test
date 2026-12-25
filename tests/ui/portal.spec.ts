import { randomUUID } from 'node:crypto';

import { testData } from '../../fixtures/test-data';
import { prepareTimeFixture } from '../../fixtures/time-fixture';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

test('гостя перенаправляет на вход, сотруднику недоступны отчёты и вкладки админки', async ({ page }) => {
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login$/);
  const login = new LoginPage(page);
  const rejected = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/auth/login' && response.request().method() === 'POST',
  );
  await login.login(testData.users.user.email, 'wrong-password');
  expect((await rejected).status()).toBe(401);
  await expect(page).toHaveURL(/\/login$/);

  await login.login(testData.users.user.email, testData.users.user.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  for (const route of ['/admin', '/reports', '/admin/users', '/admin/news']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: 'Доступ ограничен' })).toBeVisible();
  }

  const mobileViewport = { width: 390, height: 844 };
  await page.setViewportSize(mobileViewport);
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Меню', exact: true });
  await expect(menu.getByRole('img', { name: 'menu' })).toBeVisible();
  await menu.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Навигация' });
  await expect(drawer).toBeVisible();
  await drawer.getByText('Корпоративная система', { exact: true }).click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await drawer.getByRole('menuitem', { name: /Сотрудники/i }).click();
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/employees$/);
  await expect(page.getByRole('heading', { name: 'Сотрудники', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(mobileViewport.width);
});

test('администратор видит панель и новости, а управление пользователями требует повышенной роли', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.admin.email, testData.users.admin.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.getByRole('menuitem', { name: /Панель администратора$/ }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Панель администратора' })).toBeVisible();
  await page.getByRole('link', { name: /Управление новостями/ }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/news$/);
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Доступ ограничен' })).toBeVisible();
});

test('сотрудник сохраняет имя и аватар, изменения остаются после обновления', async ({ page }) => {
  const fixture = await prepareTimeFixture();
  const updatedName = `Профиль ${randomUUID().slice(0, 8)}`;
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64');
  try {
    const login = new LoginPage(page);
    await login.open();
    await login.login(fixture.employee.email, fixture.employee.password);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'Личный кабинет' })).toBeVisible();
    await page.getByLabel('Имя', { exact: true }).fill(updatedName);
    await page.locator('input[type="file"]').setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: image });
    await page.getByRole('button', { name: /Сохранить изменения/i }).click();
    await expect(page.getByRole('heading', { name: updatedName })).toBeVisible();
    const profile = await fixture.api.get(`/users/${fixture.employee.id}`).set('Authorization', fixture.employee.authorization).expect(200);
    expect(profile.body).toMatchObject({ name: updatedName, photo: expect.stringMatching(/^\/users\/avatars\//) });
    await page.reload();
    await expect(page.getByRole('heading', { name: updatedName })).toBeVisible();
    await expect(page.locator(`img[src$="${profile.body.photo}"]`).first()).toBeVisible();
  } finally {
    await fixture.cleanup();
  }
});

test('отзыв из браузера появляется в списке администратора', async ({ page }) => {
  const api = createApiClient(testData.apiBaseUrl);
  const authorization = sessionFor(await loginViaApi(api, testData.users.admin));
  const login = new LoginPage(page);
  const text = `Отзыв из браузера ${randomUUID()}`;
  let id: number | undefined;

  try {
    await login.open();
    await login.login(testData.users.user.email, testData.users.user.password);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
    await page.goto('/feedback');
    await expect(page.getByText('Последние отзывы', { exact: true })).toHaveCount(0);
    await page.getByLabel('Ваше сообщение').fill(text);
    const response = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/feedback' && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /Отправить отзыв/i }).click();
    const saved = await response;
    expect(saved.status()).toBe(201);
    id = (await saved.json()).id;
    await expect(page.getByLabel('Ваше сообщение')).toHaveValue('');

    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await login.open();
    await login.login(testData.users.admin.email, testData.users.admin.password);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
    await page.goto('/feedback');
    await expect(page.getByText('Последние отзывы', { exact: true })).toBeVisible();
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    const feedback = await api.get(`/feedback/${id}`).set('Authorization', authorization).expect(200);
    expect(feedback.body).toMatchObject({ text, rating: 5, isRead: false });
  } finally {
    if (id !== undefined) await api.delete(`/feedback/${id}`).set('Authorization', authorization).expect(200);
  }
});

const rejectedAvatars = [
  { name: 'wrong.txt', mimeType: 'text/plain', buffer: Buffer.from('текст') },
  { name: 'too-big.png', mimeType: 'image/png', buffer: Buffer.alloc(2 * 1024 * 1024) },
];

for (const file of rejectedAvatars) {
  test(`личный кабинет не отправляет файл ${file.name} как аватар`, async ({ page }) => {
    const fixture = await prepareTimeFixture();
    try {
      const login = new LoginPage(page);
      await login.open();
      await login.login(fixture.employee.email, fixture.employee.password);
      await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
      await page.goto('/profile');
      await expect(page.getByRole('heading', { name: 'Личный кабинет' })).toBeVisible();
      const saved = page.waitForResponse((response) =>
        new URL(response.url()).pathname === `/users/${fixture.employee.id}` && response.request().method() === 'PUT',
      );
      await page.locator('input[type="file"]').setInputFiles(file);
      await expect(page.getByText(file.name, { exact: true })).toHaveCount(0);
      await page.getByRole('button', { name: /Сохранить изменения/i }).click();
      const response = await saved;
      expect(response.request().headers()['content-type']).toContain('application/json');
      expect(response.status()).toBe(200);
      expect((await response.json()).photo).toBeNull();
    } finally {
      await fixture.cleanup();
    }
  });
}

test('форма отзыва сохраняет текст при сбое отправки', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.goto('/feedback');
  await page.route('**/feedback', (route) => route.request().method() === 'POST'
    ? route.fulfill({ status: 503, json: { message: ['Не удалось отправить', 'Попробуйте ещё раз'] } })
    : route.fallback());
  const message = 'Пользователь не должен заново писать этот отзыв';
  const text = page.getByLabel('Ваше сообщение');
  await text.fill(message);
  await page.getByRole('button', { name: /Отправить отзыв/i }).click();
  await expect(page.getByText('Не удалось отправить, Попробуйте ещё раз', { exact: true })).toBeVisible();
  await expect(text).toHaveValue(message);
});
