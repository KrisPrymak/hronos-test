import assert from 'node:assert/strict';
import type { UserCreds } from '../fixtures/test-data';
import type { ApiClient } from './api-client';

const jwtPattern = /^[\w-]+\.[\w-]+\.[\w-]+$/;

export async function loginViaApi(api: ApiClient, credentials: UserCreds): Promise<string> {
  const response = await api.post('/auth/login').send(credentials).expect(200);
  assert.match(response.headers['content-type'] ?? '', /^text\/plain\b/i);
  const token = response.text.trim();
  assert.ok(jwtPattern.test(token), 'В ответе входа ожидался JWT');
  return token;
}

export function sessionFor(token: string): string {
  return `Bearer ${token}`;
}
