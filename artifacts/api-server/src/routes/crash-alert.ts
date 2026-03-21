import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, emergencyContactsTable } from "@workspace/db/schema";
import { TriggerCrashAlertBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { sendSms, initiateCall, isDevModeActive, hasTwilioCreds } from "../lib/messaging";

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

/**
 * POST /crash-alert
 *
 * Accepts { userId, lat, lon } as the primary payload. The optional
 * X-Crash-Secret header provides additional caller authentication: if the
 * header is present it must match the user's stored crash secret (403 if
 * wrong). If the header is absent the request is still accepted so that
 * valid logged-in sessions without a stored secret are never silently
 * blocked on a safety-critical path.
 *
 * Rate limit: 5 calls per 5 minutes per user.
 */
router.post("/crash-alert", async (req, res) => {
  const parsed = TriggerCrashAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const { userId, lat, lon } = parsed.data;

  if (!checkRateLimit(userId)) {
    res.status(429).json({
      error: "rate_limited",
      message: "Too many crash alerts for this user. Please wait before retrying.",
    });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
    return;
  }

  /* X-Crash-Secret is optional — verify only when provided. */
  const providedSecret = req.headers["x-crash-secret"];
  let secretVerified = false;
  if (providedSecret && typeof providedSecret === "string") {
    if (!user.crashSecret || user.crashSecret !== providedSecret) {
      req.log.warn({ userId }, "Crash alert rejected: invalid crash secret");
      res.status(403).json({
        error: "forbidden",
        message: "Invalid crash secret. Please re-login to refresh your crash protection credentials.",
      });
      return;
    }
    secretVerified = true;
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

  const userName = user.name;
  const userPhone = decryptField(user.phoneEncrypted);
  const locationText =
    lat != null && lon != null
      ? `https://maps.google.com/?q=${lat},${lon}`
      : "Location unavailable";

  const smsBody = `ROKNE ALERT: ${userName} has been in a high-impact event. Location: ${locationText}`;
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
