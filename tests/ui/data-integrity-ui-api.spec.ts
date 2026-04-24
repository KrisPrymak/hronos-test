import { expect, request, test } from "@playwright/test";
import { testData } from "../../fixtures/test-data";
import { EmployeesPage } from "../../pages/employees.page";
import { LoginPage } from "../../pages/login.page";
import { MyWorkTimePage } from "../../pages/my-work-time.page";
import { NewsPage } from "../../pages/news.page";
import { ProjectsPage } from "../../pages/projects.page";
import { logger } from "../../utils/logger";

type AnyRecord = Record<string, unknown>;

function extractJwtFromText(text: string): string {
  const token = text.trim();
  if (token.split(".").length !== 3)
    throw new Error("JWT token is not in response text");
  return token;
}

function normalizeListPayload(payload: unknown): AnyRecord[] {
  if (Array.isArray(payload)) return payload as AnyRecord[];
  if (payload && typeof payload === "object") {
    const obj = payload as AnyRecord;
    const candidates = [
      obj.data,
      obj.items,
      obj.users,
      obj.results,
      obj.projects,
      obj.news,
    ];
    for (const c of candidates) {
      if (Array.isArray(c)) return c as AnyRecord[];
    }
  }
  throw new Error("Unknown list response shape");
}

function isoToRuDate(iso: string): string | undefined {
  // "2025-11-28" -> "28.11.2025"
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return undefined;
  const [, y, mm, dd] = m;
  return `${dd}.${mm}.${y}`;
}

