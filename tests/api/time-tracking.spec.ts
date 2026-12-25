import { prepareTimeFixture } from '../../fixtures/time-fixture';
import { testData } from '../../fixtures/test-data';
import { loginViaApi, sessionFor } from '../../utils/api-auth';

describe('Личный табель сотрудника', () => {
  let fixture: Awaited<ReturnType<typeof prepareTimeFixture>>;

  beforeAll(async () => {
    fixture = await prepareTimeFixture();
  });

  afterAll(async () => {
    await fixture?.cleanup();
  });

  it('сохраняет, изменяет и удаляет собственную запись', async () => {
    const { api, employee, projectId, addEntry } = fixture;
    const entry = await addEntry(employee.authorization, '2026-03-01', 8.25);
    expect(entry).toMatchObject({ userId: employee.id, projectId, date: '2026-03-01', hours: 8.25 });

    const updated = await api.put(`/time-tracking/${entry.id}`)
      .set('Authorization', employee.authorization)
      .send({ hours: 7.5, date: '2026-03-02' }).expect(200);
    expect(updated.body).toMatchObject({ id: entry.id, hours: 7.5, date: '2026-03-02' });

    const before = await api.get('/time-tracking/my').set('Authorization', employee.authorization)
      .query({ from: '2026-03-01', to: '2026-03-02' }).expect(200);
    expect(before.body).toContainEqual(expect.objectContaining({ id: entry.id, hours: 7.5 }));

    await api.delete(`/time-tracking/${entry.id}`).set('Authorization', employee.authorization).expect(200);
    const after = await api.get('/time-tracking/my').set('Authorization', employee.authorization).expect(200);
    expect(after.body).not.toContainEqual(expect.objectContaining({ id: entry.id }));
  });

  it('разделяет записи двух сотрудников и доступ администратора', async () => {
    const { api, employee, colleague, projectId, addEntry } = fixture;
    const mine = await addEntry(employee.authorization, '2026-03-04', 2);
    const other = await addEntry(colleague.authorization, '2026-03-04', 4);
    const personal = await api.get('/time-tracking/my').set('Authorization', employee.authorization).expect(200);
    expect(personal.body).toEqual([expect.objectContaining({ id: mine.id, userId: employee.id })]);

    await api.get('/time-tracking').set('Authorization', employee.authorization).expect(403);
    await api.get(`/time-tracking/project/${projectId}`).set('Authorization', employee.authorization).expect(403);
    await api.get(`/time-tracking/user/${colleague.id}`).set('Authorization', employee.authorization).expect(403);
    await api.put(`/time-tracking/${other.id}`).set('Authorization', employee.authorization)
      .send({ hours: 5 }).expect(404);
    await api.delete(`/time-tracking/${other.id}`).set('Authorization', employee.authorization).expect(404);
    const colleagueEntries = await api.get('/time-tracking/my').set('Authorization', colleague.authorization).expect(200);
    expect(colleagueEntries.body).toEqual([expect.objectContaining({ id: other.id, hours: 4 })]);

    const admin = sessionFor(await loginViaApi(api, testData.users.admin));
    const all = await api.get(`/time-tracking/project/${projectId}`).set('Authorization', admin).expect(200);
    const company = await api.get('/time-tracking').set('Authorization', admin).expect(200);
    expect(company.body).toContainEqual(expect.objectContaining({ id: mine.id, userId: employee.id }));
    const byUser = await api.get(`/time-tracking/user/${employee.id}`).set('Authorization', admin)
      .query({ from: '2026-03-04' }).expect(200);
    expect(byUser.body).toContainEqual(expect.objectContaining({ id: mine.id }));
    expect(byUser.body).not.toContainEqual(expect.objectContaining({ id: other.id }));
    const ownByUser = await api.get(`/time-tracking/user/${employee.id}`).set('Authorization', employee.authorization)
      .query({ to: '2026-03-03' }).expect(200);
    expect(ownByUser.body).not.toContainEqual(expect.objectContaining({ id: mine.id }));
    expect(all.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: mine.id }),
      expect.objectContaining({ id: other.id }),
    ]));
  });


  it.each([
    { date: '2026-02-29', hours: 2 },
    { date: '2026-03-08T00:00:00Z', hours: 2 },
    { date: '2026-03-08', hours: 0 },
    { date: '2026-03-08', hours: 24.01 },
    { date: '2026-03-08', hours: 1.125 },
  ])('отклоняет запись %o', async (entry) => {
    const { api, employee, projectId } = fixture;
    await api.post('/time-tracking').set('Authorization', employee.authorization)
      .send({ ...entry, projectId }).expect(400);
  });

  it('не создаёт запись без проекта или после удаления исходной записи', async () => {
    const { api, employee, addEntry } = fixture;
    await api.post('/time-tracking').set('Authorization', employee.authorization)
      .send({ projectId: 2147483647, date: '2026-03-01', hours: 2 }).expect(404);
    const entry = await addEntry(employee.authorization, '2026-03-09', 3);
    await api.delete(`/time-tracking/${entry.id}`).set('Authorization', employee.authorization).expect(200);
    await api.put(`/time-tracking/${entry.id}`).set('Authorization', employee.authorization)
      .send({ hours: 4 }).expect(404);
    await api.delete(`/time-tracking/${entry.id}`).set('Authorization', employee.authorization).expect(404);
  });

  it('отклоняет обратный период табеля', async () => {
    const { api, employee } = fixture;
    await api.get('/time-tracking/my').set('Authorization', employee.authorization)
      .query({ from: '2026-03-20', to: '2026-03-19' }).expect(400);
  });

});
