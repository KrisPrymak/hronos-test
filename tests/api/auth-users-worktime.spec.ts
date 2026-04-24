import { testData } from "../../fixtures/test-data";
import { createApiClient } from "../../utils/api-client";

const api = createApiClient(testData.apiBaseUrl);

function extractJwtToken(payload: unknown, text?: string): string {
  if (typeof text === "string" && text.split(".").length === 3)
    return text.trim();
  if (typeof payload === "string" && payload.split(".").length === 3)
    return payload.trim();

  if (!payload || typeof payload !== "object") {
    throw new Error("Login response is not an object/string");
  }

  const obj = payload as Record<string, unknown>;

  const candidates = ["access_token", "accessToken", "token", "jwt"];
  for (const key of candidates) {
    const v = obj[key];
    if (typeof v === "string" && v.split(".").length === 3) return v;
  }

  for (const v of Object.values(obj)) {
    if (typeof v === "string" && v.split(".").length === 3) return v;
  }

  throw new Error(
    `JWT token not found in body keys: ${Object.keys(obj).join(", ")}`,
  );
}

describe("API: users/auth/work-time", () => {
  it("POST /auth/login возвращает токен", async () => {
    const res = await api
      .post("/auth/login")
      .send({
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      })
      .expect((r) => {
        if (r.status !== 200 && r.status !== 201) {
          throw new Error(`Unexpected status: ${r.status}`);
        }
      });

    const token = extractJwtToken(res.body, res.text);
    expect(typeof token).toBe("string");
  });

  it("GET /users возвращает список пользователей", async () => {
    const login = await api
      .post("/auth/login")
      .send({
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      })
      .expect((r) => {
        if (r.status !== 200 && r.status !== 201) {
          throw new Error(`Unexpected status: ${r.status}`);
        }
      });

    const token = extractJwtToken(login.body, login.text);

    const res = await api
      .get("/users")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(res.body).toBeDefined();
  });

  it("GET /work-time возвращает данные учета времени", async () => {
    const login = await api
      .post("/auth/login")
      .send({
        email: testData.users.admin.email,
        password: testData.users.admin.password,
      })
      .expect((r) => {
        if (r.status !== 200 && r.status !== 201) {
          throw new Error(`Unexpected status: ${r.status}`);
        }
      });

    const token = extractJwtToken(login.body, login.text);

    // В текущем проекте "учет рабочего времени" реализован как /time-tracking.
    const res = await api
      .get("/time-tracking")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(res.body).toBeDefined();
  });
});
