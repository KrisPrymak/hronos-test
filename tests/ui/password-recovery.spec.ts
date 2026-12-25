import { expect, test } from '../../fixtures/ui-test';
import { testData } from '../../fixtures/test-data';

test('отправка формы восстановления показывает подтверждение отправки письма', async ({ page }) => {
  await page.route(`${testData.apiBaseUrl}/auth/forgot-password`, async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ email: 'recovery@example.test' });
    await route.fulfill({
      json: { message: 'Если аккаунт существует, мы отправим ссылку для сброса пароля.' },
    });
  });
  await page.goto('/forgot-password');
  await page.getByLabel('Email', { exact: true }).fill('recovery@example.test');
  await page.getByRole('button', { name: 'Отправить ссылку' }).click();
  await expect(page.getByText('Если аккаунт существует, мы отправим ссылку для сброса пароля.')).toBeVisible();
  await expect(page.getByText('Токен получен!')).toHaveCount(0);
});

test('без ссылки из письма форма нового пароля недоступна', async ({ page }) => {
  await page.goto('/reset-password');
  await expect(page.getByText('Откройте ссылку из письма или запросите новую.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Сбросить пароль' })).toHaveCount(0);
});
