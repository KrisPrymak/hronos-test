import { expect, test } from '../../fixtures/ui-test';

test('до входа тема следует настройке устройства, ручной выбор сохраняется', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/login');

  const toggle = page.getByRole('button', { name: 'Тёмная тема' });
  const email = page.getByLabel('Email', { exact: true });
  const emailBackground = () => email.evaluate((input) =>
    getComputedStyle(input.closest('.ant-input-affix-wrapper') ?? input).backgroundColor,
  );

  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 242, 245)');
  const lightInputBackground = await emailBackground();
  expect(lightInputBackground).toBe('rgb(255, 255, 255)');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 26, 35)');
  await expect.poll(emailBackground).not.toBe(lightInputBackground);

  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(emailBackground).toBe(lightInputBackground);
  await page.getByRole('link', { name: 'Забыли пароль?' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 242, 245)');
});
