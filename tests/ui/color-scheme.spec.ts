import { testData } from '../../fixtures/test-data';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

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

test('тёмная тема сохраняется после входа и применяется к модальному окну табеля', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const login = new LoginPage(page);
  await login.open();
  const toggle = page.getByRole('button', { name: 'Тёмная тема' });
  await toggle.click();
  await login.login(testData.users.user.email, testData.users.user.password);

  const welcome = page.getByRole('heading', { name: /Добро пожаловать/ });
  await expect(welcome).toHaveCSS('color', 'rgb(238, 243, 248)');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Свернуть меню' }).click();
  await expect(toggle).toBeVisible();
  await page.getByRole('button', { name: 'Развернуть меню' }).click();

  await page.goto('/my-work-time');
  const addEntry = page.getByRole('button', { name: 'Добавить запись', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Добавить запись времени' });
  const panel = dialog.locator('.ant-modal-content');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await addEntry.click();
  await expect(dialog).toBeVisible();
  await expect(panel).toHaveCSS('background-color', 'rgb(31, 31, 31)');

  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toBeHidden();
  await toggle.click();
  await addEntry.click();
  await expect(panel).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('тему можно переключить из мобильного меню', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 390, height: 844 });
  const login = new LoginPage(page);
  await login.open();
  await login.login(testData.users.user.email, testData.users.user.password);

  const menu = page.getByRole('button', { name: 'Меню', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Навигация' });
  await menu.click();
  const toggle = drawer.getByRole('button', { name: 'Тёмная тема' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(drawer).toHaveCSS('background-color', 'rgb(31, 31, 31)');

  await expect(toggle).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();
  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 26, 35)');
  await menu.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});
