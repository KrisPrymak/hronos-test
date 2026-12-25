import { randomUUID } from 'node:crypto';

import type { Locator, Page } from '@playwright/test';

import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const api = createApiClient(testData.apiBaseUrl);

async function choose(page: Page, form: Page | Locator, label: string, value: string) {
  const combobox = form.getByRole('combobox', { name: new RegExp(`^(?:\\*\\s*)?${label}$`) });
  await combobox.click({ timeout: 5000 });
  await page.getByText(value, { exact: true }).filter({ visible: true }).last().click();
}

test('регистрация из браузера создаёт сотрудника и открывает его кабинет', async ({ page }) => {
  const name = `Новый сотрудник ${randomUUID().slice(0, 8)}`;
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const superAdmin = sessionFor(await loginViaApi(api, testData.users.superAdmin));
  let id: number | undefined;

  try {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Регистрация' })).toBeVisible();
    await page.getByLabel('Имя', { exact: true }).fill(name);
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Пароль', { exact: true }).fill(password);
    await page.getByLabel('Подтверждение пароля', { exact: true }).fill('incorrect');
    await choose(page, page, 'Отдел', 'Тестовый отдел');
    await choose(page, page, 'Должность', 'Тестовая должность');
    const submit = page.getByRole('button', { name: 'Зарегистрироваться' });
    await submit.click();
    await expect(page.getByText('Пароли не совпадают')).toBeVisible();
    await page.getByLabel('Подтверждение пароля', { exact: true }).fill(password);
    await submit.click();
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();

    const { body: users } = await api.get('/users').set('Authorization', superAdmin).expect(200);
    const created = users.find((user: { email: string }) => user.email === email);
    expect(created).toMatchObject({ name, email, role: 'user' });
    id = created.id;
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name })).toBeVisible();
  } finally {
    if (id !== undefined) await api.delete(`/users/${id}`).set('Authorization', superAdmin).expect(200);
  }
});

test('суперадминистратор создаёт, редактирует и архивирует сотрудника через панель', async ({ page }) => {
  const name = `Сотрудник панели ${randomUUID().slice(0, 8)}`;
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const superAdmin = sessionFor(await loginViaApi(api, testData.users.superAdmin));
  let id: number | undefined;

  try {
    const login = new LoginPage(page);
    await login.open();
    await login.login(testData.users.superAdmin.email, testData.users.superAdmin.password);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'Управление пользователями' })).toBeVisible();
    await page.getByRole('button', { name: 'Создать пользователя' }).click();
    const create = page.getByRole('dialog', { name: 'Создать пользователя' });
    await create.getByLabel('Имя', { exact: true }).fill(name);
    await create.getByLabel('Электронная почта', { exact: true }).fill(email);
    await create.getByLabel('Пароль', { exact: true }).fill(password);
    await choose(page, create, 'Департамент', 'Тестовый отдел');
    await choose(page, create, 'Должность', 'Тестовая должность');
    const response = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/users' && response.request().method() === 'POST',
    );
    await create.getByRole('button', { name: 'Создать', exact: true }).click();
    const created = await response;
    expect(created.status()).toBe(201);
    id = (await created.json()).id;
    const endpoint = `/users/${id}`;
    const card = page.locator('.ant-card').filter({ has: page.getByText(name, { exact: true }) });
    await card.getByRole('button', { name: /^Редактировать «/ }).press('Enter');
    const edit = page.getByRole('dialog', { name: 'Редактировать пользователя' });
    const updatedName = `${name} (обновлено)`;
    await edit.getByPlaceholder('Введите имя').fill(updatedName);
    await edit.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await expect(edit).toBeHidden();
    expect((await api.get(endpoint).set('Authorization', superAdmin).expect(200)).body.name).toBe(updatedName);

    const updatedCard = page.locator('.ant-card').filter({ has: page.getByText(updatedName, { exact: true }) });
    await updatedCard.getByRole('button', { name: /^(Удалить|Архивировать) «/ }).press('Enter');
    await page.getByRole('button', { name: 'Архивировать', exact: true }).click();
    await expect(updatedCard).toHaveCount(0);
    await api.get(endpoint).set('Authorization', superAdmin).expect(404);
    await api.post('/auth/login').send({ email, password }).expect(401);
    id = undefined;
  } finally {
    if (id !== undefined) {
      const { status } = await api.delete(`/users/${id}`).set('Authorization', superAdmin);
      expect([200, 404]).toContain(status);
    }
  }
});

test('регистрация с существующим адресом показывает конфликт и сохраняет введённые данные', async ({ page }) => {
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Регистрация' })).toBeVisible();
  const email = testData.users.user.email;
  const password = randomUUID();
  await page.getByLabel('Имя', { exact: true }).fill('Существующий сотрудник');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByLabel('Подтверждение пароля', { exact: true }).fill(password);
  await choose(page, page, 'Отдел', 'Тестовый отдел');
  await choose(page, page, 'Должность', 'Тестовая должность');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page.getByText('Пользователь с таким email уже существует', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(email);
});

test('сбой справочника и регистрации оставляет гостя на форме с введёнными данными', async ({ page }) => {
  let catalogAvailable = false;
  await page.route('**/departments', route => route.fulfill(catalogAvailable
    ? { json: [{ id: 1, name: 'Отдел для регистрации' }] }
    : { status: 401, json: { message: 'Не удалось загрузить отделы' } },
  ));
  await page.route('**/auth/register', route => route.fulfill({
    status: 503,
    json: { message: 'Сервис временно недоступен' },
  }));

  await page.goto('/register');
  const email = page.getByLabel('Email', { exact: true });
  const submit = page.getByRole('button', { name: 'Зарегистрироваться' });
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить отделы и должности');
  await expect(page).toHaveURL(/\/register$/);
  await expect(submit).toBeDisabled();
  await email.fill('registration-retry@example.test');
  await page.getByLabel('Имя', { exact: true }).fill('Сотрудник для проверки');
  await page.getByLabel('Пароль', { exact: true }).fill('local-test-password');
  await page.getByLabel('Подтверждение пароля', { exact: true }).fill('local-test-password');

  catalogAvailable = true;
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(email).toHaveValue('registration-retry@example.test');
  await choose(page, page, 'Отдел', 'Отдел для регистрации');
  await choose(page, page, 'Должность', 'Тестовая должность');
  await submit.click();

  await expect(page.getByRole('alert')).toContainText('Не удалось связаться с сервисом регистрации');
  await expect(page).toHaveURL(/\/register$/);
  await expect(email).toHaveValue('registration-retry@example.test');
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveValue('local-test-password');
  await expect(submit).toBeEnabled();
});
