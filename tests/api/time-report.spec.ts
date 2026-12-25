import { testData } from '../../fixtures/test-data';
import { prepareTimeFixture } from '../../fixtures/time-fixture';
import { loginViaApi, sessionFor } from '../../utils/api-auth';

it('группирует часы сотрудника по проекту и учитывает обе границы отчёта', async () => {
  const fixture = await prepareTimeFixture();
  const { api, employee, projectId, projectName, addEntry } = fixture;
  try {
    await addEntry(employee.authorization, '2026-02-01', 2.25);
    await addEntry(employee.authorization, '2026-02-28', 1.5);
    await addEntry(employee.authorization, '2026-03-01', 9);

    const query = { from: '2026-02-01', to: '2026-02-28' };
    await api.get('/reports/time-tracking/json').set('Authorization', employee.authorization)
      .query(query).expect(403);

    const admin = sessionFor(await loginViaApi(api, testData.users.admin));
    const response = await api.get('/reports/time-tracking/json').set('Authorization', admin)
      .query(query).expect(200);
    expect(response.body.filter((row: { projectId: number }) => row.projectId === projectId)).toEqual([
      { userId: employee.id, employee: 'Сотрудник А', projectId, project: projectName, hours: 3.75 },
    ]);
  } finally {
    await fixture.cleanup();
  }
});

it('сохраняет историю табеля после архивации проекта', async () => {
  const fixture = await prepareTimeFixture();
  const { api, superAdmin, employee, projectId, projectName, addEntry } = fixture;
  try {
    await addEntry(employee.authorization, '2026-04-01', 4);
    await api.delete(`/projects/${projectId}`).set('Authorization', superAdmin).expect(200);
    const projects = await api.get('/projects').set('Authorization', superAdmin).expect(200);
    expect(projects.body).not.toContainEqual(expect.objectContaining({ id: projectId }));

    const history = await api.get('/time-tracking/my').set('Authorization', employee.authorization).expect(200);
    expect(history.body).toEqual([
      expect.objectContaining({ hours: 4, project: expect.objectContaining({ name: projectName }) }),
    ]);

    const report = await api.get('/reports/time-tracking/json').set('Authorization', superAdmin)
      .query({ from: '2026-04-01', to: '2026-04-01' }).expect(200);
    expect(report.body).toContainEqual(expect.objectContaining({ projectId, project: projectName, hours: 4 }));
  } finally {
    await fixture.cleanup();
  }
});
