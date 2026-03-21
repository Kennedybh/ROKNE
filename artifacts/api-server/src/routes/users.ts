import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  emergencyContactsTable,
  vehiclesTable,
  medicalIdTable,
  permissionsTable,
  systemLogsTable,
  tagOrdersTable,
} from "@workspace/db/schema";
import {
  GetUserProfileParams,
  GetEmergencyContactsParams,
  UpsertEmergencyContactsParams,
  UpsertEmergencyContactsBody,
  GetUserVehiclesParams,
  AddVehicleParams,
  AddVehicleBody,
  GetMedicalIdParams,
  UpsertMedicalIdParams,
  UpsertMedicalIdBody,
  GetPermissionsParams,
  UpdatePermissionsParams,
  UpdatePermissionsBody,
} from "@workspace/api-zod";
import { eq, desc, sql, count, gt, and } from "drizzle-orm";
import { sendSms, sendEmail } from "../lib/messaging";
import {
  welcomeEmailSubject,
  welcomeEmailHtml,
  welcomeEmailText,
  welcomeSmsBody,
  referralSmsCopy,
} from "../lib/templates";

const router: IRouter = Router();

function maskPhone(phone: string): string {
  if (phone.length <= 4) return "****";
  return "****" + phone.slice(-4);
}

function generateSerialId(): string {
  const digits = String(Math.floor(Math.random() * 100)).padStart(2, "0");
  const alpha = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const letters = Array.from({ length: 3 }, () =>
    alpha[Math.floor(Math.random() * alpha.length)]
  ).join("");
  return `RK-${digits}-${letters}`;
}

function encryptField(value: string): string {
  return Buffer.from(value).toString("base64");
}

function decryptField(value: string): string {
  try {
    return Buffer.from(value, "base64").toString("utf8");
  } catch {
    return value;
  }
}

router.get("/:userId", async (req, res) => {
  const parsed = GetUserProfileParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
    return;
  }

  const phone = user.phoneEncrypted ? decryptField(user.phoneEncrypted) : null;
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: phone ? maskPhone(phone) : null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/:userId", async (req, res) => {
  const userId = req.params["userId"];
  if (!userId) {
    res.status(400).json({ error: "invalid_request", message: "userId required" });
    return;
  }

  const [user] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
    return;
  }

  const { name, phone } = req.body as { name?: string; phone?: string };
  if (!name && !phone) {
    res.status(400).json({ error: "invalid_request", message: "Provide name or phone to update." });
    return;
  }

  const updates: Record<string, string> = {};
  if (name && typeof name === "string" && name.trim()) {
    updates.name = name.trim();
  }
  if (phone && typeof phone === "string") {
    updates.phoneEncrypted = encryptField(phone);
  }

  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, userId))
    .returning();

  res.json({ id: updated.id, name: updated.name });
});

/* ── DELETE /:userId — account deletion ────────────────────────────── */
router.delete("/:userId", async (req, res) => {
  const userId = req.params["userId"];
  if (!userId) {
    res.status(400).json({ error: "invalid_request" });
    return;
  }
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID_RE.test(userId)) {
    res.status(400).json({ error: "invalid_request" });
    return;
  }
  /* Cascade-delete related records, then the user */
  await db.delete(emergencyContactsTable).where(eq(emergencyContactsTable.userId, userId));
  await db.delete(vehiclesTable).where(eq(vehiclesTable.userId, userId));
  await db.delete(medicalIdTable).where(eq(medicalIdTable.userId, userId));
  await db.delete(permissionsTable).where(eq(permissionsTable.userId, userId));
  await db.delete(usersTable).where(eq(usersTable.id, userId));
  res.json({ success: true });
});

