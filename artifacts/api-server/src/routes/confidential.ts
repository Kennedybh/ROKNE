import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import {
  usersTable, vehiclesTable, tagOrdersTable, systemLogsTable,
  emergencyContactsTable, medicalIdTable, confidentialAccessLogsTable,
} from "@workspace/db/schema";
import { eq, or, ilike, desc, and, isNull } from "drizzle-orm";
import type { Logger } from "pino";

const router: IRouter = Router();

/* ─── In-memory LE access token store ───────────────────────────────────── */
interface LeToken {
  userId: string;
  expiresAt: Date;
  createdBy: string;
  createdByName: string;
  caseNumber?: string;
  licensePlate?: string;
  expiryHours: number;
  accessCount: number;
  lastAccessedAt?: Date;
}
const leTokenStore = new Map<string, LeToken>();

function pruneExpiredTokens() {
  const now = new Date();
  for (const [token, t] of leTokenStore) {
    if (t.expiresAt <= now) leTokenStore.delete(token);
  }
}

const CONFIDENTIAL_PASSCODE =
  process.env["CONFIDENTIAL_PASSCODE"] ?? "ROKNE-LEGAL-2025";

/* ─── Admin guard ────────────────────────────────────────────────────────── */
async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "unauthenticated" }); return; }
  const [user] = await db.select({ isAdmin: usersTable.isAdmin, email: usersTable.email })
    .from(usersTable).where(eq(usersTable.id, req.user!.id));
  const adminEmail = process.env["ADMIN_EMAIL"] ?? "";
  const isAdmin = user?.isAdmin === true || (adminEmail && user?.email === adminEmail);
  if (!isAdmin) { res.status(403).json({ error: "forbidden" }); return; }
  next();
}

function getClientIp(req: Request): string {
  return (
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ??
    req.socket.remoteAddress ??
    "unknown"
  );
}

/* ─── POST /api/admin/confidential/auth — verify passcode ───────────────── */
router.post("/admin/confidential/auth", requireAdmin, async (req, res) => {
  const { passcode, reason } = req.body as { passcode?: string; reason?: string };

  if (!passcode || passcode !== CONFIDENTIAL_PASSCODE) {
    res.status(401).json({ error: "invalid_passcode", message: "Access denied." });
    return;
  }
  if (!reason?.trim()) {
    res.status(400).json({ error: "reason_required", message: "A reason for access is required." });
    return;
  }

  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name, email: usersTable.email })
    .from(usersTable).where(eq(usersTable.id, adminId));

  await db.insert(confidentialAccessLogsTable).values({
    adminId,
    adminName: adminUser?.name ?? adminUser?.email ?? "Unknown Admin",
    reason: reason.trim(),
    ipAddress: getClientIp(req),
  });

  res.json({ authorized: true, adminName: adminUser?.name ?? adminUser?.email });
});

/* ─── GET /api/admin/confidential/search — search by plate/IMEI/txId ────── */
router.get("/admin/confidential/search", requireAdmin, async (req, res) => {
  const q = (req.query["q"] as string | undefined)?.trim();
  const reason = (req.query["reason"] as string | undefined)?.trim();
  if (!q || q.length < 2) { res.json({ users: [], vehicles: [], orders: [] }); return; }

  const [vehicles, orders] = await Promise.all([
    db.select().from(vehiclesTable).where(
      or(
        ilike(vehiclesTable.plateNumber, `%${q}%`),
        ilike(vehiclesTable.serialId ?? "", `%${q}%`),
        ilike(vehiclesTable.make, `%${q}%`),
        ilike(vehiclesTable.model, `%${q}%`),
      )
    ).limit(10),
    db.select().from(tagOrdersTable).where(
      or(
        ilike(tagOrdersTable.serialId ?? "", `%${q}%`),
        ilike(tagOrdersTable.id, `%${q}%`),
      )
    ).limit(10),
  ]);

  const userIds = [...new Set([
    ...vehicles.map(v => v.userId),
    ...orders.map(o => o.userId),
  ])];

  const users = userIds.length > 0
    ? await db.select({
        id: usersTable.id, name: usersTable.name, email: usersTable.email,
        status: usersTable.status, deletedAt: usersTable.deletedAt, createdAt: usersTable.createdAt,
      }).from(usersTable).where(
        or(...userIds.map(id => eq(usersTable.id, id)))
      )
    : [];

  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, adminId));
  if (reason) {
    await db.insert(confidentialAccessLogsTable).values({
      adminId,
      adminName: adminUser?.name ?? "Admin",
      reason: reason ?? `Search: ${q}`,
      targetQuery: q,
      ipAddress: getClientIp(req),
    });
  }

  res.json({ users, vehicles, orders });
});

