import { randomUUID } from 'node:crypto';

import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const catalogs = [
  { path: 'departments', title: 'Управление департаментами', create: 'Создать департамент', edit: 'Редактировать департамент', field: 'Название департамента', body: 'Описание', confirm: 'Удалить', publicPath: 'departments' },
  { path: 'positions', title: 'Управление должностями', create: 'Создать должность', edit: 'Редактировать должность', field: 'Название должности', body: 'Описание', confirm: 'Да', publicPath: 'positions' },
  { path: 'projects', title: 'Управление проектами', create: 'Создать проект', edit: 'Редактировать проект', field: 'Название проекта', body: 'Описание', confirm: 'Архивировать', publicPath: 'projects' },
  { path: 'news', title: 'Управление новостями', create: 'Создать новость', edit: 'Редактировать новость', field: 'Заголовок', body: 'Содержание', confirm: 'Да', publicPath: 'news' },
];

for (const catalog of catalogs) {
  test(`${catalog.title}: изменение из админки видно в публичном разделе и в API`, async ({ page }) => {
    const resource = `/${catalog.path}`;
    const name = `Проверка ${catalog.path} ${randomUUID().slice(0, 8)}`;
    const updated = `${name} (изменено)`;
    const field = catalog.path === 'news' ? 'title' : 'name';
    const api = createApiClient(testData.apiBaseUrl);
    const authorization = sessionFor(await loginViaApi(api, testData.users.superAdmin));
    const login = new LoginPage(page);
    let id: number | undefined;

    try {
      await login.open();
      await login.login(testData.users.superAdmin.email, testData.users.superAdmin.password);
      await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
      await page.goto(`/admin${resource}`);
      await expect(page.getByRole('heading', { name: catalog.title })).toBeVisible();

      await page.getByRole('button', { name: catalog.create }).first().click();
      const create = page.getByRole('dialog', { name: catalog.create });
      await create.getByLabel(catalog.field).fill(name);
      await create.getByLabel(catalog.body, { exact: true }).fill('Содержимое создано через браузер');
      if (catalog.path === 'projects') {
        const date = create.getByPlaceholder('Выберите дату начала');
        await date.click();
        await page.locator('.ant-picker-dropdown:visible').getByText('Сегодня', { exact: true }).click({ timeout: 5000 });
      }
      const response = page.waitForResponse((response) =>
        new URL(response.url()).pathname === resource && response.request().method() === 'POST',
      );
      await create.getByRole('button', { name: 'Создать', exact: true }).click();
      const created = await response;
      expect(created.status()).toBe(201);
      id = (await created.json()).id;
      await expect(create).toBeHidden();

      const card = page.locator('.ant-card').filter({ has: page.getByText(name, { exact: true }) });
      await card.getByRole('button', { name: /^Редактировать «/ }).press('Enter');
      const edit = page.getByRole('dialog', { name: catalog.edit });
      const editPlaceholder = catalog.path === 'positions' ? 'Например: Frontend разработчик'
        : catalog.path === 'news' ? 'Введите заголовок новости' : undefined;
      const editName = editPlaceholder ? edit.getByPlaceholder(editPlaceholder) : edit.getByLabel(catalog.field);
      await expect(editName).toHaveValue(name);
      await editName.fill(updated);
      await edit.getByRole('button', { name: 'Сохранить', exact: true }).click();
      await expect(edit).toBeHidden();
      await expect(page.getByText(updated, { exact: true })).toBeVisible();
      expect((await api.get(`${resource}/${id}`).set('Authorization', authorization).expect(200)).body[field]).toBe(updated);

      await page.goto(`/${catalog.publicPath}`);
      await expect(page.getByText(updated, { exact: true })).toBeVisible();
      await page.goto(`/admin${resource}`);
      const updatedCard = page.locator('.ant-card').filter({ has: page.getByText(updated, { exact: true }) });
      await updatedCard.getByRole('button', { name: /^(Удалить|Архивировать) «/ }).press('Enter');
      await page.getByRole('button', { name: catalog.confirm, exact: true }).click();
      await expect(updatedCard).toHaveCount(0);
      await api.get(`${resource}/${id}`).set('Authorization', authorization).expect(404);
      id = undefined;
    } finally {
      if (id !== undefined) {
        const { status } = await api.delete(`${resource}/${id}`).set('Authorization', authorization);
        expect([200, 404]).toContain(status);
      }
    }
  });
}