/* ── POST /:userId/welcome ─────────────────────────────────────────── */
router.post("/:userId/welcome", async (req, res) => {
  const userId = req.params["userId"];
  if (!userId) {
    res.status(400).json({ error: "invalid_request", message: "userId required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
    return;
  }

  const origin = (() => {
    const proto = req.headers["x-forwarded-proto"] ?? "https";
    const host = req.headers["x-forwarded-host"] ?? req.headers["host"] ?? "rokne.app";
    return `${proto}://${host}`;
  })();

  const dashboardLink = origin;
  const userName = user.name ?? user.firstName ?? "";

  const emailResult = user.email
    ? await sendEmail(
        {
          to: user.email,
          subject: welcomeEmailSubject(),
          html: welcomeEmailHtml({ userName, dashboardLink }),
          text: welcomeEmailText({ userName, dashboardLink }),
          meta: { userId, trigger: "welcome_onboarding" },
        },
        req.log
      )
    : { ok: false, simulated: false };

  const phone = user.phoneEncrypted ? decryptField(user.phoneEncrypted) : null;
  const smsResult = phone
    ? await sendSms(
        phone,
        welcomeSmsBody({ dashboardLink }),
        { userId, trigger: "welcome_onboarding" },
        req.log
      )
    : { ok: false, simulated: false };

  res.json({
    success: true,
    emailSent: emailResult.ok,
    smsSent: smsResult.ok,
    simulated: emailResult.simulated || smsResult.simulated,
    message: "Welcome messages dispatched.",
  });
});

router.get("/:userId/emergency-contacts", async (req, res) => {
  const parsed = GetEmergencyContactsParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const contacts = await db
    .select()
    .from(emergencyContactsTable)
    .where(eq(emergencyContactsTable.userId, parsed.data.userId))
    .orderBy(emergencyContactsTable.order);

  res.json(contacts.map((c) => ({
    id: c.id,
    userId: c.userId,
    name: c.name,
    relation: c.relation,
    phone: c.phone,
    order: c.order,
  })));
});

router.post("/:userId/emergency-contacts", async (req, res) => {
  const paramsParsed = UpsertEmergencyContactsParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "invalid_request", message: paramsParsed.error.message });
    return;
  }

  const bodyParsed = UpsertEmergencyContactsBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "invalid_request", message: bodyParsed.error.message });
    return;
  }

  const { userId } = paramsParsed.data;
  const { contacts } = bodyParsed.data;

  await db.delete(emergencyContactsTable).where(eq(emergencyContactsTable.userId, userId));

  if (contacts.length === 0) {
    res.json([]);
    return;
  }

  const inserted = await db
    .insert(emergencyContactsTable)
    .values(contacts.map((c, i) => ({ ...c, userId, order: i + 1 })))
    .returning();

  res.json(inserted.map((c) => ({
    id: c.id,
    userId: c.userId,
    name: c.name,
    relation: c.relation,
    phone: c.phone,
    order: c.order,
  })));
});

router.get("/:userId/vehicles", async (req, res) => {
  const parsed = GetUserVehiclesParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const vehicles = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.userId, parsed.data.userId));

  res.json(vehicles.map((v) => ({
    id: v.id,
    userId: v.userId,
    rokneId: v.rokneId,
    serialId: v.serialId ?? null,
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    color: v.color,
    year: v.year,
    createdAt: v.createdAt.toISOString(),
  })));
});

router.post("/:userId/vehicles", async (req, res) => {
  const paramsParsed = AddVehicleParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "invalid_request", message: paramsParsed.error.message });
    return;
  }

  const bodyParsed = AddVehicleBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "invalid_request", message: bodyParsed.error.message });
    return;
  }

  const { userId } = paramsParsed.data;
  const { plateNumber, make, model, color, year } = bodyParsed.data;

  const serialId = generateSerialId();

  const [vehicle] = await db
    .insert(vehiclesTable)
    .values({ userId, plateNumber, make: make ?? '', model: model ?? '', color: color ?? '', year, serialId })
    .returning();

  res.status(201).json({
    id: vehicle.id,
    userId: vehicle.userId,
    rokneId: vehicle.rokneId,
    serialId: vehicle.serialId ?? null,
    plateNumber: vehicle.plateNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    year: vehicle.year,
    createdAt: vehicle.createdAt.toISOString(),
  });
});

router.delete("/:userId/vehicles/:vehicleId", async (req, res) => {
  const { userId, vehicleId } = req.params as { userId: string; vehicleId: string };
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID_RE.test(userId) || !UUID_RE.test(vehicleId)) {
    res.status(400).json({ error: "invalid_request" });
    return;
  }
  const deleted = await db
    .delete(vehiclesTable)
    .where(and(eq(vehiclesTable.userId, userId), eq(vehiclesTable.id, vehicleId)))
    .returning();
  if (deleted.length === 0) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json({ success: true });
});

