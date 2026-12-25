const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

function backend(module) {
  return require(path.resolve(process.env.HRONOS_BACKEND_ROOT, 'dist', module + '.js'));
}

test('кодирование CSV сохраняет кавычки, разделители, переносы строк и пустые значения', () => {
  const { toCsv } = backend('reports/report-csv');
  assert.equal(toCsv([['Имя', 'Описание'], ['а,б', 'первая\n"вторая"'], [12, ''], ['=формула', '\tтекст']]), [
    '"Имя","Описание"',
    '"а,б","первая\n""вторая"""',
    '12,""',
    `"'=формула","'\tтекст"`,
    '',
  ].join('\r\n'));
});

test('без настроек доставки восстановление сообщает о временной недоступности', async (context) => {
  const { AuthService } = backend('auth/auth.service');
  const previous = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  context.after(() => {
    if (previous !== undefined) process.env.RESEND_API_KEY = previous;
  });
  const auth = new AuthService(undefined, undefined);
  await assert.rejects(auth.forgotPassword('employee@example.test'), { status: 503 });
});

test('отозванная ссылка не меняет пароль, даже если успела пройти предварительную проверку', async () => {
  const { AuthService } = backend('auth/auth.service');
  const service = {
    hasValidResetToken: async () => true,
    consumeResetToken: async () => false,
  };
  const auth = new AuthService(undefined, service);
  await assert.rejects(auth.resetPassword('a'.repeat(64), 'test-password'), { status: 400 });
});

test('проверяет форматы изображений по сигнатуре и отклоняет неподдерживаемые файлы', () => {
  const { readAvatar } = backend('upload/avatar-file');
  assert.equal(readAvatar(), undefined);
  for (const [bytes, mime] of [
    [Buffer.from('89504e470d0a1a0a', 'hex'), 'image/png'],
    [Buffer.from('ffd8ff', 'hex'), 'image/jpeg'],
    [Buffer.from('GIF87a'), 'image/gif'],
    [Buffer.from('GIF89a'), 'image/gif'],
  ]) {
    assert.deepEqual(readAvatar({ buffer: bytes }), { bytes, mime });
  }
  assert.throws(() => readAvatar({ buffer: Buffer.from('not an image') }), { status: 400 });
});

test('не возвращает ошибку PostgreSQL как ошибку связанного сотрудника без подтверждения причины', async () => {
  for (const [module, className, remove] of [
    ['department/department.service', 'DepartmentService', 'deleteDepartment'],
    ['position/position.service', 'PositionService', 'deletePosition'],
  ]) {
    const unexpected = new Error('test repository unavailable');
    const repository = {
      findOne: async () => ({ id: 1 }),
      remove: async () => { throw unexpected; },
    };
    const Service = backend(module)[className];
    await assert.rejects(new Service(repository)[remove](1), (error) => error === unexpected);
  }
});
