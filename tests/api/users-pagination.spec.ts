import { testData } from '../../fixtures/test-data';
import { createApiClient } from '../../utils/api-client';
import { loginViaApi, sessionFor } from '../../utils/api-auth';

const api = createApiClient(testData.apiBaseUrl);

describe('Пагинация сотрудников', () => {
  let authorization: string;

  beforeAll(async () => {
    authorization = sessionFor(await loginViaApi(api, testData.users.user));
  });

  it('возвращает последовательные страницы без повторов', async () => {
    const first = await api.get('/users').set('Authorization', authorization).query({ limit: 1 }).expect(200);
    const second = await api.get('/users').set('Authorization', authorization).query({ page: 2, limit: 1 }).expect(200);
    expect(first.body).toEqual({
      users: [expect.objectContaining({ id: expect.any(Number) })],
      page: 1, limit: 1, total: expect.any(Number), totalPages: expect.any(Number),
    });
    expect(second.body.users).toHaveLength(1);
    expect(second.body.users[0].id).toBeGreaterThan(first.body.users[0].id);
  });

  it.each([{ page: -1 }, { page: '1.1' }, { limit: 101 }, { limit: 0 }])(
    'отклоняет недопустимые параметры %o',
    async (query) => {
      await api.get('/users').set('Authorization', authorization).query(query).expect(400);
    },
  );
});
