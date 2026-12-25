import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

test('при отказе API экран табеля показывает ошибку вместо пустой таблицы', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.route(/\/time-tracking\/my(?:\?|$)/, (route) =>
    route.fulfill({ status: 503, json: { message: 'Временная недоступность' } }),
  );
  await page.goto('/my-work-time');
  await expect(page.getByText('Не удалось загрузить рабочее время', { exact: false }).first()).toBeVisible();
});

test('просроченная сессия возвращает сотрудника к форме входа', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.route(/\/time-tracking\/my(?:\?|$)/, (route) =>
    route.fulfill({ status: 401, json: { message: 'Войдите заново' } }),
  );
  await page.goto('/my-work-time');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible();
});

test('сбой одной выгрузки оставляет остальные отчёты доступными', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.admin.email, testData.users.admin.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.route('**/reports/projects/json', (route) =>
    route.fulfill({ status: 503, json: { message: 'Временная недоступность' } }),
  );
  await page.goto('/reports');
  await expect(page.getByText('Не удалось загрузить отчет «Проекты»')).toBeVisible();
  await expect(page.getByRole('button', { name: /Проекты JSON/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /Сотрудники JSON/ })).toBeEnabled();
});

test('при отсутствии записей разделы показывают содержательные пустые состояния', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.superAdmin.email, testData.users.superAdmin.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  await page.route(/\/(projects|news|departments|positions)(?:\?|$)/, (route) =>
    route.request().resourceType() === 'xhr' ? route.fulfill({ json: [] }) : route.fallback(),
  );
  for (const [path, message] of [
    ['/news', 'Новостей пока нет'],
    ['/projects', 'Проекты не найдены'],
    ['/admin/news', 'Новости не найдены'],
    ['/admin/projects', 'Проекты не найдены'],
    ['/admin/departments', 'Департаменты не найдены'],
    ['/admin/positions', 'Должности не найдены'],
  ]) {
    await page.goto(path);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  }
});

test('новости и проекты позволяют повторить запрос после сбоя', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);
  await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();

  for (const [path, failure, empty] of [
    ['/news', 'Не удалось загрузить новости', 'Новостей пока нет'],
    ['/projects', 'Не удалось загрузить проекты', 'Проекты не найдены'],
  ]) {
    let unavailable = true;
    const endpoint = new RegExp(`${path}(?:\\?|$)`);
    await page.route(endpoint, async (route) => {
      if (route.request().resourceType() !== 'xhr') return route.fallback();
      await route.fulfill(unavailable ? { status: 503 } : { json: [] });
    });
    await page.goto(path);
    await expect(page.getByRole('alert')).toContainText(failure);
    await expect(page.getByText(empty, { exact: true })).toHaveCount(0);

    unavailable = false;
    await page.getByRole('button', { name: 'Повторить' }).click();
    await expect(page.getByText(empty, { exact: true })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.unroute(endpoint);
  }
});
