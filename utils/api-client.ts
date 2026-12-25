import { appendFileSync } from 'node:fs';
import supertest from 'supertest';

export type ApiClient = ReturnType<typeof supertest>;

export function createApiClient(apiBaseUrl: string): ApiClient {
  const client = supertest(apiBaseUrl);
  const operationLog = process.env.HRONOS_API_OPERATIONS_LOG;
  if (!operationLog) return client;

  for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    const request = client[method].bind(client);
    client[method] = (path: string) => request(path).on('response', ({ status }) => {
      if (status >= 200 && status < 300) {
        appendFileSync(operationLog, JSON.stringify({
          method: method.toUpperCase(),
          path: new URL(path, apiBaseUrl).pathname,
        }) + '\n');
      }
    });
  }
  return client;
}
