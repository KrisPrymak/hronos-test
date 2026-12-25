import { requiredBaseUrl, requiredEnv } from '../utils/env';

export type UserCreds = { email: string; password: string };

export const testData = {
  get uiBaseUrl() {
    return requiredBaseUrl('UI_BASE_URL');
  },
  get apiBaseUrl() {
    return requiredBaseUrl('API_BASE_URL');
  },
  users: {
    get superAdmin(): UserCreds {
      return {
        email: requiredEnv('SUPERADMIN_EMAIL'),
        password: requiredEnv('SUPERADMIN_PASSWORD'),
      };
    },
    get admin(): UserCreds {
      return {
        email: requiredEnv('ADMIN_EMAIL'),
        password: requiredEnv('ADMIN_PASSWORD'),
      };
    },
    get user(): UserCreds {
      return {
        email: requiredEnv('USER_EMAIL'),
        password: requiredEnv('USER_PASSWORD'),
      };
    },
  },
} as const;
