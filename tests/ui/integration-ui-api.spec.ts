import { expect, test } from '../../fixtures/ui-test';
import { testData } from '../../fixtures/test-data';
import { EmployeesPage } from '../../pages/employees.page';
import { LoginPage } from '../../pages/login.page';

test('таблица сотрудников отображает строку из ответа API', async ({ page }) => {
  const apiOrigin = new URL(testData.apiBaseUrl).origin;
  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login(testData.users.user.email, testData.users.user.password);

  const employees = new EmployeesPage(page);
  const responsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.origin === apiOrigin && url.pathname === '/users' &&
      url.searchParams.get('page') === '1' && url.searchParams.get('limit') === '10' &&
      response.request().method() === 'GET';
  });
  await employees.openFromMenu();

  const response = await responsePromise;
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^application\/json\b/);
  const payload = await response.json();
  expect(payload).toEqual({
    users: expect.any(Array), total: expect.any(Number),
    page: 1, limit: 10, totalPages: expect.any(Number),
  });
  expect(payload.users.length).toBeGreaterThan(0);
  for (const user of payload.users) {
    await expect(employees.table.getByRole('row').filter({
      has: page.getByRole('cell', { name: user.email, exact: true }),
    })).toContainText(user.name);
  }
});
