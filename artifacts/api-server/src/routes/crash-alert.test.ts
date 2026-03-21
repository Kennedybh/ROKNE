import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const MOCK_USER_ID = "00000000-0000-0000-0000-000000000001";
const MOCK_CRASH_SECRET = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

const MOCK_USER = {
  id: MOCK_USER_ID,
  name: "Test User",
  email: "test@example.com",
  phoneEncrypted: Buffer.from("+15550001234").toString("base64"),
  crashSecret: MOCK_CRASH_SECRET,
  createdAt: new Date(),
};

/* Fluent query builder mock — supports .select().from().where().orderBy() */
function makeQueryBuilder(result: unknown[]) {
  const builder = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockResolvedValue(result),
    then: (resolve: (v: unknown[]) => void) => Promise.resolve(result).then(resolve),
  };
  return builder;
}

vi.mock("@workspace/db", () => ({
  db: {
    select: vi.fn(),
  },
}));

vi.mock("@workspace/db/schema", () => ({
  usersTable: { id: "id" },
  emergencyContactsTable: { userId: "userId", order: "order" },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((a, b) => ({ col: a, val: b })),
}));

vi.mock("../lib/messaging", () => ({
  isDevModeActive: vi.fn().mockReturnValue(true),
  hasTwilioCreds: vi.fn().mockReturnValue(false),
  sendSms: vi.fn().mockResolvedValue({ ok: true, log: { type: "sms", to: "+15550001234", message: "test" } }),
  initiateCall: vi.fn().mockResolvedValue({ ok: true, log: { type: "call", to: "+15550001234", message: "initiated" } }),
}));

describe("POST /api/crash-alert", () => {
  beforeEach(async () => {
    const { db } = await import("@workspace/db");
    /* Reset only db.select to clear any once-queue from previous tests */
    vi.mocked(db.select).mockReset();
    vi.mocked(db.select)
      .mockReturnValueOnce(makeQueryBuilder([MOCK_USER]) as never)
      .mockReturnValueOnce(makeQueryBuilder([]) as never);
    const { isDevModeActive, hasTwilioCreds } = await import("../lib/messaging");
    vi.mocked(isDevModeActive).mockReturnValue(true);
    vi.mocked(hasTwilioCreds).mockReturnValue(false);
  });

  it("returns 400 when body is invalid", async () => {
    const app = (await import("../app")).default;
    const res = await request(app)
      .post("/api/crash-alert")
      .set("Content-Type", "application/json")
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid_request");
  });

  it("returns 200 (best-effort dispatch) when X-Crash-Secret header is absent", async () => {
    const app = (await import("../app")).default;
    const res = await request(app)
      .post("/api/crash-alert")
      .set("Content-Type", "application/json")
      .send({ userId: MOCK_USER_ID, lat: 37.7749, lon: -122.4194 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.secretVerified).toBe(false);
  });

  it("returns 403 when X-Crash-Secret does not match stored secret", async () => {
    const app = (await import("../app")).default;
    const res = await request(app)
      .post("/api/crash-alert")
      .set("Content-Type", "application/json")
      .set("X-Crash-Secret", "wrong-secret-value-that-is-wrong")
      .send({ userId: MOCK_USER_ID, lat: 37.7749, lon: -122.4194 });
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("forbidden");
  });

  it("returns 200 with simulated dispatch when secret is valid (dev mode)", async () => {
    const app = (await import("../app")).default;
    const res = await request(app)
      .post("/api/crash-alert")
      .set("Content-Type", "application/json")
      .set("X-Crash-Secret", MOCK_CRASH_SECRET)
      .send({ userId: MOCK_USER_ID, lat: 37.7749, lon: -122.4194 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.secretVerified).toBe(true);
    expect(res.body.simulated).toBe(true);
  });

  it("returns 503 when Twilio creds missing and dev mode disabled", async () => {
    const { isDevModeActive, hasTwilioCreds } = await import("../lib/messaging");
    vi.mocked(isDevModeActive).mockReturnValueOnce(false);
    vi.mocked(hasTwilioCreds).mockReturnValueOnce(false);
    const app = (await import("../app")).default;
    const res = await request(app)
      .post("/api/crash-alert")
      .set("Content-Type", "application/json")
      .set("X-Crash-Secret", MOCK_CRASH_SECRET)
      .send({ userId: MOCK_USER_ID, lat: 37.7749, lon: -122.4194 });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe("service_unavailable");
  });
});
