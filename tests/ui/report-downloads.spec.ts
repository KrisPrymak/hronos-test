import { readFile } from 'node:fs/promises';
import { expect, test } from '../../fixtures/ui-test';

import { testData } from '../../fixtures/test-data';
import { LoginPage } from '../../pages/login.page';

test('администратор скачивает отчёты по проектам в JSON и PDF', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.admin.email, testData.users.admin.password);
  await page.getByRole('menuitem', { name: /Отчеты$/ }).click();

  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: /Проекты JSON$/ }).click();
  const json = await jsonDownload;
  expect(json.suggestedFilename()).toBe('projects.json');
  const projects = JSON.parse(await readFile(await json.path(), 'utf8'));
  expect(projects).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Тестовый проект', description: 'Фикстура для автотестов' }),
  ]));

  const pdfDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: /Проекты PDF$/ }).click();
  const pdf = await pdfDownload;
  expect(pdf.suggestedFilename()).toBe('projects.pdf');
  const bytes = await readFile(await pdf.path());
  expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
});
