import type { Locator, Page } from '@playwright/test';

export class NewsPage {
  readonly page: Page;
  readonly newsMenuItem: Locator;
  readonly tableOrList: Locator;

  constructor(page: Page) {
    this.page = page;
    this.newsMenuItem = page
      .getByRole('menuitem', { name: /новости|news/i })
      .or(page.locator('.ant-menu-item').filter({ hasText: /новости|news/i }))
      .or(page.getByText(/^Новости$/));

    this.tableOrList = page.locator('.ant-table').or(page.locator('table')).or(page.locator('.ant-list'));
  }

  async openFromMenu(): Promise<void> {
    await this.newsMenuItem.first().click();
  }

  async expectContentVisible(): Promise<void> {
    await this.tableOrList.first().waitFor({ state: 'visible' });
  }
}

