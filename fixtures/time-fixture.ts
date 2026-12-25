import { randomUUID } from 'node:crypto';

import { createApiClient } from '../utils/api-client';
import { loginViaApi, sessionFor } from '../utils/api-auth';
import { testData } from './test-data';

export type TimeEntry = { id: number; userId: number; projectId: number; date: string; hours: number };

export async function prepareTimeFixture() {
  const api = createApiClient(testData.apiBaseUrl);
  const superAdmin = sessionFor(await loginViaApi(api, testData.users.superAdmin));
  const owner = (await api.get('/users').set('Authorization', superAdmin).expect(200))
    .body.find((user: { email: string }) => user.email === testData.users.superAdmin.email);
  if (!owner) {
    throw new Error('В тестовой базе нет супер-администратора');
  }

  const suffix = randomUUID();
  const projectName = `Табель ${suffix.slice(0, 8)}`;
  const users: { id: number; authorization?: string }[] = [];
  let projectId: number | undefined;

  const createMember = async (label: string, slug: string) => {
    const credentials = { email: `${slug}-${suffix}@example.test`, password: randomUUID() };
    const response = await api.post('/users').set('Authorization', superAdmin)
      .field('name', label)
      .field('email', credentials.email)
      .field('password', credentials.password)
      .field('departmentId', owner.departmentId)
      .field('positionId', owner.positionId)
      .expect(201);
    if (!Number.isInteger(response.body.id)) {
      throw new Error('В ответе создания сотрудника отсутствует ID');
    }
    const user = { id: response.body.id as number, authorization: undefined as string | undefined };
    users.push(user);
    const authorization = sessionFor(await loginViaApi(api, credentials));
    user.authorization = authorization;
    return { ...credentials, id: user.id, authorization };
  };

  const cleanup = async () => {
    const failures: unknown[] = [];
    for (const { id, authorization } of users) {
      try {
        if (authorization) {
          const entries = (await api.get('/time-tracking/my').set('Authorization', authorization).expect(200)).body as TimeEntry[];
          for (const entry of entries) {
            await api.delete(`/time-tracking/${entry.id}`).set('Authorization', authorization).expect(200);
          }
        }
        await api.delete(`/users/${id}`).set('Authorization', superAdmin).expect(200);
      } catch (error) {
        failures.push(error);
      }
    }
    if (projectId !== undefined) {
      try {
        await api.delete(`/projects/${projectId}`).set('Authorization', superAdmin).expect((response) => {
          if (response.status !== 200 && response.status !== 404) {
            throw new Error(`Очистка проекта вернула HTTP ${response.status}`);
          }
        });
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length) {
      throw new AggregateError(failures, 'Не удалось очистить данные сценария табеля');
    }
  };

  try {
    const project = await api.post('/projects').set('Authorization', superAdmin)
      .send({ name: projectName }).expect(201);
    projectId = project.body.id as number;
    const employee = await createMember('Сотрудник А', 'employee');
    const colleague = await createMember('Сотрудник Б', 'colleague');

    const addEntry = async (authorization: string, date: string, hours: number): Promise<TimeEntry> => {
      const response = await api.post('/time-tracking').set('Authorization', authorization)
        .send({ projectId, date, hours }).expect(201);
      return response.body;
    };

    return { api, superAdmin, projectId, projectName, employee, colleague, addEntry, cleanup };
  } catch (error) {
    try {
      await cleanup();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Подготовка сценария табеля не завершилась');
    }
    throw error;
  }
}
