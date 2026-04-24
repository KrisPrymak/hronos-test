import type { Locator, Page } from '@playwright/test';

export class ProjectsPage {
  readonly page: Page;
  readonly projectsMenuItem: Locator;
  readonly content: Locator;
  readonly cards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.projectsMenuItem = page
      .getByRole('menuitem', { name: /проектная деятельность|проекты|projects/i })
      .or(page.locator('.ant-menu-item').filter({ hasText: /проектная деятельность|проекты|projects/i }))
      .or(page.getByText(/Проектная деятельность/i));

    this.cards = page.locator('.ant-card');
    this.content = this.cards.or(page.locator('.ant-table')).or(page.locator('table'));
  }

  async openFromMenu(): Promise<void> {
    await this.projectsMenuItem.first().click();
  }

  async expectContentVisible(): Promise<void> {
    await this.content.first().waitFor({ state: 'visible' });
  }
}

