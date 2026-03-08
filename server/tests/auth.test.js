const request = require("supertest");
const app = require("../src/app");

describe("Auth flow", () => {
  test("register, login, refresh", async () => {
    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "test@example.com",
      password: "Strong123",
    });

    expect(registerRes.statusCode).toBe(201);
    expect(registerRes.body.accessToken).toBeDefined();
    expect(registerRes.headers["set-cookie"]).toBeDefined();

    const loginRes = await request(app).post("/api/auth/login").send({
      email: "test@example.com",
      password: "Strong123",
    });

    expect(loginRes.statusCode).toBe(200);
    const cookie = loginRes.headers["set-cookie"][0];

    const refreshRes = await request(app).post("/api/auth/refresh").set("Cookie", cookie);
    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.accessToken).toBeDefined();
  });
});
