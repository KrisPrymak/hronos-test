import { prepareTimeFixture } from '../../fixtures/time-fixture';

it('сохраняет аватар своего профиля и возвращает его по ссылке', async () => {
  const fixture = await prepareTimeFixture();
  const { api, employee } = fixture;
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==',
    'base64',
  );

  try {
    const saved = await api.put(`/users/${employee.id}`)
      .set('Authorization', employee.authorization)
      .field('name', 'Обновлённый профиль')
      .attach('file', png, { filename: 'avatar.png', contentType: 'image/png' })
      .expect(200);

    expect(saved.body).toMatchObject({ name: 'Обновлённый профиль', photo: expect.stringMatching(/^\/users\/avatars\//) });
    expect(saved.body).not.toHaveProperty('avatarBytes');
    expect(saved.body).not.toHaveProperty('password');
    const avatar = await api.get(saved.body.photo).expect('Content-Type', /image\/png/).expect(200);
    expect(avatar.body).toEqual(png);
  } finally {
    await fixture.cleanup();
  }
});

it('отклоняет слишком большой или неподдерживаемый аватар и оставляет прежние данные', async () => {
  const fixture = await prepareTimeFixture();
  const { api, employee } = fixture;

  try {
    await api.put(`/users/${employee.id}`).set('Authorization', employee.authorization)
      .field('name', 'Не применять')
      .attach('file', Buffer.from('not a PNG'), { filename: 'wrong.png', contentType: 'image/png' })
      .expect(400);
    await api.put(`/users/${employee.id}`).set('Authorization', employee.authorization)
      .attach('file', Buffer.alloc(2 * 1024 * 1024 + 1), { filename: 'big.png', contentType: 'image/png' })
      .expect(413);
    const profile = await api.get(`/users/${employee.id}`).set('Authorization', employee.authorization).expect(200);
    expect(profile.body).toMatchObject({ name: 'Сотрудник А', photo: null });
    await api.get('/users/avatars/invalid').expect(400);
    await api.get('/users/avatars/00000000-0000-4000-8000-000000000001').expect(404);
  } finally {
    await fixture.cleanup();
  }
});
