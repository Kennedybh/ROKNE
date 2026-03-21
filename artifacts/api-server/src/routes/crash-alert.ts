import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, emergencyContactsTable } from "@workspace/db/schema";
import { TriggerCrashAlertBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { sendSms, initiateCall, isDevModeActive, hasTwilioCreds } from "../lib/messaging";
import { crashAlertSmsBody } from "../lib/templates";

const router: IRouter = Router();

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX = 5;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count++;
  return true;
}

function decryptField(value: string): string {
  try {
    return Buffer.from(value, "base64").toString("utf8");
  } catch {
    return value;
  }
}

router.post("/crash-alert", async (req, res) => {
  const parsed = TriggerCrashAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const { userId, lat, lon } = parsed.data;

  // Require X-Crash-Secret before any DB work — absent or wrong secret blocks dispatch.
  // The secret is stored in the client's auth context on login/register and is always
  // present in normal flow; this prevents unauthorized SMS/call fanout by any caller
  // who knows a victim's userId but does not have their crash credential.
  const providedSecret = req.headers["x-crash-secret"];
  if (!providedSecret || typeof providedSecret !== "string") {
    res.status(401).json({
      error: "unauthorized",
      message: "X-Crash-Secret header is required. Please re-login to refresh your crash protection credentials.",
    });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
    return;
  }

  if (!user.crashSecret || user.crashSecret !== providedSecret) {
    req.log.warn({ userId }, "Crash alert rejected: invalid crash secret");
    res.status(403).json({
      error: "forbidden",
      message: "Invalid crash secret. Please re-login to refresh your crash protection credentials.",
    });
    return;
  }

  const secretVerified = true;

  if (!checkRateLimit(userId)) {
    res.status(429).json({
      error: "rate_limited",
      message: "Too many crash alerts for this user. Please wait before retrying.",
    });
    return;
  }

  if (!isDevModeActive() && !hasTwilioCreds()) {
    req.log.warn("Twilio credentials not configured and ROKNE_DEV_MODE is not enabled");
    res.status(503).json({
      error: "service_unavailable",
      message:
        "SMS/call service not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, or enable ROKNE_DEV_MODE=true for simulation.",
    });
    return;
  }

  const contacts = await db
    .select()
    .from(emergencyContactsTable)
    .where(eq(emergencyContactsTable.userId, userId))
    .orderBy(emergencyContactsTable.order);

  const userPhone = decryptField(user.phoneEncrypted);
  const locationText =
    lat != null && lon != null
      ? `https://maps.google.com/?q=${lat},${lon}`
      : "Location unavailable";

  const smsBody = crashAlertSmsBody({ userName: user.name ?? "A ROKNE user", locationLink: locationText });
  const meta = { userId, lat, lon, trigger: "kinetic_guardian" };

  const simulated = isDevModeActive();
  const simulatedLogs: { type: string; to: string; message: string }[] = [];
  let smsSent = 0;
  let callInitiated = false;

  const smsResults = await Promise.allSettled(
    contacts.map((c) => sendSms(c.phone, smsBody, meta, req.log))
  );
  for (const r of smsResults) {
    if (r.status === "fulfilled" && r.value.ok) {
      smsSent++;
      if (r.value.log) simulatedLogs.push(r.value.log);
    }
  }

  const callResult = await initiateCall(userPhone, meta, req.log);
  callInitiated = callResult.ok;
  if (callResult.log) simulatedLogs.push(callResult.log);

  req.log.info({ userId, smsSent, callInitiated, simulated }, "Crash alert dispatched");

  const modeLabel = simulated ? "[DEV MODE] Simulated" : "Live";
  res.json({
    success: true,
    smsSent,
    callInitiated,
    simulated,
    secretVerified,
    message: `${modeLabel}: ${smsSent} SMS sent, call ${callInitiated ? "initiated" : "failed"}.`,
    logs: simulated ? simulatedLogs : [],
  });
});

export default router;
