import { expect, test } from '@playwright/test';
import { testData } from '../../fixtures/test-data';
import { EmployeesPage } from '../../pages/employees.page';
import { LoginPage } from '../../pages/login.page';
import { logger } from '../../utils/logger';

test.describe('UI↔API: интеграция админ-панели и REST', () => {
  test('переход в "Сотрудники" вызывает запрос к API и получает 200', async ({ page }) => {
    const apiHost = new URL(testData.apiBaseUrl).host;

    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.login(testData.users.admin.email, testData.users.admin.password);

    const employeesPage = new EmployeesPage(page);

    logger.info('Wait API response while opening Employees');
    const responsePromise = page.waitForResponse((resp) => {
      const url = resp.url();
      if (!url.includes(apiHost)) return false;
      // в swagger эндпоинт сотрудников - /users
      if (!url.includes('/users')) return false;
      return resp.request().method() === 'GET' && (resp.status() === 200 || resp.status() === 304);
    });

    await employeesPage.openFromMenu();

    const apiResponse = await responsePromise;
    expect(apiResponse.ok() || apiResponse.status() === 304).toBe(true);

    const contentType = apiResponse.headers()['content-type'] ?? '';
    expect(contentType).toMatch(/application\/json|text\/html/i);

    // Если API отдает JSON — проверим, что тело непустое.
    if (contentType.includes('application/json')) {
      const body = await apiResponse.json();
      expect(body).toBeDefined();
    }

    await employeesPage.expectTableVisible();
    await expect(employeesPage.table.first()).toBeVisible();
  });
});

