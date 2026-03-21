import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, vehiclesTable, emergencyContactsTable, medicalIdTable } from "@workspace/db/schema";
import { GetBystanderInfoParams, BystanderPingParams, BystanderPingBody, BystanderEmergencyParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { sendSms } from "../lib/messaging";
import { bystanderPingSmsBody, bystanderEmergencySmsBody } from "../lib/templates";

const router: IRouter = Router();

/* ─── Bystander ping rate limiter: 3 per IP+rokneId per hour ─── */
interface RateBucket { count: number; resetAt: number }
const bystanderRateMap = new Map<string, RateBucket>();
const BYSTANDER_RATE_WINDOW_MS = 60 * 60 * 1000; /* 1 hour */
const BYSTANDER_RATE_MAX = 3;

function checkBystanderRateLimit(ip: string, rokneId: string): boolean {
  const key = `${ip}::${rokneId}`;
  const now = Date.now();
  const bucket = bystanderRateMap.get(key);
  if (!bucket || now > bucket.resetAt) {
    bystanderRateMap.set(key, { count: 1, resetAt: now + BYSTANDER_RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= BYSTANDER_RATE_MAX) return false;
  bucket.count++;
  return true;
}

function decryptField(value: string): string {
  try {
    return Buffer.from(value, "base64").toString("utf8");
  } catch {
    return value;
  }
}

router.get("/v/:rokneId", async (req, res) => {
  const parsed = GetBystanderInfoParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const { rokneId } = parsed.data;

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.rokneId, rokneId));

  if (!vehicle) {
    res.status(404).json({ error: "not_found", message: "No vehicle found with that ROKNE-ID" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, vehicle.userId));

  res.json({
    rokneId: vehicle.rokneId,
    plateNumber: vehicle.plateNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    year: vehicle.year,
    ownerName: user?.name?.split(" ")[0] ?? "Owner",
  });
});

router.post("/v/:rokneId/ping", async (req, res) => {
  const paramsParsed = BystanderPingParams.safeParse(req.params);
  const bodyParsed = BystanderPingBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "invalid_request", message: "Invalid parameters" });
    return;
  }

  const { rokneId } = paramsParsed.data;
  const { eventType, message, bystanderPhone } = bodyParsed.data;

  const clientIp =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ??
    req.socket.remoteAddress ??
    "unknown";

  if (!checkBystanderRateLimit(clientIp, rokneId)) {
    res.status(429).json({
      error: "rate_limited",
      message: "To protect owner privacy, message limits have been reached.",
    });
    return;
  }

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.rokneId, rokneId));
  if (!vehicle) {
    res.status(404).json({ error: "not_found", message: "Vehicle not found" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, vehicle.userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "Owner not found" });
    return;
  }

  const ownerPhone = decryptField(user.phoneEncrypted);

  const eventLabels: Record<string, string> = {
    message: message ?? "General notice",
    blocked_exit: "Your vehicle is blocking an exit",
    lights_on: "Your lights are on",
    window_open: "Your window is open",
  };

  const note = message ?? eventLabels[eventType] ?? eventType;
  const appLink = `${req.protocol}://${req.get("host")}`;
  const smsBody = bystanderPingSmsBody({
    plateNumber: vehicle.plateNumber,
    note,
    appLink,
  });

  const result = await sendSms(ownerPhone, smsBody, { rokneId, eventType, bystanderPhone }, req.log);

  res.json({
    success: result.ok,
    message: result.simulated
      ? `[DEV] Simulated SMS to ${ownerPhone}: ${smsBody}`
      : `Owner notified via SMS`,
    simulated: result.simulated,
  });
});

router.post("/v/:rokneId/emergency", async (req, res) => {
  const parsed = BystanderEmergencyParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const { rokneId } = parsed.data;

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.rokneId, rokneId));
  if (!vehicle) {
    res.status(404).json({ error: "not_found", message: "Vehicle not found" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, vehicle.userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "Owner not found" });
    return;
  }

  const [medical] = await db.select().from(medicalIdTable).where(eq(medicalIdTable.userId, vehicle.userId));

  const contacts = await db
    .select()
    .from(emergencyContactsTable)
    .where(eq(emergencyContactsTable.userId, vehicle.userId))
    .orderBy(emergencyContactsTable.order);

  const smsBody = bystanderEmergencySmsBody({
    userName: user.name ?? "A ROKNE user",
    plateNumber: vehicle.plateNumber,
  });

  const smsPromises = contacts.map((c) =>
    sendSms(c.phone, smsBody, { rokneId, trigger: "bystander_emergency", vehicleId: vehicle.id }, req.log)
  );

  await Promise.allSettled(smsPromises);

  const criticalInfo = medical?.criticalInfoEncrypted
    ? decryptField(medical.criticalInfoEncrypted)
    : null;

  res.json({
    success: true,
    ownerName: user.name,
    bloodType: medical?.bloodType ?? null,
    allergies: medical?.allergies ?? null,
    criticalInfo,
    iceContacts: contacts.map((c) => ({ name: c.name, relation: c.relation, phone: c.phone })),
    simulated: !process.env["TWILIO_ACCOUNT_SID"],
    message: `Emergency alert sent to ${contacts.length} ICE contacts.`,
  });
});

export default router;
