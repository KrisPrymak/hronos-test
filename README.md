# hronos-test

Небольшой TypeScript-фреймворк для автотестов HRonos:
- UI-тесты на Playwright
- API-тесты на Jest + Supertest
- отчеты через Allure

## Что нужно перед запуском

- Node.js 20+ (рекомендуется LTS)
- npm 10+

Проверка версий:

```bash
node -v
npm -v
```

## Быстрый старт

1. Установите зависимости:

   ```bash
   npm install
   ```

2. Установите браузер для Playwright:

   ```bash
   npx playwright install chromium
   ```

3. (Опционально) создайте `.env` и задайте свои переменные окружения.

4. Запустите нужные тесты (см. раздел ниже).

## Переменные окружения

Проект работает с дефолтными значениями, но для реального окружения лучше переопределить их в `.env` или в CI.

```bash
UI_BASE_URL=https://hronos-fe.vercel.app
API_BASE_URL=https://hronos-be.vercel.app

SUPERADMIN_EMAIL=superadmin@hronos.com
SUPERADMIN_PASSWORD=password111

ADMIN_EMAIL=maria_ivanova_admin@hronos.com
ADMIN_PASSWORD=password111

USER_EMAIL=anton_petrov_user@hronos.com
USER_PASSWORD=password111

LOG_LEVEL=info
```

## Команды

- UI-тесты (headless):

  ```bash
  npm run test:ui
  ```

- UI-тесты (headed):

  ```bash
  npm run test:ui:headed
  ```

- API-тесты:

  ```bash
  npm run test:api
  ```

- Unit-тесты:

  ```bash
  npm run test:unit
  ```

## Allure отчеты

После прогона тестов:

```bash
npm run allure:generate
npm run allure:open
```

## Структура проекта

- `tests/ui` — UI и интеграционные тесты Playwright
- `tests/api` — API-тесты Jest
- `pages` — Page Object'ы
- `fixtures` — тестовые данные и конфигурация
- `utils` — утилиты (логгер, env, API-клиент)
