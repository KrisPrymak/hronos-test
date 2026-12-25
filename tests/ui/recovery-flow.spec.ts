import { randomUUID } from 'node:crypto';

import { mailbox, readMail } from '../../fixtures/mailbox';
import { prepareTimeFixture } from '../../fixtures/time-fixture';
import { expect, test } from '../../fixtures/ui-test';
import { LoginPage } from '../../pages/login.page';

test('письмо ведёт к смене пароля, ссылка действует один раз', async ({ page }) => {
  test.skip(!mailbox, 'Нужна локальная почтовая заглушка');
  const fixture = await prepareTimeFixture();
  const email = fixture.employee.email;
  const newPassword = randomUUID();

  try {
    await page.goto('/forgot-password');
    await page.getByLabel('Email', { exact: true }).fill(email);
    const sent = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/auth/forgot-password' && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /Отправить/i }).click();
    expect((await sent).status()).toBe(200);
    const [message] = await readMail(email);
    const link = new URL(message.text.match(/https?:\/\/[^\s]+/)![0]);
    expect(link.pathname).toBe('/reset-password');
    const token = link.searchParams.get('token');
    expect(token).toMatch(/^[a-f0-9]{64}$/);

    const cooldown = await fixture.api.post('/auth/forgot-password').send({ email }).expect(200);
    expect(cooldown.body).not.toHaveProperty('token');
    expect(await readMail(email)).toHaveLength(1);
    await fixture.api.post('/auth/reset-password').send({ token, newPassword: 'я'.repeat(37) }).expect(400);

    await page.goto(link.pathname + link.search);
    await page.getByLabel('Новый пароль', { exact: true }).fill(newPassword);
    await page.getByLabel('Подтверждение пароля', { exact: true }).fill('does-not-match');
    await page.getByRole('button', { name: 'Сбросить пароль' }).click();
    await expect(page.getByText('Пароли не совпадают')).toBeVisible();
    await page.getByLabel('Подтверждение пароля', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: 'Сбросить пароль' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await fixture.api.post('/auth/reset-password').send({ token, newPassword }).expect(400);
    await fixture.api.post('/auth/login').send({ email, password: fixture.employee.password }).expect(401);
    const login = new LoginPage(page);
    await login.login(email, newPassword);
    await expect(page.getByRole('heading', { name: /Добро пожаловать/ })).toBeVisible();
  } finally {
    await fixture.cleanup();
  }
});
