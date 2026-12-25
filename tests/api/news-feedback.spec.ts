import { randomUUID } from 'node:crypto';

import { testData } from '../../fixtures/test-data';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const api = createApiClient(testData.apiBaseUrl);
let admin: string;
let employee: string;

beforeAll(async () => {
  [admin, employee] = await Promise.all(
    [testData.users.admin, testData.users.user]
      .map(async (credentials) => sessionFor(await loginViaApi(api, credentials))),
  );
});

it('администратор публикует, меняет и удаляет новости', async () => {
  const data = { title: `Объявление ${randomUUID()}`, content: 'Порядок сдачи табеля' };
  await api.post('/news').set('Authorization', employee).send(data).expect(403);
  const { body: created } = await api.post('/news').set('Authorization', admin).send(data).expect(201);
  const item = `/news/${created.id}`;
  try {
    expect(created).toMatchObject({ ...data, author: 'Система' });
    expect((await api.get(item).set('Authorization', employee).expect(200)).body).toMatchObject(data);
    expect((await api.get('/news').set('Authorization', employee).expect(200)).body).toContainEqual(expect.objectContaining(data));

    const edited = { title: `${data.title} (обновлено)`, content: 'Новый срок сдачи табеля' };
    await api.put(item).set('Authorization', employee).send(edited).expect(403);
    await api.delete(item).set('Authorization', employee).expect(403);
    expect((await api.put(item).set('Authorization', admin).send(edited).expect(200)).body).toMatchObject(edited);
    expect((await api.get(item).set('Authorization', employee).expect(200)).body).toMatchObject(edited);
  } finally {
    await api.delete(item).set('Authorization', admin).expect(200);
  }
  await api.get(item).set('Authorization', employee).expect(404);
  await api.put(item).set('Authorization', admin).send(data).expect(404);
  await api.delete(item).set('Authorization', admin).expect(404);
  await api.get('/news/invalid').set('Authorization', employee).expect(400);
  await api.put('/news/invalid').set('Authorization', admin).send(data).expect(400);
  await api.delete('/news/invalid').set('Authorization', admin).expect(400);
});

it.each([
  { rating: 0, text: 'Ниже минимальной оценки' },
  { rating: 6, text: 'Выше максимальной оценки' },
  { rating: 4, text: '' },
  { rating: '4', text: 'Оценка не число' },
])('отклоняет некорректный отзыв %#', async (body) => {
  await api.post('/feedback').set('Authorization', employee).send(body).expect(400);
});

it('сотрудник оставляет отзыв, а администратор модерирует его', async () => {
  const data = { text: `Предложение по табелю ${randomUUID()}`, rating: 4 };
  await api.post('/feedback').send(data).expect(401);
  const { body: created } = await api.post('/feedback').set('Authorization', employee).send(data).expect(201);
  const item = `/feedback/${created.id}`;
  try {
    expect(created).toMatchObject({ ...data, isRead: false });
    for (const path of ['/feedback', '/feedback/unread', item]) {
      await api.get(path).set('Authorization', employee).expect(403);
    }
    await api.put(`${item}/read`).set('Authorization', employee).expect(403);
    await api.delete(item).set('Authorization', employee).expect(403);

    expect((await api.get(item).set('Authorization', admin).expect(200)).body).toMatchObject(data);
    const review = expect.objectContaining({ id: created.id, ...data });
    const readQueue = () => api.get('/feedback/unread').set('Authorization', admin).expect(200);
    expect((await api.get('/feedback').set('Authorization', admin).expect(200)).body).toContainEqual(review);
    expect((await readQueue()).body).toContainEqual(review);
    expect((await api.put(`${item}/read`).set('Authorization', admin).expect(200)).body.isRead).toBe(true);
    expect((await readQueue()).body).not.toContainEqual(review);
    expect((await api.put(`${item}/unread`).set('Authorization', admin).expect(200)).body.isRead).toBe(false);
    expect((await readQueue()).body).toContainEqual(review);
  } finally {
    await api.delete(item).set('Authorization', admin).expect(200);
  }
  await api.get(item).set('Authorization', admin).expect(404);
  await api.get('/feedback/invalid').set('Authorization', admin).expect(400);
  await api.put('/feedback/invalid/read').set('Authorization', admin).expect(400);
  await api.put('/feedback/invalid/unread').set('Authorization', admin).expect(400);
  await api.delete('/feedback/invalid').set('Authorization', admin).expect(400);
});
