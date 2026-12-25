import type { Locator, Page } from '@playwright/test';

export class MyWorkTimePage {
  readonly page: Page;
  readonly myWorkTimeMenuItem: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    this.page = page;
    this.myWorkTimeMenuItem = page.getByRole('menuitem', { name: 'Мое рабочее время', exact: true });
    this.table = page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Часы' }) });

  }

  async openFromMenu(): Promise<void> {
    await this.myWorkTimeMenuItem.click();
  }

  async expectTableVisible(): Promise<void> {
    await this.table.waitFor({ state: 'visible' });
  }
}

