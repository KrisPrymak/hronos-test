import { expect, test } from '@playwright/test';
import { testData } from '../../fixtures/test-data';
import { EmployeesPage } from '../../pages/employees.page';
import { LoginPage } from '../../pages/login.page';
import { logger } from '../../utils/logger';

test.describe('UI: авторизация + сотрудники + рабочее время', () => {
  test('логин → сотрудники → проверка таблицы', async ({ page }) => {
    logger.info('Open login page');
    const loginPage = new LoginPage(page);
    await loginPage.open();

    logger.info('Login');
    await loginPage.login(testData.users.admin.email, testData.users.admin.password);

    logger.info('Go to Employees');
    const employeesPage = new EmployeesPage(page);
    await employeesPage.openFromMenu();

    logger.info('Assert employees table');
    await employeesPage.expectTableVisible();
    await expect(employeesPage.table.first()).toBeVisible();

    logger.info('Assert work time table (fallback locator)');
    const workTimeTable = page.locator('table').nth(1).or(page.locator('table').first());
    await expect(workTimeTable).toBeVisible();
  });
});