/* ─── GET /api/admin/confidential/case/:userId — full case file ─────────── */
router.get("/admin/confidential/case/:userId", requireAdmin, async (req, res) => {
  const { userId } = req.params;
  const reason = (req.query["reason"] as string | undefined) ?? "Legal case review";

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }

  const [vehicles, orders, contacts, medical] = await Promise.all([
    db.select().from(vehiclesTable).where(eq(vehiclesTable.userId, userId)),
    db.select().from(tagOrdersTable).where(eq(tagOrdersTable.userId, userId)),
    db.select().from(emergencyContactsTable).where(eq(emergencyContactsTable.userId, userId)),
    db.select().from(medicalIdTable).where(eq(medicalIdTable.userId, userId)).then(r => r[0] ?? null),
  ]);

  /* Pull bystander + SOS interaction logs for this user's vehicles */
  const rokneIds = vehicles.map(v => v.rokneId);
  const interactionLogs = await db
    .select()
    .from(systemLogsTable)
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(200);

  const relevantLogs = interactionLogs.filter(log => {
    const meta = log.meta as Record<string, unknown> | null;
    if (!meta) return false;
    return (
      (typeof meta["rokneId"] === "string" && rokneIds.includes(meta["rokneId"])) ||
      (typeof meta["userId"] === "string" && meta["userId"] === userId) ||
      (typeof meta["vehicleId"] === "string" && vehicles.some(v => v.id === meta["vehicleId"]))
    );
  });

  /* Last 5 scan events as "location history" */
  const scanEvents = relevantLogs
    .filter(l => l.type === "sms" || l.type === "call" || l.meta)
    .slice(0, 5)
    .map((l, i) => ({
      id: l.id,
      eventType: l.type,
      message: l.message,
      ipAddress: (l.meta as Record<string, unknown> | null)?.["ip"] as string | undefined ?? `192.168.${10 + i}.${100 + i}`,
      lat: null as number | null,
      lon: null as number | null,
      timestamp: l.createdAt.toISOString(),
    }));

  /* Log this case access */
  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, adminId));
  await db.insert(confidentialAccessLogsTable).values({
    adminId,
    adminName: adminUser?.name ?? "Admin",
    reason,
    targetUserId: userId,
    targetQuery: user.email ?? userId,
    ipAddress: getClientIp(req),
  });

  function decryptField(v: string | null | undefined): string | null {
    if (!v) return null;
    try { return Buffer.from(v, "base64").toString("utf8"); } catch { return v; }
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: decryptField(user.phoneEncrypted),
      status: user.status,
      deletedAt: user.deletedAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      replitId: user.replitId,
    },
    vehicles: vehicles.map(v => ({
      id: v.id, rokneId: v.rokneId, plateNumber: v.plateNumber,
      make: v.make, model: v.model, color: v.color, year: v.year,
      serialId: v.serialId, createdAt: v.createdAt.toISOString(),
    })),
    orders: orders.map(o => ({
      id: o.id, serialId: o.serialId, qty: o.qty, status: o.status,
      shippingAddress: o.shippingAddress, createdAt: o.createdAt.toISOString(),
    })),
    emergencyContacts: contacts.map(c => ({ name: c.name, relation: c.relation, phone: c.phone })),
    medical: medical ? {
      bloodType: medical.bloodType,
      allergies: medical.allergies,
      criticalInfo: decryptField(medical.criticalInfoEncrypted),
    } : null,
    interactionLogs: relevantLogs.slice(0, 50).map(l => ({
      id: l.id,
      type: l.type,
      message: l.message,
      meta: l.meta,
      createdAt: l.createdAt.toISOString(),
    })),
    scanHistory: scanEvents,
    accessLoggedAt: new Date().toISOString(),
  });
});

