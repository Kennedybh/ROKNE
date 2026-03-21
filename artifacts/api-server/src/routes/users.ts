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
    crashSecret: user.crashSecret,
    createdAt: user.createdAt.toISOString(),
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

  const [user] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "not_found", message: "User not found" });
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
