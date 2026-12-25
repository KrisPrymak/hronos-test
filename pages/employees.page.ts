import type { Locator, Page } from '@playwright/test';

export class EmployeesPage {
  readonly page: Page;
  readonly employeesMenuItem: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    this.page = page;
    this.employeesMenuItem = page.getByRole('menuitem', { name: 'Сотрудники', exact: true });
    this.table = page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Сотрудник' }) });

  }

  async openFromMenu(): Promise<void> {
    await this.employeesMenuItem.click();
  }

  async expectTableVisible(): Promise<void> {
    await this.table.waitFor({ state: 'visible' });
  }
}