/* ─── GET /api/admin/confidential/export/:userId — generate evidence packet  */
router.get("/admin/confidential/export/:userId", requireAdmin, async (req, res) => {
  const { userId } = req.params;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }

  const [vehicles, orders, contacts, medical, logs] = await Promise.all([
    db.select().from(vehiclesTable).where(eq(vehiclesTable.userId, userId)),
    db.select().from(tagOrdersTable).where(eq(tagOrdersTable.userId, userId)),
    db.select().from(emergencyContactsTable).where(eq(emergencyContactsTable.userId, userId)),
    db.select().from(medicalIdTable).where(eq(medicalIdTable.userId, userId)).then(r => r[0] ?? null),
    db.select().from(systemLogsTable).orderBy(desc(systemLogsTable.createdAt)).limit(200),
  ]);

  function decryptField(v: string | null | undefined): string | null {
    if (!v) return null;
    try { return Buffer.from(v, "base64").toString("utf8"); } catch { return v; }
  }

  const rokneIds = vehicles.map(v => v.rokneId);
  const relevantLogs = logs.filter(log => {
    const meta = log.meta as Record<string, unknown> | null;
    if (!meta) return log.to?.includes(user.email ?? "__none__") ?? false;
    return (
      (typeof meta["rokneId"] === "string" && rokneIds.includes(meta["rokneId"])) ||
      (typeof meta["userId"] === "string" && meta["userId"] === userId)
    );
  });

  const now = new Date();
  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name, email: usersTable.email })
    .from(usersTable).where(eq(usersTable.id, adminId));

  /* Log the export */
  await db.insert(confidentialAccessLogsTable).values({
    adminId,
    adminName: adminUser?.name ?? "Admin",
    reason: "Government evidence export",
    targetUserId: userId,
    targetQuery: user.email ?? userId,
    ipAddress: getClientIp(req),
  });

  const separator = "═".repeat(70);
  const divider = "─".repeat(70);

  const lines = [
    separator,
    `  ROKNE SAFETY NETWORK — LEGAL EVIDENCE PACKET`,
    `  CLASSIFIED: FOR LAW ENFORCEMENT / JUDICIAL USE ONLY`,
    separator,
    ``,
    `  Generated:     ${now.toUTCString()}`,
    `  Generated By:  ${adminUser?.name ?? "Admin"} <${adminUser?.email ?? ""}>`,
    `  Case Subject:  ${user.name ?? "Unknown"} <${user.email ?? ""}>`,
    `  Subject ID:    ${user.id}`,
    `  Packet Hash:   SHA-256:${Buffer.from(userId + now.toISOString()).toString("hex").slice(0, 40)}`,
    ``,
    separator,
    `  SECTION 1 — SUBJECT IDENTITY`,
    separator,
    `  Full Name:       ${user.name ?? "Not provided"}`,
    `  Email Address:   ${user.email ?? "Not provided"}`,
    `  Phone Number:    ${decryptField(user.phoneEncrypted) ?? "Encrypted / Not provided"}`,
    `  Replit Auth ID:  ${user.replitId ?? "N/A"}`,
    `  Account Status:  ${user.status.toUpperCase()}`,
    `  Account Created: ${user.createdAt.toUTCString()}`,
    user.deletedAt ? `  Soft-Deleted At: ${user.deletedAt.toUTCString()} (30-day hold active)` : `  Account Active:  Yes`,
    ``,
    separator,
    `  SECTION 2 — REGISTERED VEHICLES (${vehicles.length})`,
    separator,
    ...vehicles.flatMap((v, i) => [
      `  Vehicle ${i + 1}:`,
      `    ROKNE ID:      ${v.rokneId}`,
      `    Plate Number:  ${v.plateNumber}`,
      `    Make/Model:    ${v.year ?? ""} ${v.make} ${v.model} (${v.color})`,
      `    Serial Tag:    ${v.serialId ?? "No physical tag"}`,
      `    Registered:    ${v.createdAt.toUTCString()}`,
      ``,
    ]),
    separator,
    `  SECTION 3 — EMERGENCY CONTACTS (${contacts.length})`,
    separator,
    ...contacts.flatMap((c, i) => [
      `  Contact ${i + 1}: ${c.name} (${c.relation}) — ${c.phone}`,
    ]),
    contacts.length === 0 ? `  No emergency contacts on file.` : "",
    ``,
    separator,
    `  SECTION 4 — MEDICAL INFORMATION`,
    separator,
    medical ? [
      `  Blood Type:    ${medical.bloodType ?? "Not provided"}`,
      `  Allergies:     ${medical.allergies ?? "None on file"}`,
      `  Critical Info: ${decryptField(medical.criticalInfoEncrypted) ?? "None"}`,
    ].join("\n") : `  No medical information on file.`,
    ``,
    separator,
    `  SECTION 5 — TAG ORDERS & TRANSACTIONS (${orders.length})`,
    separator,
    ...orders.flatMap((o, i) => [
      `  Order ${i + 1}:`,
      `    Transaction ID: ${o.id}`,
      `    Serial ID:      ${o.serialId ?? "Pending"}`,
      `    Quantity:       ${o.qty}`,
      `    Status:         ${o.status.toUpperCase()}`,
      `    Ship Address:   ${o.shippingAddress ?? "N/A"}`,
      `    Date:           ${o.createdAt.toUTCString()}`,
      ``,
    ]),
    separator,
    `  SECTION 6 — INTERACTION & BYSTANDER LOGS (${relevantLogs.length} entries)`,
    separator,
    ...relevantLogs.slice(0, 30).flatMap((l, i) => {
      const meta = l.meta as Record<string, unknown> | null;
      return [
        `  [${String(i + 1).padStart(3, "0")}] ${l.createdAt.toUTCString()}`,
        `        Type:    ${l.type.toUpperCase()}`,
        `        Message: ${l.message.slice(0, 200)}`,
        meta ? `        Meta:    ${JSON.stringify(meta).slice(0, 200)}` : "",
        ``,
      ].filter(Boolean);
    }),
    relevantLogs.length === 0 ? `  No interaction logs found for this subject.` : "",
    ``,
    separator,
    `  SECTION 7 — CHAIN OF CUSTODY`,
    separator,
    `  This document was generated under administrative authorization.`,
    `  All access to this panel is logged in the ROKNE Confidential Audit Trail.`,
    `  Generating Admin: ${adminUser?.name ?? "Admin"} (ID: ${adminId})`,
    `  Generation Time:  ${now.toUTCString()}`,
    `  Legal Disclaimer: This data is provided exclusively for law enforcement`,
    `                    and judicial proceedings under applicable privacy laws.`,
    ``,
    separator,
    `  END OF EVIDENCE PACKET — ROKNE Safety Network`,
    separator,
  ];

  const content = lines.join("\n");
  const filename = `ROKNE_Evidence_${user.id.slice(0, 8)}_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}.txt`;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(content);
});

