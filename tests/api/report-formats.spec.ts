import { randomUUID } from 'node:crypto';

import { testData } from '../../fixtures/test-data';
import { loginViaApi, sessionFor } from '../../utils/api-auth';
import { createApiClient } from '../../utils/api-client';

const api = createApiClient(testData.apiBaseUrl);

it('выгружает сотрудников, проекты и отзывы в JSON и CSV по договорённому формату', async () => {
  const [admin, employee] = await Promise.all(
    [testData.users.admin, testData.users.user].map(async (user) => sessionFor(await loginViaApi(api, user))),
  );
  const data = { rating: 5, text: `Проверка "${randomUUID()}", строка 1\nстрока 2` };
  const { body: feedback } = await api.post('/feedback').set('Authorization', employee).send(data).expect(201);
  const resources = [
    { name: 'users', header: 'ID,Имя,Email,Департамент', json: { email: testData.users.user.email }, csv: testData.users.user.email },
    { name: 'projects', header: 'ID,Название,Описание', json: { name: 'Тестовый проект' }, csv: 'Тестовый проект' },
    { name: 'feedback', header: 'ID,Сотрудник,Рейтинг,Текст,Прочитан,Дата создания', json: { id: feedback.id, ...data }, csv: `"${data.text.replaceAll('"', '""')}"` },
  ];

  try {
    for (const resource of resources) {
      const endpoint = `/reports/${resource.name}`;
      const json = await api.get(`${endpoint}/json`).set('Authorization', admin).expect(200).expect('Content-Type', /json/);
      expect(json.body).toContainEqual(expect.objectContaining(resource.json));
      const csv = await api.get(`${endpoint}/csv`).set('Authorization', admin).expect(200).expect('Content-Type', /text\/csv/);
      expect(csv.headers['content-disposition']).toBe(`attachment; filename="${resource.name}-report.csv"`);
      expect(csv.text.trimStart().split(/\r?\n/, 1)[0]).toBe(resource.header.split(',').map((column) => `"${column}"`).join(','));
      expect(csv.text).toContain(resource.csv);
      await api.get(`${endpoint}/json`).set('Authorization', employee).expect(403);
      await api.get(`${endpoint}/csv`).set('Authorization', employee).expect(403);
    }
    await api.get('/reports/time-tracking/json').set('Authorization', admin).expect(400);
    await api.get('/reports/time-tracking/json').query({ from: '2025-03-20', to: '2025-03-01' }).set('Authorization', admin).expect(400);
  } finally {
    await api.delete(`/feedback/${feedback.id}`).set('Authorization', admin).expect(200);
  }
});
