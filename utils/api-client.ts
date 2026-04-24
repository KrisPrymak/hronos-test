import supertest from 'supertest';

export type ApiClient = ReturnType<typeof supertest>;

export function createApiClient(apiBaseUrl: string): ApiClient {
  return supertest(apiBaseUrl);
}