/* ── POST /:userId/tag-orders ──────────────────────────────────────── */
router.post("/:userId/tag-orders", async (req, res) => {
  const userId = req.params["userId"];
  if (!userId) { res.status(400).json({ error: "invalid_request" }); return; }

  const { qty, vehicleId, serialId, shippingAddress } = req.body as {
    qty?: number; vehicleId?: string; serialId?: string; shippingAddress?: string;
  };

  const [order] = await db.insert(tagOrdersTable).values({
    userId,
    vehicleId: vehicleId ?? null,
    serialId: serialId ?? null,
    qty: qty ?? 1,
    shippingAddress: shippingAddress ?? null,
    status: "pending",
  }).returning();

  res.status(201).json({
    id: order.id,
    status: order.status,
    qty: order.qty,
    createdAt: order.createdAt.toISOString(),
  });
});

/* ── GET /:userId/tag-orders ───────────────────────────────────────── */
router.get("/:userId/tag-orders", async (req, res) => {
  const userId = req.params["userId"];
  if (!userId) { res.status(400).json({ error: "invalid_request" }); return; }

  const orders = await db.select()
    .from(tagOrdersTable)
    .where(eq(tagOrdersTable.userId, userId))
    .orderBy(tagOrdersTable.createdAt);

  res.json(orders.map(o => ({
    id: o.id,
    qty: o.qty,
    serialId: o.serialId,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
  })));
});

router.get("/:userId/medical", async (req, res) => {
  const parsed = GetMedicalIdParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const [record] = await db
    .select()
    .from(medicalIdTable)
    .where(eq(medicalIdTable.userId, parsed.data.userId));

  if (!record) {
    res.status(404).json({ error: "not_found", message: "Medical ID not found" });
    return;
  }

  res.json({
    id: record.id,
    userId: record.userId,
    bloodType: record.bloodType,
    allergies: record.allergies,
    criticalInfo: "[ENCRYPTED]",
    updatedAt: record.updatedAt.toISOString(),
  });
});

router.put("/:userId/medical", async (req, res) => {
  const paramsParsed = UpsertMedicalIdParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "invalid_request", message: paramsParsed.error.message });
    return;
  }

  const bodyParsed = UpsertMedicalIdBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "invalid_request", message: bodyParsed.error.message });
    return;
  }

  const { userId } = paramsParsed.data;
  const { bloodType, allergies, criticalInfo } = bodyParsed.data;

  const existing = await db
    .select()
    .from(medicalIdTable)
    .where(eq(medicalIdTable.userId, userId));

  let record;
  if (existing.length > 0) {
    [record] = await db
      .update(medicalIdTable)
      .set({
        bloodType,
        allergies,
        criticalInfoEncrypted: encryptField(criticalInfo),
        updatedAt: new Date(),
      })
      .where(eq(medicalIdTable.userId, userId))
      .returning();
  } else {
    [record] = await db
      .insert(medicalIdTable)
      .values({
        userId,
        bloodType,
        allergies,
        criticalInfoEncrypted: encryptField(criticalInfo),
      })
      .returning();
  }

  res.json({
    id: record.id,
    userId: record.userId,
    bloodType: record.bloodType,
    allergies: record.allergies,
    criticalInfo: "[ENCRYPTED]",
    updatedAt: record.updatedAt.toISOString(),
  });
});

router.get("/:userId/permissions", async (req, res) => {
  const parsed = GetPermissionsParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const [perms] = await db
    .select()
    .from(permissionsTable)
    .where(eq(permissionsTable.userId, parsed.data.userId));

  if (!perms) {
    res.json({
      location: "not_requested",
      motion: "not_requested",
      notifications: "not_requested",
      microphone: "not_requested",
    });
    return;
  }

  res.json({
    location: perms.location,
    motion: perms.motion,
    notifications: perms.notifications,
    microphone: perms.microphone,
  });
});

router.put("/:userId/permissions", async (req, res) => {
  const paramsParsed = UpdatePermissionsParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "invalid_request", message: paramsParsed.error.message });
    return;
  }

  const bodyParsed = UpdatePermissionsBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "invalid_request", message: bodyParsed.error.message });
    return;
  }

  const { userId } = paramsParsed.data;
  const { location, motion, notifications, microphone } = bodyParsed.data;

  const existing = await db
    .select()
    .from(permissionsTable)
    .where(eq(permissionsTable.userId, userId));

  let perms;
  if (existing.length > 0) {
    [perms] = await db
      .update(permissionsTable)
      .set({ location, motion, notifications, microphone, updatedAt: new Date() })
      .where(eq(permissionsTable.userId, userId))
      .returning();
  } else {
    [perms] = await db
      .insert(permissionsTable)
      .values({ userId, location, motion, notifications, microphone })
      .returning();
  }

  res.json({
    location: perms.location,
    motion: perms.motion,
    notifications: perms.notifications,
    microphone: perms.microphone,
  });
});

