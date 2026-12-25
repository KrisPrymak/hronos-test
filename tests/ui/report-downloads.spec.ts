import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

test('администратор скачивает отчёты по проектам, сотрудникам и отзывам в JSON и PDF', async ({ page }) => {
  const api = createApiClient(testData.apiBaseUrl);
  const admin = sessionFor(await loginViaApi(api, testData.users.admin));
  const user = sessionFor(await loginViaApi(api, testData.users.user));
  const feedback = { text: `Отзыв для выгрузки ${randomUUID()}`, rating: 5 };
  const created = await api.post('/feedback').set('Authorization', user).send(feedback).expect(201);

  try {
    const login = new LoginPage(page);
    await login.open();
    await login.login(testData.users.admin.email, testData.users.admin.password);
    await page.getByRole('menuitem', { name: /Отчеты$/ }).click();

    for (const [label, name, data] of [
      ['Проекты', 'projects', { name: 'Тестовый проект', description: 'Фикстура для автотестов' }],
      ['Сотрудники', 'users', { email: testData.users.user.email }],
      ['Отзывы', 'feedback', feedback],
    ] as const) {
      const group = page.getByRole('group', { name: label, exact: true });
      const jsonEvent = page.waitForEvent('download');
      await group.getByRole('button', { name: `${label} JSON`, exact: true }).click();
      const json = await jsonEvent;
      expect(json.suggestedFilename()).toBe(`${name}.json`);
      const contents = JSON.parse(await readFile(await json.path(), 'utf8'));
      expect(contents).toContainEqual(expect.objectContaining(data));

      const pdfEvent = page.waitForEvent('download');
      await group.getByRole('button', { name: `${label} PDF`, exact: true }).click();
      const pdf = await pdfEvent;
      expect(pdf.suggestedFilename()).toBe(`${name}.pdf`);
      const bytes = await readFile(await pdf.path());
      expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    }
  } finally {
    await api.delete(`/feedback/${created.body.id}`).set('Authorization', admin).expect(200);
  }
});

test('пустой набор сохраняется в JSON и не создаёт PDF', async ({ page }) => {
  await page.route('**/reports/feedback/json', (route) => route.fulfill({ json: [] }));
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.admin.email, testData.users.admin.password);
  await page.getByRole('menuitem', { name: /Отчеты$/ }).click();
  const jsonEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: /Отзывы JSON$/ }).click();
  const file = await jsonEvent;
  expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toEqual([]);

  const pdfEvent = page.waitForEvent('download', { timeout: 1_000 })
    .then(() => true, (error: Error) => {
      if (error.name !== 'TimeoutError') throw error;
      return false;
    });
  await page.getByRole('button', { name: /Отзывы PDF$/ }).click();
  expect(await pdfEvent).toBe(false);
});
