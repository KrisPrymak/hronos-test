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
- `tests/api` — HTTP-контракты Jest и проверки данных в PostgreSQL
- `tests/backend` — модульные тесты бэкенда и проверка полного цикла миграций
- `pages` — Page Object'ы
- `fixtures` — тестовые данные и конфигурация
- `utils` — утилиты (логгер, env, API-клиент)

## Сквозная проверка в GitHub Actions

Workflow «Проверки Хроноса» запускается при обновлении `main`, на pull request
и вручную. Он создаёт отдельную PostgreSQL, проверяет откат и повторное
применение миграций, загружает синтетические данные, запускает NestJS и Vite
Preview, затем выполняет модульные, HTTP- и браузерные тесты. Например,
проверка восстановления пароля использует реальный API и тестовый почтовый
ящик. Письма в почтовый сервис не отправляются.

Для ручного запуска можно выбрать ветку, тег или SHA бэкенда и фронтенда.
По умолчанию используются `HRONOS_BE_REF` и `HRONOS_FE_REF` из Actions
Variables либо `main`. Если checkout связанных репозиториев требует отдельной
авторизации, добавьте `HRONOS_CHECKOUT_TOKEN` с правами чтения.

### Результаты покрытия

| Отчёт | Откуда берутся данные |
| --- | --- |
| `coverage/backend/index.html` | V8 в NestJS и при проверке модулей и миграций. Источники восстанавливаются по картам сборки. |
| `coverage/frontend/index.html` | V8 в Chromium для собранного фронтенда с картами исходников. |
| `coverage/api-operations.json` | Успешные вызовы HTTP-клиента, сопоставленные со всеми опубликованными методами и путями OpenAPI. |

В каталоги фронтенда и бэкенда также пишутся машиночитаемые отчёты V8
и LCOV. Исходники без выполненного кода учитываются с нулевым покрытием.
Отдельно измеряются строки, ветви, функции и выражения. Например, успешный
вызов каждой операции OpenAPI даёт 100% покрытия операций, а процент ветвей
показывает, сколько альтернативных сценариев действительно выполнено.
CI требует минимум 90% покрытия строк фронтенда, 97% бэкенда и успешный
сценарий для каждой операции OpenAPI. Артефакт `hronos-test-results` можно
скачать на странице прогона Actions.

### Полный локальный прогон

Используйте Node.js 22.18+ и отдельную пустую PostgreSQL с реквизитами,
выделенными для тестирования. Адреса и пароли задайте по `.env.example`.

1. Соберите бэкенд командой `npm run build`. Запустите из этого репозитория
   `npm run test:migrations` с абсолютным `HRONOS_BACKEND_ROOT`. Скрипт
   принимает только локальную тестовую базу с именем `hronos_test`
   или `hronos_test_…`. Затем выполните `npm run seed:test` в бэкенде.
2. Запустите бэкенд через `node --require <hronos-test>/scripts/backend-coverage.cjs --require <hronos-test>/scripts/mock-mail.cjs dist/main`.
   Передайте Node.js абсолютные `NODE_V8_COVERAGE` и `HRONOS_TEST_MAILBOX`.
   Для почтового сценария задайте `RESEND_API_KEY` фиктивным значением,
   `PASSWORD_RESET_FROM` тестовым адресом и `FRONTEND_URL` адресом Vite Preview.
3. Соберите фронтенд командой `npm run build -- --sourcemap` с `VITE_API_URL`,
   затем запустите `npm run preview`. В тестовом репозитории выполните
   `npm run test:unit`, `npm run test:api -- --runInBand` и `npm run test:ui`.
   Передайте процессу тестов тот же `HRONOS_TEST_MAILBOX`, путь
   `HRONOS_UI_COVERAGE_DIR` для браузера и `HRONOS_API_OPERATIONS_LOG` для API.
   Если нужно объединить данные модульных тестов и миграций с покрытием API,
   задайте для этих процессов тот же `NODE_V8_COVERAGE`.
4. Выполните `npm run coverage:api`, пока API запущен. Затем остановите
   тестовый процесс NestJS сигналом SIGTERM и выполните
   `npm run coverage -- backend <hronos-be> <NODE_V8_COVERAGE>` и
   `npm run coverage -- frontend <hronos-fe> <HRONOS_UI_COVERAGE_DIR>`.
   Для каждого нового прогона используйте пустые каталоги исходных данных.
