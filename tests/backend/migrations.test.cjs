const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

test('миграции создают схему, откатываются на пустой БД и применяются повторно', async () => {
  const { DB_HOST, DB_DATABASE, DATABASE_URL, POSTGRES_URL, HRONOS_BACKEND_ROOT } = process.env;
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(DB_HOST));
  assert.match(DB_DATABASE ?? '', /^hronos_(?:test(?:_[\w]+)?|coverage_\d+)$/);
  assert.ok(!DATABASE_URL && !POSTGRES_URL, 'Для проверки миграций используется только отдельная локальная база');
  const { default: database } = require(path.resolve(HRONOS_BACKEND_ROOT, 'dist/database/data-source.js'));

  await database.initialize();
  try {
    const tables = async () => (await database.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migrations' ORDER BY tablename",
    )).map(({ tablename }) => tablename);
    assert.deepEqual(await tables(), [], 'База для проверки миграций должна быть пустой');
    const applied = await database.runMigrations();
    assert.equal(applied.length, database.migrations.length);
    assert.ok(applied.length > 0);
    const migratedTables = await tables();
    assert.ok(migratedTables.includes('time_entry_change'));
    assert.ok(migratedTables.includes('user'));

    for (const migration of applied) {
      await database.undoLastMigration();
      assert.ok(migration.name);
    }
    assert.deepEqual(await tables(), []);
    assert.deepEqual((await database.runMigrations()).map(({ name }) => name), applied.map(({ name }) => name));
    assert.deepEqual(await tables(), migratedTables);
    assert.deepEqual(await database.runMigrations(), []);
  } finally {
    await database.destroy();
  }
});
