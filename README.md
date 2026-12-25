# hronos-test

Небольшой TypeScript-фреймворк для автотестов HRonos:
- UI-тесты на Playwright
- API-тесты на Jest + Supertest
- отчеты через Allure

## Что нужно перед запуском

- Node.js 22+ (рекомендуется LTS)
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

3. Скопируйте `.env.example` в `.env` и заполните реквизиты изолированного тестового окружения.

4. Запустите нужные тесты (см. раздел ниже).

## Переменные окружения

Для запуска обязательны адреса используемых сервисов и реквизиты задействованных тестовых аккаунтов.
Значения из окружения процесса имеют приоритет над `.env`. В CI передавайте пароли через секреты.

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

- Проверка типов:

  ```bash
  npm run typecheck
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
