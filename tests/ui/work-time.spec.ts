import type { Page } from '@playwright/test';

import { expect, test as base } from '../../fixtures/ui-test';

import { prepareTimeFixture } from '../../fixtures/time-fixture';
import { LoginPage } from '../../pages/login.page';
import { MyWorkTimePage } from '../../pages/my-work-time.page';

type Fixture = Awaited<ReturnType<typeof prepareTimeFixture>>;

const test = base.extend<{ timeFixture: Fixture }>({
  timeFixture: async ({}, use) => {
    const fixture = await prepareTimeFixture();
    try {
      await use(fixture);
    } finally {
      await fixture.cleanup();
    }
  },
});

async function openPersonalTimesheet(page: Page, employee: Fixture['employee']) {
  const login = new LoginPage(page);
  await login.open();
  await login.login(employee.email, employee.password);
  const timesheet = new MyWorkTimePage(page);
  await timesheet.openFromMenu();
  return timesheet;
}

test('личный табель показывает свою строку и считает часы с первого дня месяца', async ({ page, timeFixture }) => {
  const { employee, colleague, addEntry, projectName } = timeFixture;
  await addEntry(employee.authorization, '2026-06-01', 2.25);
  await addEntry(employee.authorization, '2026-07-01', 5);
  await addEntry(colleague.authorization, '2026-06-01', 7);
  await page.clock.setFixedTime(new Date('2026-06-01T12:00:00Z'));

  const timesheet = await openPersonalTimesheet(page, employee);
  const currentRow = timesheet.table.getByRole('row').filter({
    has: page.getByRole('cell', { name: '01.06.2026', exact: true }),
  });
  await expect(currentRow).toHaveCount(1);
  await expect(currentRow).toContainText(projectName);
  await expect(currentRow).toContainText('2,25 ч');
  await expect(timesheet.table.getByRole('cell', { name: '7 ч', exact: true })).toHaveCount(0);
  await expect(page.locator('.ant-statistic').filter({ hasText: 'На этой неделе' })).toContainText('2,25');
  await expect(page.locator('.ant-statistic').filter({ hasText: 'В этом месяце' })).toContainText('2,25');
});

test('сотрудник может добавить, изменить и удалить запись через формы', async ({ page, timeFixture }) => {
  const { api, employee, projectName } = timeFixture;
  const timesheet = await openPersonalTimesheet(page, employee);
  await expect(page.getByText('Нет записей времени. Добавьте первую запись!')).toBeVisible();

  await page.getByRole('button', { name: 'Добавить запись', exact: true }).click();
  const create = page.getByRole('dialog', { name: 'Добавить запись времени' });
  const project = create.getByRole('combobox', { name: 'Проект' });
  await project.fill(projectName);
  await page.locator('.ant-select-item-option-content').filter({ hasText: projectName }).click();
  await create.getByRole('spinbutton', { name: 'Количество часов' }).fill('3.75');
  await create.getByRole('button', { name: 'Создать', exact: true }).click();
  await expect(timesheet.table.getByRole('cell', { name: '3,75 ч', exact: true })).toBeVisible();

  await timesheet.table.getByRole('button', { name: 'Редактировать запись' }).click();
  const edit = page.getByRole('dialog', { name: 'Редактировать запись времени' });
  await edit.getByRole('spinbutton', { name: 'Количество часов' }).fill('4.25');
  await edit.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(timesheet.table.getByRole('cell', { name: '4,25 ч', exact: true })).toBeVisible();

  await timesheet.table.getByRole('button', { name: 'Удалить запись' }).click();
  await page.getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(page.getByText('Нет записей времени. Добавьте первую запись!')).toBeVisible();
  const response = await api.get('/time-tracking/my').set('Authorization', employee.authorization).expect(200);
  expect(response.body).toEqual([]);
});

test('после выхода и входа другого сотрудника виден только его табель', async ({ page, timeFixture }) => {
  const { employee, colleague, addEntry } = timeFixture;
  await addEntry(employee.authorization, '2026-03-02', 3);
  await addEntry(colleague.authorization, '2026-03-02', 6);

  const first = await openPersonalTimesheet(page, employee);
  await expect(first.table.getByRole('cell', { name: '3 ч', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Выход$/ }).click();
  const second = await openPersonalTimesheet(page, colleague);
  await expect(second.table.getByRole('cell', { name: '6 ч', exact: true })).toBeVisible();
  await expect(second.table.getByRole('cell', { name: '3 ч', exact: true })).toHaveCount(0);
});
