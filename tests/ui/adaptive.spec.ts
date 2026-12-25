import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

import type { Locator, Page } from '@playwright/test';

async function loginAs(page: Page, role: keyof typeof testData.users) {
  const login = new LoginPage(page);
  await login.open();
  const { email, password } = testData.users[role];
  await login.login(email, password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
}

function noPageOverflow(page: Page) {
  return expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )).toBeLessThanOrEqual(1);
}

function fitsHorizontally(locator: Locator) {
  return expect.poll(() => locator.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return Math.max(-left, right - document.documentElement.clientWidth);
  })).toBeLessThanOrEqual(1);
}

test('адаптивные экраны помещаются в доступную ширину', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await page.route('https://date.nager.at/api/v3/PublicHolidays/**', route =>
    route.fulfill({ json: [] }),
  );
  for (const route of ['/register', '/forgot-password', '/reset-password', '/login']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
    await noPageOverflow(page);
  }

  await loginAs(page, 'superAdmin');
  const routes = [
    '/', '/employees', '/departments', '/positions', '/my-work-time', '/projects',
    '/calendar', '/feedback', '/profile', '/news', '/reports', '/admin',
    '/admin/users', '/admin/news', '/admin/departments', '/admin/positions', '/admin/projects',
  ];
  const initial = page.viewportSize()!;
  const sizes = isMobile ? [initial, { width: initial.height, height: initial.width }] : [initial];
  for (const viewport of sizes) {
    await page.setViewportSize(viewport);
    for (const route of routes) {
      await test.step(`${route} при ширине ${viewport.width}px`, async () => {
        await page.goto(route);
        await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible();
        await noPageOverflow(page);
      });
    }
  }
});

test('узкий календарь читается, а карточка сотрудника раскрывает контакты', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Мобильный сценарий');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.clock.setFixedTime(new Date(2026, 0, 1, 12));
  await page.route('https://date.nager.at/api/v3/PublicHolidays/**', route =>
    route.fulfill({ json: [{
      date: '2026-01-02', localName: 'День тестового календаря',
      name: 'Calendar test day', countryCode: 'RU', types: ['Public'],
    }] }),
  );
  await loginAs(page, 'user');
  await page.goto('/calendar');
  const calendar = page.locator('.ant-picker-calendar');
  const holidays = page.getByText('Ближайшие праздники', { exact: true });
  await expect(calendar).toBeVisible();
  expect((await holidays.boundingBox())!.y).toBeGreaterThan((await calendar.boundingBox())!.y);
  const columns = calendar.locator('thead th');
  await expect(columns).toHaveCount(7);
  for (const column of await columns.all()) {
    expect((await column.boundingBox())!.width).toBeGreaterThan(30);
  }
  await calendar.locator('td[title="2026-01-02"]').click();
  await expect(page.getByRole('status')).toContainText('02.01.2026 — День тестового календаря');
  await noPageOverflow(page);

  await page.goto('/employees');
  const card = page.locator('main details').first();
  const summary = card.locator('summary');
  await summary.click();
  await expect(card).toHaveAttribute('open', '');
  await expect(card.locator('dd').first()).toContainText('@');
  await expect(card.getByText('Департамент', { exact: true })).toBeVisible();
  await expect(card.getByText('Должность', { exact: true })).toBeVisible();
  await noPageOverflow(page);
});

test('мобильный выбор периода помещается и переживает расширение экрана', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Мобильный сценарий');
  await page.setViewportSize({ width: 375, height: 720 });
  await page.clock.setFixedTime(new Date(2026, 2, 15, 12));
  await loginAs(page, 'admin');
  await page.goto('/reports');
  const start = page.getByPlaceholder('Начальная дата');
  const end = page.getByPlaceholder('Конечная дата');
  const popup = page.locator('.ant-picker-dropdown:visible');
  await start.click();
  await expect(popup).toBeVisible();
  await fitsHorizontally(popup);
  await popup.locator('td[title="2026-03-01"]').click();
  await expect(popup).toHaveCount(0);
  await end.click();
  await popup.locator('td[title="2026-03-31"]').click();
  await expect(popup).toHaveCount(0);
  for (const width of [640, 768]) {
    await page.setViewportSize({ width, height: 680 });
    await expect(start).toHaveValue('01.03.2026');
    await expect(end).toHaveValue('31.03.2026');
    await expect(page.locator('.ant-picker').first()).toBeVisible();
    await start.click();
    await expect(popup).toBeVisible();
    await fitsHorizontally(popup);
    await page.getByText('Рабочее время за период', { exact: true }).click();
    await expect(popup).toHaveCount(0);
    await noPageOverflow(page);
  }
  await page.setViewportSize({ width: 375, height: 720 });
  await page.route('**/reports/time-tracking/json?*', route => route.fulfill({ json: [{
    userId: 1, employee: 'Сотрудник с длинным именем для проверки таблицы',
    projectId: 1, project: 'Проект с длинным названием для проверки таблицы', hours: 2,
  }] }));
  const response = page.waitForResponse(/\/reports\/time-tracking\/json\?/);
  await page.getByRole('button', { name: 'Сформировать отчёт' }).click();
  expect(Object.fromEntries(new URL((await response).url()).searchParams))
    .toEqual({ from: '2026-03-01', to: '2026-03-31' });
  const result = page.getByRole('table').locator('..');
  await expect(result.getByRole('columnheader', { name: 'Часы' })).toBeVisible();
  expect(await result.evaluate((container) => {
    container.scrollLeft = container.scrollWidth;
    return container.scrollLeft;
  })).toBeGreaterThan(0);
  await noPageOverflow(page);
});

test('низкое меню доступно, а поворот сохраняет форму табеля и тему', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Мобильный сценарий');
  await page.setViewportSize({ width: 712, height: 327 });
  await loginAs(page, 'user');
  const menu = page.getByRole('button', { name: 'Меню', exact: true });
  await menu.click();
  const drawer = page.getByRole('dialog', { name: 'Навигация' });
  const switchTheme = drawer.getByRole('button', { name: 'Тёмная тема' });
  await switchTheme.click();
  await expect(switchTheme).toHaveAttribute('aria-pressed', 'true');
  await expect(drawer.getByRole('button', { name: 'Выход' })).toBeInViewport();
  const firstItem = drawer.getByText('Главное меню', { exact: true });
  await expect(firstItem).toBeInViewport();
  await drawer.getByText('Мое рабочее время', { exact: true }).click();

  await page.getByRole('button', { name: 'Добавить запись', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить запись времени' });
  const hours = dialog.getByRole('spinbutton', { name: 'Количество часов' });
  await hours.fill('2');
  await page.setViewportSize({ width: 375, height: 700 });
  await expect(hours).toHaveAttribute('aria-valuenow', '2');
  await fitsHorizontally(dialog);
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toBeHidden();
  await menu.click();
  await expect(drawer).toBeVisible();
  await page.setViewportSize({ width: 992, height: 640 });
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('button', { name: 'Тёмная тема' })).toHaveAttribute('aria-pressed', 'true');
  await page.setViewportSize({ width: 991, height: 640 });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await noPageOverflow(page);
});
