import { prepareTimeFixture } from '../../fixtures/time-fixture';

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
});
