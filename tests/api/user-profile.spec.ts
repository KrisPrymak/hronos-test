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