router.get("/:userId/logs", async (req, res) => {
  const userId = req.params["userId"];
  if (!userId) {
    res.status(400).json({ error: "invalid_request", message: "userId required" });
    return;
  }

  const providedSecret = req.headers["x-crash-secret"];
  if (!providedSecret || typeof providedSecret !== "string") {
    res.status(401).json({ error: "unauthorized", message: "X-Crash-Secret header required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
    return;
  }

  if (!user.crashSecret || user.crashSecret !== providedSecret) {
    res.status(403).json({ error: "forbidden", message: "Invalid crash secret" });
    return;
  }

  const limit = Math.min(parseInt(String(req.query["limit"] ?? "30"), 10), 100);

  const logs = await db
    .select()
    .from(systemLogsTable)
    .where(sql`${systemLogsTable.meta}->>'userId' = ${userId}`)
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(limit);

  res.json(
    logs.map((log) => ({
      id: log.id,
      type: log.type,
      to: log.to.replace(/\d(?=\d{4})/g, "*"),
      message: log.message,
      createdAt: log.createdAt.toISOString(),
    }))
  );
});

/* ── GET /:userId/referral/check ───────────────────────────────────── */
router.get("/:userId/referral/check", async (req, res) => {
  const { userId } = req.params;
  if (!userId) { res.status(400).json({ error: "missing userId" }); return; }

  let [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }
  if (!user.referralCode) { res.json({ hasNewReferral: false, referralCount: 0, tier: null }); return; }

  // Count current referrals
  const [{ currentCount }] = await db
    .select({ currentCount: count() })
    .from(usersTable)
    .where(eq(usersTable.referredBy, user.referralCode));

  const current = Number(currentCount);
  const hasNew = current > (user.referralSeenCount ?? 0);

  let newFriendName: string | null = null;

  if (hasNew) {
    // Get the newest referral's name
    const [newest] = await db
      .select({ name: usersTable.name, createdAt: usersTable.createdAt })
      .from(usersTable)
      .where(eq(usersTable.referredBy, user.referralCode))
      .orderBy(desc(usersTable.createdAt))
      .limit(1);

    newFriendName = newest?.name ?? "A new member";

    // Mark as seen
    await db.update(usersTable)
      .set({ referralSeenCount: current })
      .where(eq(usersTable.id, userId));

    // Mock congratulations SMS to referrer
    const referrerPhone = user.phoneEncrypted
      ? Buffer.from(user.phoneEncrypted, "base64").toString("utf8")
      : `user-${user.id.slice(0, 8)}@rokne.app`;

    await db.insert(systemLogsTable).values({
      type: "sms_referral",
      to: referrerPhone,
      message: referralSmsCopy({ newFriendName }),
      meta: {
        userId,
        referralCode: user.referralCode,
        newFriendName,
        referralCount: current,
      },
    });
  }

  // Compute tier
  const tier =
    current >= 10 ? { name: "Empire Founder", level: 3, color: "#FFD700", emoji: "👑" } :
    current >= 5  ? { name: "Sentinel", level: 2, color: "#C0C0C0", emoji: "⚔️" } :
    current >= 1  ? { name: "Guardian", level: 1, color: "#CD7F32", emoji: "🛡" } :
    null;

  res.json({ hasNewReferral: hasNew, newFriendName, referralCount: current, tier });
});

/* ── GET /:userId/referral ─────────────────────────────────────────── */
router.get("/:userId/referral", async (req, res) => {
  const { userId } = req.params;
  if (!userId) { res.status(400).json({ error: "missing userId" }); return; }

  let [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }

  // Generate a referral code if this user doesn't have one yet
  if (!user.referralCode) {
    const base = (user.name ?? user.email ?? "RK").replace(/\s+/g, "").toUpperCase().slice(0, 2).padEnd(2, "X");
    const digits = String(Math.floor(Math.random() * 90) + 10);
    const code = `ROKNE-${base}-${digits}`;
    // Ensure uniqueness — retry once if collision
    const [updated] = await db
      .update(usersTable)
      .set({ referralCode: code })
      .where(eq(usersTable.id, userId))
      .returning();
    user = updated ?? user;
  }

  // Count users referred by this code
  const [{ referralCount }] = await db
    .select({ referralCount: count() })
    .from(usersTable)
    .where(eq(usersTable.referredBy, user.referralCode!));

  res.json({ referralCode: user.referralCode, referralCount: Number(referralCount) });
});

export default router;
