import { expect, test } from '@playwright/test';

import { testData } from '../../fixtures/test-data';
import { LoginPage } from '../../pages/login.page';
import { createApiClient } from '../../utils/api-client';
import { loginViaApi, sessionFor } from '../../utils/api-auth';

test('название проекта из API видно на странице проектов', async ({ page }) => {
  const api = createApiClient(testData.apiBaseUrl);
  const authorization = sessionFor(await loginViaApi(api, testData.users.user));
  const result = await api.get('/projects').set('Authorization', authorization).expect(200);
  expect(result.body).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Тестовый проект', id: expect.any(Number) }),
  ]));

  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await page.getByRole('menuitem', { name: 'Проектная деятельность', exact: true }).click();
  await expect(page.getByText('Тестовый проект', { exact: true })).toBeVisible();
});

test('заголовок новости из API видно на странице новостей', async ({ page }) => {
  const api = createApiClient(testData.apiBaseUrl);
  const authorization = sessionFor(await loginViaApi(api, testData.users.user));
  const result = await api.get('/news').set('Authorization', authorization).expect(200);
  expect(result.body).toEqual(expect.arrayContaining([
    expect.objectContaining({ title: 'Тестовая новость', id: expect.any(Number) }),
  ]));

  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await page.getByRole('menuitem', { name: 'Новости', exact: true }).click();
  await expect(page.getByText('Тестовая новость', { exact: true })).toBeVisible();
});
