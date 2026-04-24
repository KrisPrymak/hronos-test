import type { Locator, Page } from '@playwright/test';

export class EmployeesPage {
  readonly page: Page;
  readonly employeesMenuItem: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    this.page = page;
    this.employeesMenuItem = page
      .getByRole('menuitem', { name: /сотрудники|employees/i })
      .or(page.locator('.ant-menu-item').filter({ hasText: /сотрудники|employees/i }))
      .or(page.getByText(/^Сотрудники$/));
    this.table = page.locator('.ant-table').or(page.locator('table'));
  }

  async openFromMenu(): Promise<void> {
    await this.employeesMenuItem.first().click();
  }

  async expectTableVisible(): Promise<void> {
    await this.table.first().waitFor({ state: 'visible' });
  }
}

