import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

describe("WazLink Admin API", () => {
  let token = "";
  let createdUserId = null;
  let createdTransactionId = null;

  beforeAll(async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "admin123" });
    expect(res.status).toBe(200);
    token = res.body.data.token;
  });

  afterAll(async () => {
    if (createdTransactionId) {
      await prisma.transaction.deleteMany({ where: { id: createdTransactionId } });
    }
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    await prisma.$disconnect();
  });

  it("GET / returns health check", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("POST /api/v1/auth/login rejects malformed payload via Zod", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ username: 123, password: "" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/v1/dashboard/stats requires auth and returns stats", async () => {
    const unauth = await request(app).get("/api/v1/dashboard/stats");
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .get("/api/v1/dashboard/stats")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("totalUsers");
    expect(res.body.data).toHaveProperty("monthlyTargetProgress");
  });

  it("GET /api/v1/transactions supports pagination and export CSV", async () => {
    const res = await request(app)
      .get("/api/v1/transactions?page=1&limit=5")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.items.length).toBeLessThanOrEqual(5);
    expect(res.body.data.meta.page).toBe(1);
    expect(res.body.data.counts).toHaveProperty("all");

    const csvRes = await request(app)
      .get("/api/v1/transactions/export")
      .set("Authorization", `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
  });

  it("supports full User CRUD and Transaction creation/verification lifecycle", async () => {
    const uniqueEmail = `test.${Date.now()}@example.com`;
    const createUser = await request(app)
      .post("/api/v1/users")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Test User Vitest",
        email: uniqueEmail,
        phone: "628111222333",
        status: "ACTIVE",
      });
    expect(createUser.status).toBe(201);
    createdUserId = createUser.body.data.id;

    const updateUser = await request(app)
      .patch(`/api/v1/users/${createdUserId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Test User Updated",
        email: uniqueEmail,
        phone: "628111222444",
        status: "ACTIVE",
      });
    expect(updateUser.status).toBe(200);
    expect(updateUser.body.data.name).toBe("Test User Updated");

    const createTrx = await request(app)
      .post("/api/v1/transactions")
      .set("Authorization", `Bearer ${token}`)
      .field("userId", String(createdUserId))
      .field("amount", "125000");
    expect(createTrx.status).toBe(201);
    createdTransactionId = createTrx.body.data.id;

    // Cannot delete user with existing transactions
    const blockedDelete = await request(app)
      .delete(`/api/v1/users/${createdUserId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(blockedDelete.status).toBe(409);

    // Reject without reason fails Zod
    const badReject = await request(app)
      .patch(`/api/v1/transactions/${createdTransactionId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "REJECTED" });
    expect(badReject.status).toBe(400);

    // Approve transaction succeeds and records verifiedBy
    const approve = await request(app)
      .patch(`/api/v1/transactions/${createdTransactionId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "APPROVED" });
    expect(approve.status).toBe(200);
    expect(approve.body.data.status).toBe("APPROVED");
    expect(approve.body.data.verifiedBy).toBeTruthy();

    // Double verification returns 409
    const doubleApprove = await request(app)
      .patch(`/api/v1/transactions/${createdTransactionId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "APPROVED" });
    expect(doubleApprove.status).toBe(409);
  });

  it("protects /api/v1/uploads/:filename with auth", async () => {
    const unauth = await request(app).get("/api/v1/uploads/dummy-proof.jpeg");
    expect(unauth.status).toBe(401);

    const auth = await request(app)
      .get("/api/v1/uploads/dummy-proof.jpeg")
      .set("Authorization", `Bearer ${token}`);
    expect(auth.status).toBe(200);
  });
});
