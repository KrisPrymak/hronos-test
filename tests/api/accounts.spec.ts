import { randomUUID } from 'node:crypto';

import { testData } from '../../fixtures/test-data';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const api = createApiClient(testData.apiBaseUrl);
let superAdmin: string;
let admin: string;
let seed: { id: number; departmentId: number; positionId: number };

beforeAll(async () => {
  superAdmin = sessionFor(await loginViaApi(api, testData.users.superAdmin));
  admin = sessionFor(await loginViaApi(api, testData.users.admin));
  const { body: users } = await api.get('/users').set('Authorization', superAdmin).expect(200);
  seed = users.find((user: { email: string }) => user.email === testData.users.superAdmin.email);
});

it('обслуживает публичные маршруты и возвращает закрытые данные только после входа', async () => {
  await api.get('/').expect(200, 'Hello World!');
  await api.get('/hello').expect(200, 'Hello World');
  await api.get('/protected').expect(401);
  await api.get('/protected').set('Authorization', admin).expect(200, { message: 'This is protected data' });
});

it('регистрирует сотрудника и проверяет дубликаты и привязки', async () => {
  const request = {
    name: 'Пользователь регистрации',
    email: `${randomUUID()}@example.test`,
    password: randomUUID(),
    departmentId: seed.departmentId,
    positionId: String(seed.positionId),
  };
  await api.post('/auth/register').send({ ...request, email: 'not-an-email' }).expect(400);
  await api.post('/auth/register').send({ ...request, password: 'short' }).expect(400);
  await api.post('/auth/register').send({ ...request, password: 'я'.repeat(37) }).expect(400);
  await api.post('/auth/register').send({ ...request, departmentId: 2147483647 }).expect(404);
  await api.post('/auth/register').send({ ...request, positionId: '2147483647' }).expect(404);
  const registered = await api.post('/auth/register').send(request).expect(201);
  const authorization = sessionFor(registered.text);
  const { body: users } = await api.get('/users').set('Authorization', authorization).expect(200);
  const user = users.find((entry: { email: string }) => entry.email === request.email);
  try {
    expect(user).toMatchObject({ email: request.email, role: 'user' });
    expect(user).not.toHaveProperty('password');
    await api.post('/auth/register').send(request).expect(409);
    await loginViaApi(api, request);
    await api.get('/users/invalid').set('Authorization', authorization).expect(400);
    await api.get('/users/2147483647').set('Authorization', authorization).expect(404);
  } finally {
    await api.delete(`/users/${user.id}`).set('Authorization', superAdmin).expect(200);
  }
  await api.get('/protected').set('Authorization', authorization).expect(401);
  await api.post('/auth/login').send(request).expect(401);
});

it('требует повторного входа после изменения роли и защищает административные записи', async () => {
  const credentials = { email: `${randomUUID()}@example.test`, password: randomUUID() };
  const employee = await api.post('/users').set('Authorization', superAdmin)
    .field('name', 'Пользователь для проверки роли')
    .field('email', credentials.email)
    .field('password', credentials.password)
    .field('departmentId', seed.departmentId)
    .field('positionId', seed.positionId)
    .expect(201);
  const item = `/users/${employee.body.id}`;
  try {
    const member = sessionFor(await loginViaApi(api, credentials));
    const superAdminItem = `/users/${seed.id}`;
    await api.put(`${superAdminItem}/role`).set('Authorization', superAdmin).send({ role: 'user' }).expect(403);
    await api.put(superAdminItem).set('Authorization', superAdmin).send({ role: 'user' }).expect(403);
    await api.delete(superAdminItem).set('Authorization', superAdmin).expect(403);
    await api.delete(superAdminItem).set('Authorization', admin).expect(403);
    await api.put(`${item}/role`).set('Authorization', admin).send({ role: 'admin' }).expect(403);
    await api.put(`${item}/role`).set('Authorization', superAdmin).send({ role: 'invalid' }).expect(400);
    await api.put(superAdminItem).set('Authorization', member).send({ name: 'Другой пользователь' }).expect(403);
    await api.put(item).set('Authorization', superAdmin).send({ name: 'Новое имя' }).expect(200);
    expect((await api.get(item).set('Authorization', member).expect(200)).body.name).toBe('Новое имя');

    await api.get('/reports/users/json').set('Authorization', member).expect(403);
    expect((await api.put(`${item}/role`).set('Authorization', superAdmin).send({ role: 'admin' }).expect(200)).body.role).toBe('admin');
    await api.get('/reports/users/json').set('Authorization', member).expect(401);
    const promoted = sessionFor(await loginViaApi(api, credentials));
    await api.get('/reports/users/json').set('Authorization', promoted).expect(200);
    await api.put(`${item}/role`).set('Authorization', superAdmin).send({ role: 'user' }).expect(200);
    await api.get('/reports/users/json').set('Authorization', promoted).expect(401);
    const demoted = sessionFor(await loginViaApi(api, credentials));
    await api.get('/reports/users/json').set('Authorization', demoted).expect(403);
  } finally {
    await api.delete(item).set('Authorization', superAdmin).expect(200);
  }
});