test.describe("Целостность данных: БД→API→UI", () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.login(
      testData.users.admin.email,
      testData.users.admin.password,
    );
  });

  test('данные из GET /users отображаются в таблице "Сотрудники"', async ({
    page,
  }) => {
    logger.info("Fetch expected data via API (/users)");
    const apiContext = await request.newContext({
      baseURL: testData.apiBaseUrl,
    });

    const loginRes = await apiContext.post("/auth/login", {
      data: {
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      },
    });
    expect([200, 201]).toContain(loginRes.status());

    const token = extractJwtFromText(await loginRes.text());

    const usersRes = await apiContext.get("/users", {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(usersRes.status()).toBe(200);

    const usersPayload = await usersRes.json();
    const users = normalizeListPayload(usersPayload);
    expect(users.length).toBeGreaterThan(0);

    const firstUser =
      users.find((u) => typeof u.email === "string") ?? users[0];
    const expectedEmail =
      typeof firstUser.email === "string" ? firstUser.email : undefined;
    const expectedName =
      typeof firstUser.name === "string" ? firstUser.name : undefined;

    logger.info("Open UI and navigate to Employees");
    const employeesPage = new EmployeesPage(page);
    await employeesPage.openFromMenu();
    await employeesPage.expectTableVisible();

    logger.info("Assert that UI table contains API data");
    if (expectedEmail) {
      await expect(
        page.getByText(expectedEmail, { exact: false }),
      ).toBeVisible();
    } else if (expectedName) {
      await expect(
        page.getByText(expectedName, { exact: false }),
      ).toBeVisible();
    } else {
      // fallback: таблица не пустая
      await expect(employeesPage.table.first()).toBeVisible();
    }

    await apiContext.dispose();
  });

  test('данные из GET /projects отображаются в "Проектная деятельность"', async ({
    page,
  }) => {
    logger.info("Fetch expected data via API (/projects)");
    const apiContext = await request.newContext({
      baseURL: testData.apiBaseUrl,
    });

    const loginRes = await apiContext.post("/auth/login", {
      data: {
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      },
    });
    expect([200, 201]).toContain(loginRes.status());
    const token = extractJwtFromText(await loginRes.text());

    const projectsRes = await apiContext.get("/projects", {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(projectsRes.status()).toBe(200);

    const projectsPayload = await projectsRes.json();
    const projects = normalizeListPayload(projectsPayload);
    expect(projects.length).toBeGreaterThan(0);

    const firstProject =
      projects.find((p) => typeof p.name === "string") ?? projects[0];
    const expectedProjectName =
      typeof firstProject.name === "string" ? firstProject.name : undefined;

    logger.info("Open UI and navigate to Projects");
    const projectsPage = new ProjectsPage(page);
    await projectsPage.openFromMenu();
    await projectsPage.expectContentVisible();

    if (expectedProjectName) {
      await expect(
        page.getByText(expectedProjectName, { exact: false }),
      ).toBeVisible();
    } else {
      await expect(projectsPage.content.first()).toBeVisible();
    }

    await apiContext.dispose();
  });

  test('данные из GET /news отображаются в разделе "Новости"', async ({
    page,
  }) => {
    logger.info("Fetch expected data via API (/news)");
    const apiContext = await request.newContext({
      baseURL: testData.apiBaseUrl,
    });

    const loginRes = await apiContext.post("/auth/login", {
      data: {
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      },
    });
    expect([200, 201]).toContain(loginRes.status());
    const token = extractJwtFromText(await loginRes.text());

    const newsRes = await apiContext.get("/news", {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(newsRes.status()).toBe(200);

    const newsPayload = await newsRes.json();
    const newsList = normalizeListPayload(newsPayload);
    expect(newsList.length).toBeGreaterThan(0);

    const firstNews =
      newsList.find((n) => typeof n.title === "string") ?? newsList[0];
    const expectedTitle =
      typeof firstNews.title === "string" ? firstNews.title : undefined;

    logger.info("Open UI and navigate to News");
    const newsPage = new NewsPage(page);
    await newsPage.openFromMenu();
    await newsPage.expectContentVisible();

    if (expectedTitle) {
      await expect(
        page.getByText(expectedTitle, { exact: false }),
      ).toBeVisible();
    } else {
      await expect(newsPage.tableOrList.first()).toBeVisible();
    }

    await apiContext.dispose();
  });

  test('данные из GET /time-tracking/my отображаются в "Мое рабочее время" (минимальная проверка)', async ({
    page,
  }) => {
    logger.info("Fetch expected data via API (/time-tracking/my)");
    const apiContext = await request.newContext({
      baseURL: testData.apiBaseUrl,
    });

    const loginRes = await apiContext.post("/auth/login", {
      data: {
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      },
    });
    expect([200, 201]).toContain(loginRes.status());
    const token = extractJwtFromText(await loginRes.text());

    const myRes = await apiContext.get("/time-tracking/my", {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(myRes.status()).toBe(200);

    const myPayload = await myRes.json();
    const entries = normalizeListPayload(myPayload);

    logger.info("Open UI and navigate to My Work Time");
    const myWorkTimePage = new MyWorkTimePage(page);
    await myWorkTimePage.openFromMenu();
    await myWorkTimePage.expectTableVisible();

    // В UI формат может отличаться (даты/часы/проекты), поэтому базово проверяем:
    // - если есть записи в API, то UI таблица должна содержать хотя бы одно числовое значение часов или дату.
    if (entries.length > 0) {
      const first = entries[0] ?? {};
      const expectedHours =
        typeof first.hours === "number"
          ? String(first.hours)
          : typeof first.time === "number"
            ? String(first.time)
            : undefined;
      const expectedDateIso =
        typeof first.date === "string" ? first.date : undefined;
      const expectedDateRu = expectedDateIso
        ? isoToRuDate(expectedDateIso)
        : undefined;

      if (expectedHours) {
        await expect(
          page.getByText(expectedHours, { exact: false }),
        ).toBeVisible();
      } else if (expectedDateRu) {
        await expect(
          page.getByRole("cell", { name: expectedDateRu }).first(),
        ).toBeVisible();
      } else {
        await expect(myWorkTimePage.table.first()).toBeVisible();
      }
    } else {
      await expect(myWorkTimePage.table.first()).toBeVisible();
    }

    await apiContext.dispose();
  });
});
