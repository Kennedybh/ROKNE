import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, emergencyContactsTable } from "@workspace/db/schema";
import { TriggerCrashAlertBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import twilio from "twilio";

const router: IRouter = Router();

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

  const accountSid = process.env["TWILIO_ACCOUNT_SID"];
  const authToken = process.env["TWILIO_AUTH_TOKEN"];
  const fromNumber = process.env["TWILIO_FROM_NUMBER"];

  if (!accountSid || !authToken || !fromNumber) {
    req.log.warn("Twilio credentials not configured — crash alert not sent");
    res.status(503).json({
      error: "service_unavailable",
      message: "SMS/call service not configured. Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER.",
    });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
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

  const client = twilio(accountSid, authToken);

  let smsSent = 0;
  let callInitiated = false;

  const smsPromises = contacts.map(async (contact) => {
    try {
      await client.messages.create({
        body: smsBody,
        from: fromNumber,
        to: contact.phone,
      });
      smsSent++;
    } catch (err) {
      req.log.error({ err, contactId: contact.id }, "Failed to send SMS to ICE contact");
    }
  });

  await Promise.allSettled(smsPromises);

  try {
    await client.calls.create({
      url: "http://demo.twilio.com/docs/voice.xml",
      from: fromNumber,
      to: userPhone,
    });
    callInitiated = true;
  } catch (err) {
    req.log.error({ err }, "Failed to initiate responsiveness call to user");
  }

  req.log.info({ userId, smsSent, callInitiated }, "Crash alert dispatched");

  res.json({
    success: true,
    smsSent,
    callInitiated,
    message: `Alert dispatched: ${smsSent} SMS sent, call ${callInitiated ? "initiated" : "failed"}.`,
  });
});

export default router;
