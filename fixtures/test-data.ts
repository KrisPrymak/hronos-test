export type UserCreds = {
  email: string;
  password: string;
};

export const testData = {
  uiBaseUrl: process.env.UI_BASE_URL ?? 'https://hronos-fe.vercel.app',
  apiBaseUrl: process.env.API_BASE_URL ?? 'https://hronos-be.vercel.app',
  users: {
    superAdmin: {
      email: process.env.SUPERADMIN_EMAIL ?? 'superadmin@hronos.com',
      password: process.env.SUPERADMIN_PASSWORD ?? 'password111'
    },
    admin: {
      email: process.env.ADMIN_EMAIL ?? 'maria_ivanova_admin@hronos.com',
      password: process.env.ADMIN_PASSWORD ?? 'password111'
    },
    user: {
      email: process.env.USER_EMAIL ?? 'anton_petrov_user@hronos.com',
      password: process.env.USER_PASSWORD ?? 'password111'
    }
  } satisfies Record<string, UserCreds>
} as const;

