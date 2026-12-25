import { randomUUID } from 'node:crypto';

import { testData } from '../../fixtures/test-data';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const api = createApiClient(testData.apiBaseUrl);
let superAdmin: string;
let admin: string;
let employee: string;

beforeAll(async () => {
  [superAdmin, admin, employee] = await Promise.all(
    [testData.users.superAdmin, testData.users.admin, testData.users.user]
      .map(async (credentials) => sessionFor(await loginViaApi(api, credentials))),
  );
});

describe.each(['departments', 'positions', 'projects'])('Справочник %s', (resource) => {
  const collection = `/${resource}`;

  it('сохраняет, изменяет и удаляет запись через API', async () => {
    const name = `Справочник ${randomUUID()}`;
    const createData = { name, description: 'Первоначальное описание' };
    const updateData = {
      name: `${name} (изменено)`,
      description: 'Обновлённое описание',
      ...(resource === 'projects' ? { startDate: '2025-03-01', endDate: '2025-03-31' } : {}),
    };
    const { body: created } = await api.post(collection).set('Authorization', superAdmin).send(createData).expect(201);
    const item = `${collection}/${created.id}`;
    try {
      expect(created).toMatchObject({ id: expect.any(Number), ...createData });
      const { body: found } = await api.get(item).set('Authorization', employee).expect(200);
      expect(found).toMatchObject(created);

      await api.put(item).set('Authorization', admin).send(updateData).expect(403);
      await api.delete(item).set('Authorization', employee).expect(403);
      const { body: updated } = await api.put(item).set('Authorization', superAdmin).send(updateData).expect(200);
      expect(updated).toMatchObject({ id: created.id, ...updateData, ...(resource === 'projects' ? { startDate: expect.stringMatching(/^2025-03-01/), endDate: expect.stringMatching(/^2025-03-31/) } : {}) });
      const { body: list } = await api.get(collection).set('Authorization', employee).expect(200);
      expect(list).toContainEqual(expect.objectContaining({ id: created.id, name: updateData.name, description: updateData.description }));
    } finally {
      await api.delete(item).set('Authorization', superAdmin).expect(200);
    }

    await api.get(item).set('Authorization', employee).expect(404);
    await api.put(item).set('Authorization', superAdmin).send(updateData).expect(404);
    await api.delete(item).set('Authorization', superAdmin).expect(404);
  });

  it('проверяет авторизацию и формат идентификатора', async () => {
    const invalid = `${collection}/не-число`;
    await api.post(collection).send({ name: 'Недоступная запись' }).expect(401);
    await api.post(collection).set('Authorization', admin).send({ name: 'Недоступная запись' }).expect(403);
    await api.get(invalid).set('Authorization', employee).expect(400);
    await api.put(invalid).set('Authorization', superAdmin).send({ name: 'Запись' }).expect(400);
    await api.delete(invalid).set('Authorization', superAdmin).expect(400);
  });
});

it.each([
  ['departments', 'departmentId'],
  ['positions', 'positionId'],
] as const)('проверяет ссылочную целостность %s при наличии сотрудников', async (collection, field) => {
  const { body: users } = await api.get('/users').set('Authorization', superAdmin).expect(200);
  const existing = users.find((user: { email: string }) => user.email === testData.users.user.email);
  expect(existing[field]).toEqual(expect.any(Number));
  await api.delete(`/${collection}/${existing[field]}`).set('Authorization', superAdmin).expect(400);
  await api.get(`/${collection}/${existing[field]}`).expect(200);
});
