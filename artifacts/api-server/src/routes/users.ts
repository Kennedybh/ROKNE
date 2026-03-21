import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  emergencyContactsTable,
  vehiclesTable,
  medicalIdTable,
  permissionsTable,
  systemLogsTable,
} from "@workspace/db/schema";
import {
  RegisterUserBody,
  LoginUserBody,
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
import { eq, desc, sql } from "drizzle-orm";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { sendSms, sendEmail, isDevModeActive, hasTwilioCreds } from "../lib/messaging";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const hashBuffer = Buffer.from(hash, "hex");
  const suppliedHash = (await scryptAsync(password, salt, 64)) as Buffer;
  return timingSafeEqual(hashBuffer, suppliedHash);
}

const router: IRouter = Router();

function maskPhone(phone: string): string {
  if (phone.length <= 4) return "****";
  return "****" + phone.slice(-4);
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

router.post("/register", async (req, res) => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const { name, email, phone, password } = parsed.data;

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(409).json({ error: "conflict", message: "User with this email already exists" });
    return;
  }

  const passwordHash = await hashPassword(password);

  const [user] = await db.insert(usersTable).values({
    name,
    email,
    phoneEncrypted: encryptField(phone),
    passwordHash,
  }).returning();

  await db.insert(permissionsTable).values({
    userId: user.id,
    location: "not_requested",
    motion: "not_requested",
    notifications: "not_requested",
    microphone: "not_requested",
  });

  res.status(201).json({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: maskPhone(phone),
    crashSecret: user.crashSecret,
    createdAt: user.createdAt.toISOString(),
  });

  /* ── Post-registration welcome messages (non-blocking) ─────────── */
  const canSend = hasTwilioCreds() || isDevModeActive();
  const domain = process.env["REPLIT_DEV_DOMAIN"]
    ? `https://${process.env["REPLIT_DEV_DOMAIN"]}`
    : "https://rokne.com";
  const dashboardUrl = `${domain}/`;
  const firstName = name.split(" ")[0] ?? name;

  if (canSend) {
    const smsBody =
      `ROKNE: Your Identity Core is now active. 🛡️\n\n` +
      `Your vehicle privacy and Kinetic Guardian modules are ready for setup. ` +
      `Tap here to register your first vehicle and generate your Secure QR Tag: ${dashboardUrl}\n\n` +
      `Welcome to the future of automotive safety.`;

    sendSms(phone, smsBody, { userId: user.id, event: "welcome" }, req.log).catch(
      (err) => req.log.error({ err }, "Welcome SMS failed")
    );
  }

  const emailHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Welcome to ROKNE</title>
</head>
<body style="margin:0;padding:0;background:#020617;font-family:'Inter',Arial,sans-serif;color:#94A3B8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#020617;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="padding:0 0 32px;text-align:center;">
          <p style="font-family:'Montserrat',Arial,sans-serif;font-weight:800;font-size:28px;letter-spacing:0.14em;color:#E2E8F0;margin:0;">ROKNE</p>
          <p style="font-size:11px;letter-spacing:0.2em;color:#475569;margin:6px 0 0;text-transform:uppercase;">Vehicle Privacy &amp; Kinetic Safety</p>
        </td></tr>

        <!-- Body card -->
        <tr><td style="background:rgba(15,23,42,0.9);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:40px 36px;">

          <p style="font-size:16px;color:#E2E8F0;margin:0 0 8px;">Hello ${firstName},</p>
          <p style="font-size:15px;color:#94A3B8;margin:0 0 28px;line-height:1.7;">
            Welcome to ROKNE. You have successfully joined a global network dedicated to Vehicle Privacy and Kinetic Safety.
          </p>
          <p style="font-size:15px;color:#94A3B8;margin:0 0 28px;line-height:1.7;">
            Your account is now the central hub for your vehicle's digital defense. Here is what you can do right now:
          </p>

          <!-- Step 1 -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
            <tr>
              <td width="44" valign="top" style="padding-top:2px;">
                <div style="width:36px;height:36px;border-radius:10px;background:rgba(34,211,238,0.08);border:1px solid rgba(34,211,238,0.2);text-align:center;line-height:36px;">
                  <span style="font-size:16px;">🚗</span>
                </div>
              </td>
              <td style="padding-left:14px;">
                <p style="font-family:'Montserrat',Arial,sans-serif;font-weight:700;font-size:14px;color:#E2E8F0;margin:0 0 4px;">Activate Your Privacy Shield</p>
                <p style="font-size:13px;color:#64748B;margin:0;line-height:1.6;">Register your vehicle's make and plate number to generate your unique ROKNE QR Tag. This allows bystanders to contact you without ever seeing your real phone number.</p>
              </td>
            </tr>
          </table>

          <!-- Step 2 -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
            <tr>
              <td width="44" valign="top" style="padding-top:2px;">
                <div style="width:36px;height:36px;border-radius:10px;background:rgba(34,211,238,0.08);border:1px solid rgba(34,211,238,0.2);text-align:center;line-height:36px;">
                  <span style="font-size:16px;">⚡</span>
                </div>
              </td>
              <td style="padding-left:14px;">
                <p style="font-family:'Montserrat',Arial,sans-serif;font-weight:700;font-size:14px;color:#E2E8F0;margin:0 0 4px;">Enable Kinetic Guardian</p>
                <p style="font-size:13px;color:#64748B;margin:0;line-height:1.6;">Add your Emergency Contacts (ICE) and grant sensor permissions. Our advanced algorithms will now monitor for high-G impacts to keep you protected on the road.</p>
              </td>
            </tr>
          </table>

          <!-- Step 3 -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:36px;">
            <tr>
              <td width="44" valign="top" style="padding-top:2px;">
                <div style="width:36px;height:36px;border-radius:10px;background:rgba(34,211,238,0.08);border:1px solid rgba(34,211,238,0.2);text-align:center;line-height:36px;">
                  <span style="font-size:16px;">📡</span>
                </div>
              </td>
              <td style="padding-left:14px;">
                <p style="font-family:'Montserrat',Arial,sans-serif;font-weight:700;font-size:14px;color:#E2E8F0;margin:0 0 4px;">Access the Concierge</p>
                <p style="font-size:13px;color:#64748B;margin:0;line-height:1.6;">Your "Zero-App" portal is ready. Anyone who scans your vehicle tag will be greeted by your professional ROKNE interface.</p>
              </td>
            </tr>
          </table>

          <!-- CTA button -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
            <tr><td align="center">
              <a href="${dashboardUrl}" style="display:inline-block;background:#22D3EE;color:#020617;font-family:'Montserrat',Arial,sans-serif;font-weight:700;font-size:14px;letter-spacing:0.1em;text-transform:uppercase;text-decoration:none;padding:16px 48px;border-radius:10px;">
                ENTER YOUR DASHBOARD
              </a>
            </td></tr>
          </table>

          <!-- Security note -->
          <p style="font-size:12px;color:#334155;line-height:1.7;border-top:1px solid rgba(255,255,255,0.06);padding-top:24px;margin:0;">
            <strong style="color:#475569;">Security Note:</strong> ROKNE will never ask for your password via email. Keep your login credentials secure to protect your vehicle data.
          </p>

        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:28px 0 0;text-align:center;">
          <p style="font-size:12px;color:#334155;margin:0;">Stay Safe. Stay Private.</p>
          <p style="font-family:'Montserrat',Arial,sans-serif;font-weight:700;font-size:12px;letter-spacing:0.14em;color:#475569;margin:6px 0 0;">The ROKNE Team</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const emailText =
    `Hello ${firstName},\n\n` +
    `Welcome to ROKNE. You have successfully joined a global network dedicated to Vehicle Privacy and Kinetic Safety.\n\n` +
    `Your account is now the central hub for your vehicle's digital defense. Here is what you can do right now:\n\n` +
    `1. Activate Your Privacy Shield — Register your vehicle to generate your ROKNE QR Tag.\n` +
    `2. Enable Kinetic Guardian — Add Emergency Contacts and grant sensor permissions.\n` +
    `3. Access the Concierge — Your Zero-App bystander portal is live.\n\n` +
    `Enter your dashboard: ${dashboardUrl}\n\n` +
    `Security Note: ROKNE will never ask for your password via email.\n\n` +
    `Stay Safe. Stay Private.\nThe ROKNE Team`;

  sendEmail(
    {
      to: email,
      subject: "Welcome to ROKNE | Your Identity Core is Active",
      html: emailHtml,
      text: emailText,
      meta: { userId: user.id, event: "welcome" },
    },
    req.log
  ).catch((err) => req.log.error({ err }, "Welcome email failed"));
});

router.post("/login", async (req, res) => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "unauthorized", message: "Invalid email or password" });
    return;
  }

  if (!user.passwordHash) {
    res.status(401).json({ error: "unauthorized", message: "Account has no password set. Please register again." });
    return;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "unauthorized", message: "Invalid email or password" });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    crashSecret: user.crashSecret,
  });
});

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

  const phone = decryptField(user.phoneEncrypted);
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: maskPhone(phone),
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

  const [vehicle] = await db
    .insert(vehiclesTable)
    .values({ userId, plateNumber, make, model, color, year })
    .returning();

  res.status(201).json({
    id: vehicle.id,
    userId: vehicle.userId,
    rokneId: vehicle.rokneId,
    plateNumber: vehicle.plateNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    year: vehicle.year,
    createdAt: vehicle.createdAt.toISOString(),
  });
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

  // Require X-Crash-Secret matching the user's stored secret to prevent IDOR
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

export default router;
