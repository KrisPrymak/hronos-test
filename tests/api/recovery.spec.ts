import { randomUUID } from 'node:crypto';

import { mailbox, readMail } from '../../fixtures/mailbox';
import { testData } from '../../fixtures/test-data';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const api = createApiClient(testData.apiBaseUrl);

it('проверяет обязательные поля восстановления пароля', async () => {
  await api.post('/auth/forgot-password').send({ email: 'invalid' }).expect(400);
  await api.post('/auth/reset-password').send({ token: 'invalid', newPassword: 'new-password' }).expect(400);
  await api.post('/auth/reset-password').send({ token: 'a'.repeat(64), newPassword: 'short' }).expect(400);
});

const mailTest = mailbox ? it : it.skip;

mailTest('возвращает одинаковый ответ для известного и неизвестного адреса и меняет пароль', async () => {
  const unknown = `${randomUUID()}@example.test`;
  const staffAuth = sessionFor(await loginViaApi(api, testData.users.superAdmin));
  const { body: users } = await api.get('/users').set('Authorization', staffAuth).expect(200);
  const staff = users.find((user: { email: string }) => user.email === testData.users.superAdmin.email);
  const identity = { email: `${randomUUID()}@example.test`, password: randomUUID() };
  const employee = await api.post('/users').set('Authorization', staffAuth)
    .field('name', 'Проверка восстановления')
    .field('email', identity.email)
    .field('password', identity.password)
    .field('departmentId', staff.departmentId)
    .field('positionId', staff.positionId)
    .expect(201);

  try {
    const absent = await api.post('/auth/forgot-password').send({ email: unknown }).expect(200);
    const known = await api.post('/auth/forgot-password').send({ email: identity.email }).expect(200);
    expect(known.body).toEqual(absent.body);
    expect(await readMail(unknown)).toEqual([]);
    const [email] = await readMail(identity.email);
    const token = new URL(email.text.match(/https?:\/\/[^\s]+/)![0]).searchParams.get('token');
    const changed = { email: identity.email, password: randomUUID() };
    const competingPassword = randomUUID();
    const attempts = await Promise.all([
      api.post('/auth/reset-password').send({ token, newPassword: changed.password }),
      api.post('/auth/reset-password').send({ token, newPassword: competingPassword }),
    ]);
    expect(attempts.map(({ status }) => status).sort()).toEqual([200, 400]);
    const winner = attempts[0].status === 200 ? changed.password : competingPassword;
    const loser = attempts[0].status === 200 ? competingPassword : changed.password;
    await loginViaApi(api, { email: identity.email, password: winner });
    await api.post('/auth/login').send({ email: identity.email, password: loser }).expect(401);
  } finally {
    await api.delete(`/users/${employee.body.id}`).set('Authorization', staffAuth).expect(200);
  }
});
