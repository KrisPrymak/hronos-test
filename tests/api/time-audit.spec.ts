import { resolve } from 'node:path';

import { prepareTimeFixture } from '../../fixtures/time-fixture';

const backendRoot = process.env.HRONOS_BACKEND_ROOT;
const databaseTest = backendRoot ? it : it.skip;

databaseTest('журнал PostgreSQL фиксирует создание, изменение и удаление табеля с правильным автором', async () => {
  const { DB_HOST, DATABASE_URL, POSTGRES_URL } = process.env;
  expect(['127.0.0.1', 'localhost', '::1']).toContain(DB_HOST);
  expect(process.env.DB_DATABASE).toMatch(/^hronos_(?:test(?:_[\w]+)?|coverage_\d+)$/);
  expect(DATABASE_URL || POSTGRES_URL).toBeFalsy();

  const { default: database } = require(resolve(backendRoot!, 'dist/database/data-source.js'));
  await database.initialize();
  try {
    const fixture = await prepareTimeFixture();
    try {
      const first = { date: '2026-03-02', hours: 2.25, projectId: fixture.projectId };
      const last = { ...first, date: '2026-03-03', hours: 5.5 };
      const { api, employee, colleague } = fixture;
      const entry = await fixture.addEntry(employee.authorization, first.date, first.hours);
      const endpoint = `/time-tracking/${entry.id}`;
      await api.put(endpoint).set('Authorization', colleague.authorization).send({ hours: 8 }).expect(404);
      await api.put(endpoint).set('Authorization', employee.authorization).send({ hours: last.hours, date: last.date }).expect(200);
      await api.delete(endpoint).set('Authorization', employee.authorization).expect(200);

      const changes = await database.query(
        'SELECT action, "actorId", before, after FROM time_entry_change WHERE "entryId" = $1 ORDER BY id',
        [entry.id],
      );
      expect(changes).toEqual([
        { action: 'create', actorId: employee.id, before: null, after: first },
        { action: 'update', actorId: employee.id, before: first, after: last },
        { action: 'delete', actorId: employee.id, before: last, after: null },
      ]);
    } finally {
      await fixture.cleanup();
    }
  } finally {
    await database.destroy();
  }
});
