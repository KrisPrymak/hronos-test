import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

test('доля прошедшего срока рассчитывается только при заданных датах проекта', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-03-15T00:00:00Z'));
  await page.route(/\/projects(?:\?|$)/, route => {
    if (route.request().resourceType() !== 'xhr') return route.fallback();
    return route.fulfill({ json: [
      { id: 1, name: 'Проект с графиком', startDate: '2026-03-01', endDate: '2026-03-29' },
      { id: 2, name: 'Проект без срока', startDate: '2026-03-01' },
      { id: 3, name: 'Проект на один день', startDate: '2026-03-01', endDate: '2026-03-01' },
    ] });
  });
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.goto('/projects');

  const card = (name: string) => page.locator('.ant-card').filter({ hasText: name });
  await expect(card('Проект с графиком')).toContainText('Прошло по календарю');
  await expect(card('Проект с графиком')).toContainText('50%');
  for (const name of ['Проект без срока', 'Проект на один день']) {
    await expect(card(name)).toBeVisible();
    await expect(card(name).getByText('Прошло по календарю')).toHaveCount(0);
  }
});
