import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

if (existsSync('.env')) {
  loadEnvFile('.env');
}

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(`Укажите ${name} для тестового окружения`);
  }
  return value;
}

export function requiredBaseUrl(name: string): string {
  const url = new URL(requiredEnv(name));
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error(`Укажите HTTP(S)-адрес без учётных данных в ${name}`);
  }
  return url.href.replace(/\/$/, '');
}
