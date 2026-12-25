import { testData } from '../../fixtures/test-data';
import { prepareTimeFixture } from '../../fixtures/time-fixture';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

test('отчёт по периоду суммирует часы из БД и показывает ошибку при сбое', async ({ page }) => {
  const fixture = await prepareTimeFixture();
  try {
    await fixture.addEntry(fixture.employee.authorization, '2026-03-01', 2.25);
    await fixture.addEntry(fixture.employee.authorization, '2026-03-31', 3.5);
    await fixture.addEntry(fixture.employee.authorization, '2026-04-01', 9);
    await page.clock.setFixedTime(new Date(2026, 2, 15, 12));
    const login = new LoginPage(page);
    await login.open();
    await login.login(testData.users.admin.email, testData.users.admin.password);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();

    await page.goto('/reports');
    const card = page.locator('.ant-card').filter({ has: page.getByText('Рабочее время за период', { exact: true }) });
    const submit = card.getByRole('button', { name: 'Сформировать отчёт' });
    await submit.click();
    await expect(card.getByText('Выберите период')).toBeVisible();

    await card.locator('input').first().click();
    for (const date of ['2026-03-01', '2026-03-31']) {
      await page.locator(`.ant-picker-dropdown:visible td[title="${date}"]`).first().click();
    }
    const waiting = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/reports/time-tracking/json' && response.request().method() === 'GET',
    );
    await submit.click();
    const response = await waiting;
    expect(response.status()).toBe(200);
    expect(Object.fromEntries(new URL(response.url()).searchParams)).toEqual({ from: '2026-03-01', to: '2026-03-31' });
    const row = card.getByRole('row').filter({ hasText: fixture.projectName });
    await expect(row.getByRole('cell', { name: '5.75', exact: true })).toBeVisible();

    await page.route('**/reports/time-tracking/json?*', (route) =>
      route.fulfill({ status: 503, json: { message: 'Временная недоступность' } }),
    );
    await submit.click();
    await expect(card.getByText('Не удалось сформировать отчёт')).toBeVisible();
    await expect(row).toHaveCount(0);
  } finally {
    await fixture.cleanup();
  }
});
