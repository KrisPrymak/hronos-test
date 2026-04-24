import type { Locator, Page } from '@playwright/test';

export class MyWorkTimePage {
  readonly page: Page;
  readonly myWorkTimeMenuItem: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    this.page = page;
    this.myWorkTimeMenuItem = page
      .getByRole('menuitem', { name: /мое рабочее время|work time|time/i })
      .or(page.locator('.ant-menu-item').filter({ hasText: /мое рабочее время|work time|time/i }))
      .or(page.getByText(/Мое рабочее время/i));

    this.table = page.locator('.ant-table').or(page.locator('table'));
  }

  async openFromMenu(): Promise<void> {
    await this.myWorkTimeMenuItem.first().click();
  }

  async expectTableVisible(): Promise<void> {
    await this.table.first().waitFor({ state: 'visible' });
  }
}

