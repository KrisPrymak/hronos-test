import { testData } from '../../fixtures/test-data';
import { createApiClient } from '../../utils/api-client';
import { loginViaApi, sessionFor } from '../../utils/api-auth';

const api = createApiClient(testData.apiBaseUrl);

describe('Авторизация и чтение данных', () => {
  it('выдаёт JWT при входе сотрудника', async () => {
    await loginViaApi(api, testData.users.user);
  });

  it('отклоняет неверный пароль', async () => {
    await api.post('/auth/login')
      .send({ email: testData.users.user.email, password: 'invalid-test-password' })
      .expect(401);
  });

  it('возвращает сотрудников в JSON', async () => {
    const token = await loginViaApi(api, testData.users.user);
    const response = await api.get('/users')
      .set('Authorization', sessionFor(token))
      .expect('Content-Type', /application\/json/)
      .expect(200);
    expect(response.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: expect.any(Number), email: testData.users.user.email }),
    ]));
  });

  it('возвращает только личные записи вошедшего сотрудника', async () => {
    const token = await loginViaApi(api, testData.users.user);
    const response = await api.get('/time-tracking/my')
      .set('Authorization', sessionFor(token))
      .expect('Content-Type', /application\/json/)
      .expect(200);
    const identity = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    expect(Array.isArray(response.body)).toBe(true);
    for (const entry of response.body) {
      expect(entry.userId).toBe(identity.sub);
      expect(entry.hours).toEqual(expect.any(Number));
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
