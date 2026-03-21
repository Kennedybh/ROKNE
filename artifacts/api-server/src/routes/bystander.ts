import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, vehiclesTable, emergencyContactsTable, medicalIdTable } from "@workspace/db/schema";
import { GetBystanderInfoParams, BystanderPingParams, BystanderPingBody, BystanderEmergencyParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { sendSms } from "../lib/messaging";

const router: IRouter = Router();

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
    message: "Message from bystander",
    blocked_exit: "Your vehicle is blocking an exit",
    lights_on: "Your vehicle lights are on",
    window_open: "Your vehicle window is open",
  };

  const smsBody = message
    ? `ROKNE: Someone scanned your vehicle tag. Message: "${message}"`
    : `ROKNE: Someone scanned your vehicle tag. Status: ${eventLabels[eventType] ?? eventType}`;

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

  const smsBody = `ROKNE BYSTANDER EMERGENCY: ${user.name} has been in an incident. A bystander has triggered emergency assistance at vehicle ${vehicle.plateNumber}.`;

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