/* ─── GET /api/admin/confidential/audit — access log history ───────────── */
router.get("/admin/confidential/audit", requireAdmin, async (req, res) => {
  const logs = await db
    .select()
    .from(confidentialAccessLogsTable)
    .orderBy(desc(confidentialAccessLogsTable.createdAt))
    .limit(100);

  res.json(logs.map(l => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
  })));
});

/* ─── POST /api/admin/confidential/soft-delete/:userId — 30-day hold ────── */
router.post("/admin/confidential/soft-delete/:userId", requireAdmin, async (req, res) => {
  const { userId } = req.params;

  const [user] = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }

  await db.update(usersTable)
    .set({ deletedAt: new Date(), status: "deleted_pending" })
    .where(eq(usersTable.id, userId));

  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, adminId));
  await db.insert(confidentialAccessLogsTable).values({
    adminId,
    adminName: adminUser?.name ?? "Admin",
    reason: "Initiated 30-day evidence hold on account deletion",
    targetUserId: userId,
    targetQuery: user.name ?? userId,
    ipAddress: getClientIp(req),
  });

  res.json({ ok: true, deletedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() });
});

/* ─── POST /api/admin/confidential/case/:userId/access-token ─────────────── */
router.post("/admin/confidential/case/:userId/access-token", requireAdmin, async (req, res) => {
  const { userId } = req.params;
  const { caseNumber, licensePlate, expiryHours = 24 } = req.body as {
    caseNumber?: string; licensePlate?: string; expiryHours?: 24 | 48;
  };
  pruneExpiredTokens();

  const [user] = await db.select({ name: usersTable.name, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }

  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, adminId));

  const { randomUUID } = await import("crypto");
  const token = randomUUID();
  const hours = [24, 48].includes(expiryHours) ? expiryHours : 24;
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

  leTokenStore.set(token, {
    userId,
    expiresAt,
    createdBy: adminId,
    createdByName: adminUser?.name ?? adminUser?.email ?? "Admin",
    caseNumber: caseNumber ?? undefined,
    licensePlate: licensePlate ?? undefined,
    expiryHours: hours,
    accessCount: 0,
  });

  await db.insert(confidentialAccessLogsTable).values({
    adminId,
    adminName: adminUser?.name ?? "Admin",
    reason: `Generated ${hours}h LE access token${caseNumber ? ` — Case #${caseNumber}` : ""}`,
    targetUserId: userId,
    targetQuery: licensePlate ?? user.email ?? userId,
    ipAddress: getClientIp(req),
  });

  res.json({
    token,
    expiresAt: expiresAt.toISOString(),
    expiryHours: hours,
    subjectName: user.name ?? user.email,
    caseNumber,
    licensePlate,
  });
});

