const request = require("supertest");
const bcrypt = require("bcryptjs");
const app = require("../src/app");
const User = require("../src/models/User");

const payload = {
  title: "Sample",
  statement: "This is a valid problem statement long enough",
  difficulty: "Easy",
  tags: ["array"],
  samples: [{ input: "1", output: "1" }],
  hiddenTests: [{ input: "2", output: "2" }],
};

async function tokenFor(role) {
  const passwordHash = await bcrypt.hash("Pass1234", 10);
  const user = await User.create({
    name: `${role} User`,
    email: `${role.toLowerCase()}@example.com`,
    passwordHash,
    role,
  });
  const login = await request(app).post("/api/auth/login").send({ email: user.email, password: "Pass1234" });
  return login.body.accessToken;
}

describe("Problem permissions", () => {
  test("non-admin cannot create problem", async () => {
    const token = await tokenFor("USER");
    const res = await request(app).post("/api/problems").set("Authorization", `Bearer ${token}`).send(payload);
    expect(res.statusCode).toBe(403);
  });

  test("admin can CRUD problem", async () => {
    const token = await tokenFor("ADMIN");

    const create = await request(app).post("/api/problems").set("Authorization", `Bearer ${token}`).send(payload);
    expect(create.statusCode).toBe(201);

    const problemId = create.body._id;

    const update = await request(app)
      .put(`/api/problems/${problemId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ...payload, title: "Updated" });
    expect(update.statusCode).toBe(200);
    expect(update.body.title).toBe("Updated");

    const del = await request(app).delete(`/api/problems/${problemId}`).set("Authorization", `Bearer ${token}`);
    expect(del.statusCode).toBe(200);
  });
});
