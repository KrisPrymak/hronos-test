import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

for (const source of ['provider', 'fallback', 'empty'] as const) {
  test(`календарь отображает источник праздников: ${source}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 0, 1, 12));
    await page.route('https://date.nager.at/api/v3/PublicHolidays/**', (route) => {
      if (source === 'fallback') return route.abort('failed');
      return route.fulfill({
        json: source === 'empty' ? [] : [{
          date: '2026-01-02',
          localName: 'День тестового календаря',
          name: 'Calendar test day',
          countryCode: 'RU',
          types: ['Public'],
        }],
      });
    });

    const login = new LoginPage(page);
    await login.open();
    await login.login(testData.users.user.email, testData.users.user.password);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
    await page.goto('/calendar');
    await expect(page.getByRole('heading', { name: 'Производственный календарь' })).toBeVisible();
    if (source === 'provider') {
      await expect(page.getByText('День тестового календаря', { exact: true }).first()).toBeVisible();
    } else if (source === 'fallback') {
      await expect(page.getByText('Новый год', { exact: true }).first()).toBeVisible();
    } else {
      await expect(page.getByText('Данные недоступны', { exact: true })).toBeVisible();
    }
  });
}