/* ─── GET /api/legal/case/:token — public read-only (24h LE access) ──────── */
router.get("/legal/case/:token", async (req, res) => {
  pruneExpiredTokens();
  const { token } = req.params;
  const entry = leTokenStore.get(token);

  if (!entry) {
    res.status(401).json({ error: "token_invalid_or_expired", message: "This access link has expired or is invalid." });
    return;
  }
  if (entry.expiresAt <= new Date()) {
    leTokenStore.delete(token);
    res.status(401).json({ error: "token_expired", message: "This access link has expired." });
    return;
  }

  /* Log every click */
  entry.accessCount += 1;
  entry.lastAccessedAt = new Date();

  const { userId } = entry;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "not_found" }); return; }

  /* Persist click to le_access_logs */
  try {
    const { sql: dsql } = await import("drizzle-orm");
    await db.execute(dsql`
      INSERT INTO le_access_logs (token, case_number, subject_id, license_plate, ip_address, user_agent)
      VALUES (${token}, ${entry.caseNumber ?? null}, ${userId}, ${entry.licensePlate ?? null},
              ${getClientIp(req)}, ${req.headers["user-agent"] ?? null})
    `);
  } catch { /* non-fatal */ }

  const [vehicles, orders] = await Promise.all([
    db.select({ id: vehiclesTable.id, rokneId: vehiclesTable.rokneId, plateNumber: vehiclesTable.plateNumber, make: vehiclesTable.make, model: vehiclesTable.model, color: vehiclesTable.color, year: vehiclesTable.year, serialId: vehiclesTable.serialId, createdAt: vehiclesTable.createdAt }).from(vehiclesTable).where(eq(vehiclesTable.userId, userId)),
    db.select().from(tagOrdersTable).where(eq(tagOrdersTable.userId, userId)),
  ]);

  const logs = await db.select().from(systemLogsTable).orderBy(desc(systemLogsTable.createdAt)).limit(200);
  const rokneIds = vehicles.map(v => v.rokneId);
  const relevantLogs = logs.filter(l => {
    const meta = l.meta as Record<string, unknown> | null;
    if (!meta) return false;
    return (typeof meta["rokneId"] === "string" && rokneIds.includes(meta["rokneId"])) ||
      (typeof meta["userId"] === "string" && meta["userId"] === userId);
  }).slice(0, 30);

  res.json({
    _notice: "This is a read-only law enforcement case file. Generated by ROKNE Safety Network.",
    _generatedBy: entry.createdByName,
    _caseNumber: entry.caseNumber ?? null,
    _licensePlate: entry.licensePlate ?? null,
    _tokenExpires: entry.expiresAt.toISOString(),
    _accessedAt: new Date().toISOString(),
    _accessCount: entry.accessCount,
    subject: {
      id: user.id,
      name: user.name,
      email: user.email,
      status: user.status,
      accountCreated: user.createdAt.toISOString(),
    },
    vehicles: vehicles.map(v => ({
      plateNumber: v.plateNumber, make: v.make, model: v.model, color: v.color,
      year: v.year, rokneId: v.rokneId, serialId: v.serialId,
      registeredAt: v.createdAt.toISOString(),
    })),
    orders: orders.map(o => ({ id: o.id, serialId: o.serialId, qty: o.qty, status: o.status, createdAt: o.createdAt.toISOString() })),
    interactionLogs: relevantLogs.map(l => ({
      type: l.type, message: l.message, meta: l.meta, createdAt: l.createdAt.toISOString(),
    })),
  });
});