for (const catalog of catalogs) {
  test(`${catalog.title}: ошибка сохранения сохраняет форму, а ошибка удаления оставляет запись`, async ({ page }) => {
    const resource = `/${catalog.path}`;
    const name = `Отказ ${catalog.path} ${randomUUID().slice(0, 8)}`;
    const field = catalog.path === 'news' ? 'title' : 'name';
    const api = createApiClient(testData.apiBaseUrl);
    const authorization = sessionFor(await loginViaApi(api, testData.users.superAdmin));
    const data = field === 'title'
      ? { title: name, content: 'Содержимое контрольной новости' }
      : { name, description: 'Контрольная запись', ...(catalog.path === 'projects' ? { startDate: '2025-03-01' } : {}) };
    const { body: created } = await api.post(resource).set('Authorization', authorization).send(data).expect(201);

    try {
      const login = new LoginPage(page);
      await login.open();
      await login.login(testData.users.superAdmin.email, testData.users.superAdmin.password);
      await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
      await page.goto('/admin');
      await page.getByRole('heading', { name: catalog.title }).click();
      await expect(page).toHaveURL(new RegExp(`/admin${resource}$`));

      await page.route((url) => url.origin === new URL(testData.apiBaseUrl).origin &&
        (url.pathname === resource || url.pathname === `${resource}/${created.id}`), (route) => {
        const method = route.request().method();
        if (['POST', 'PUT', 'DELETE'].includes(method)) {
          return route.fulfill({ status: 503, json: { message: `Не выполнена операция ${method}` } });
        }
        return route.fallback();
      });

      await page.getByRole('button', { name: catalog.create }).first().click();
      const create = page.getByRole('dialog', { name: catalog.create });
      await create.getByLabel(catalog.field).fill(name + ' (черновик)');
      await create.getByLabel(catalog.body, { exact: true }).fill('Сохранить после повторной попытки');
      if (catalog.path === 'projects') {
        await create.getByPlaceholder('Выберите дату начала').click();
        await page.locator('.ant-picker-dropdown:visible').getByText('Сегодня', { exact: true }).click();
      }
      await create.getByRole('button', { name: 'Создать', exact: true }).click();
      await expect(page.getByText('Не выполнена операция POST', { exact: true }).first()).toBeVisible();
      await expect(create.getByLabel(catalog.field)).toHaveValue(name + ' (черновик)');
      await create.getByRole('button', { name: 'Отмена', exact: true }).click();

      const card = page.locator('.ant-card').filter({ has: page.getByText(name, { exact: true }) });
      await card.getByRole('button', { name: /^Редактировать «/ }).press('Enter');
      const edit = page.getByRole('dialog', { name: catalog.edit });
      const editPlaceholder = catalog.path === 'positions' ? 'Например: Frontend разработчик'
        : catalog.path === 'news' ? 'Введите заголовок новости' : undefined;
      const editName = editPlaceholder ? edit.getByPlaceholder(editPlaceholder) : edit.getByLabel(catalog.field);
      await editName.fill(name + ' (не сохранено)');
      await edit.getByRole('button', { name: 'Сохранить', exact: true }).click();
      await expect(page.getByText('Не выполнена операция PUT', { exact: true }).first()).toBeVisible();
      await expect(editName).toHaveValue(name + ' (не сохранено)');
      await edit.getByRole('button', { name: 'Отмена', exact: true }).click();

      await card.getByRole('button', { name: /^(Удалить|Архивировать) «/ }).press('Enter');
      await page.getByRole('button', { name: catalog.confirm, exact: true }).click();
      await expect(page.getByText('Не выполнена операция DELETE', { exact: true }).first()).toBeVisible();
      await expect(card).toBeVisible();
      const persisted = await api.get(`${resource}/${created.id}`).set('Authorization', authorization).expect(200);
      expect(persisted.body[field]).toBe(name);
    } finally {
      await api.delete(`${resource}/${created.id}`).set('Authorization', authorization).expect(200);
    }
  });
}