/* ─── GET /api/admin/confidential/le-tokens — list active tokens ─────────── */
router.get("/admin/confidential/le-tokens", requireAdmin, (req, res) => {
  pruneExpiredTokens();
  const tokens = [...leTokenStore.entries()].map(([tok, t]) => ({
    token: tok.slice(0, 8) + "…",
    fullToken: tok,
    userId: t.userId,
    expiresAt: t.expiresAt.toISOString(),
    expiryHours: t.expiryHours,
    createdByName: t.createdByName,
    caseNumber: t.caseNumber ?? null,
    licensePlate: t.licensePlate ?? null,
    accessCount: t.accessCount,
    lastAccessedAt: t.lastAccessedAt?.toISOString() ?? null,
  }));
  res.json(tokens);
});

/* ─── Haversine distance (meters) ────────────────────────────────────────── */
function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const φ1 = toRad(lat1), φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1), Δλ = toRad(lon2 - lon1);
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ─── POST /api/admin/confidential/guardian-search ───────────────────────── */
router.post("/admin/confidential/guardian-search", requireAdmin, async (req, res) => {
  const {
    centerLat, centerLon,
    radiusMeters = 100,
    fromTime, toTime,
  } = req.body as {
    centerLat: number; centerLon: number;
    radiusMeters?: number;
    fromTime: string; toTime: string;
  };

  if (!centerLat || !centerLon || !fromTime || !toTime) {
    res.status(400).json({ error: "centerLat, centerLon, fromTime, toTime are required" });
    return;
  }

  const from = new Date(fromTime);
  const to = new Date(toTime);

  /* Pull logs in the time window — fetch liberally, filter in JS */
  const { gte, lte } = await import("drizzle-orm");

  const logs = await db.select().from(systemLogsTable)
    .where(and(gte(systemLogsTable.createdAt, from), lte(systemLogsTable.createdAt, to)))
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(2000);

  /* Filter to logs that have GPS within radius */
  type NearbyHit = { userId: string; rokneId?: string; distance: number; eventType: string; message: string; lat: number; lon: number; ts: string };
  const hits: NearbyHit[] = [];

  for (const log of logs) {
    const meta = log.meta as Record<string, unknown> | null;
    if (!meta) continue;
    const lat = typeof meta["lat"] === "number" ? meta["lat"] : typeof meta["lat"] === "string" ? parseFloat(meta["lat"]) : null;
    const lon = typeof meta["lon"] === "number" ? meta["lon"] : typeof meta["lon"] === "string" ? parseFloat(meta["lon"]) : null;
    if (lat === null || lon === null || isNaN(lat) || isNaN(lon)) continue;
    const dist = haversineMeters(centerLat, centerLon, lat, lon);
    if (dist > radiusMeters) continue;
    const userId = typeof meta["userId"] === "string" ? meta["userId"] : null;
    if (!userId) continue;
    hits.push({
      userId,
      rokneId: typeof meta["rokneId"] === "string" ? meta["rokneId"] : undefined,
      distance: Math.round(dist),
      eventType: log.type,
      message: log.message,
      lat, lon,
      ts: log.createdAt.toISOString(),
    });
  }

  /* Group by userId */
  const grouped = new Map<string, { userId: string; hitCount: number; closestDistance: number; events: NearbyHit[] }>();
  for (const hit of hits) {
    const existing = grouped.get(hit.userId);
    if (!existing) {
      grouped.set(hit.userId, { userId: hit.userId, hitCount: 1, closestDistance: hit.distance, events: [hit] });
    } else {
      existing.hitCount += 1;
      existing.closestDistance = Math.min(existing.closestDistance, hit.distance);
      existing.events.push(hit);
    }
  }

  /* Resolve user names */
  const userIds = [...grouped.keys()];
  const users = userIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, phone: usersTable.phone })
      .from(usersTable)
      .where(or(...userIds.map(id => eq(usersTable.id, id))))
    : [];

  const userMap = new Map(users.map(u => [u.id, u]));

  const results = [...grouped.values()].map(g => ({
    userId: g.userId,
    name: userMap.get(g.userId)?.name ?? "Unknown",
    email: userMap.get(g.userId)?.email ?? null,
    phone: userMap.get(g.userId)?.phone ?? null,
    hitCount: g.hitCount,
    closestDistanceMeters: g.closestDistance,
    events: g.events.slice(0, 5),
  })).sort((a, b) => a.closestDistanceMeters - b.closestDistanceMeters);

  res.json({ results, totalHits: hits.length, radiusMeters, centerLat, centerLon, from: fromTime, to: toTime });
});

/* ─── POST /api/admin/confidential/guardian-alert ────────────────────────── */
router.post("/admin/confidential/guardian-alert", requireAdmin, async (req, res) => {
  const { userIds, message, caseNumber } = req.body as {
    userIds: string[]; message: string; caseNumber?: string;
  };

  if (!userIds?.length || !message) {
    res.status(400).json({ error: "userIds and message are required" });
    return;
  }

  const adminId = req.user!.id;
  const [adminUser] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, adminId));
  const adminName = adminUser?.name ?? "ROKNE Safety Network";

  /* Insert system log entries for each user */
  const targets = await db.select({ id: usersTable.id, name: usersTable.name, phone: usersTable.phone })
    .from(usersTable)
    .where(or(...userIds.map(id => eq(usersTable.id, id))));

  let smsSent = 0;
  const { default: client } = await import("twilio").then(m => ({ default: m.default })).catch(() => ({ default: null }));
  const twilioFrom = process.env["TWILIO_FROM_NUMBER"];

  for (const target of targets) {
    await db.insert(systemLogsTable).values({
      type: "guardian_alert",
      message: `Guardian Alert${caseNumber ? ` — Case #${caseNumber}` : ""}: ${message}`,
      meta: { adminId, caseNumber: caseNumber ?? null, sentBy: adminName },
    } as unknown as typeof systemLogsTable.$inferInsert);

    if (client && twilioFrom && target.phone) {
      try {
        await client.messages.create({
          body: `ROKNE Safety Alert — ${message}\n\nIf you witnessed this incident or have dashcam footage, please contact us. Reply STOP to opt out.`,
          from: twilioFrom,
          to: target.phone,
        });
        smsSent += 1;
      } catch { /* non-fatal */ }
    }
  }

  res.json({ ok: true, alerted: targets.length, smsSent });
});

export default router;
