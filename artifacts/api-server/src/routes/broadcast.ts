import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import {
  usersTable, vehiclesTable, tagOrdersTable, systemLogsTable, broadcastsTable,
} from "@workspace/db/schema";
import { eq, count, desc, inArray } from "drizzle-orm";
import { sendSms } from "../lib/messaging";
import type { Logger } from "pino";

const router: IRouter = Router();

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

/* ─── GET /api/admin/broadcasts ──────────────────────────────────────────── */
router.get("/admin/broadcasts", requireAdmin, async (req, res) => {
  const rows = await db
    .select()
    .from(broadcastsTable)
    .orderBy(desc(broadcastsTable.sentAt))
    .limit(50);

  res.json(rows.map(r => ({
    ...r,
    sentAt: r.sentAt.toISOString(),
    createdAt: r.createdAt.toISOString(),
  })));
});

/* ─── POST /api/admin/broadcasts ─────────────────────────────────────────── */
router.post("/admin/broadcasts", requireAdmin, async (req, res) => {
  const {
    headline, body, audience = "all",
    deliveryMethods = ["in_app"],
  } = req.body as {
    headline?: string; body?: string;
    audience?: string; deliveryMethods?: string[];
  };

  if (!headline?.trim() || !body?.trim()) {
    res.status(400).json({ error: "headline and body are required" });
    return;
  }

  const adminUserId = req.user!.id;
  const log = (req as unknown as { log: Logger }).log;

  /* ── Resolve recipient user IDs ── */
  let recipientRows: { id: string; name: string | null; email: string | null }[] = [];

  if (audience === "vehicle_owners") {
    const vOwners = await db
      .selectDistinct({ userId: vehiclesTable.userId })
      .from(vehiclesTable);
    const ownerIds = vOwners.map(v => v.userId);
    if (ownerIds.length > 0) {
      recipientRows = await db
        .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email })
        .from(usersTable)
        .where(inArray(usersTable.id, ownerIds));
    }
  } else if (audience === "admin_staff") {
    recipientRows = await db
      .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.isAdmin, true));
  } else {
    recipientRows = await db
      .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email })
      .from(usersTable)
      .limit(1000);
  }

  const recipientCount = recipientRows.length;

  /* ── Save broadcast record first ── */
  const [broadcast] = await db
    .insert(broadcastsTable)
    .values({
      headline: headline.trim(),
      body: body.trim(),
      audience,
      deliveryMethods: JSON.stringify(deliveryMethods),
      status: "sent",
      recipientCount,
      readCount: 0,
      clickCount: 0,
      sentBy: adminUserId,
    })
    .returning();

  /* ── Log to system logs ── */
  await db.insert(systemLogsTable).values({
    type: "broadcast",
    to: `${audience}:${recipientCount}`,
    message: `[BROADCAST] ${headline.trim()}`,
    meta: { broadcastId: broadcast!.id, audience, deliveryMethods, recipientCount },
  });

  /* ── Batch SMS (if selected) — uses simulated send since phones are encrypted ── */
  if (deliveryMethods.includes("sms") && log) {
    const smsBody = `ROKNE Alert: ${headline.trim()}\n\n${body.trim()}\n\nROKNE Safety Network`;
    const BATCH_SIZE = 5;
    for (let i = 0; i < Math.min(recipientRows.length, 10); i += BATCH_SIZE) {
      const batch = recipientRows.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(u =>
          sendSms(
            u.email ?? `user-${u.id}`,
            smsBody,
            { broadcastId: broadcast!.id, userId: u.id },
            log,
          )
        )
      );
      if (i + BATCH_SIZE < recipientRows.length) {
        await new Promise(r => setTimeout(r, 200));
      }
    }
  }

  res.json({
    id: broadcast!.id,
    recipientCount,
    status: "sent",
    headline: broadcast!.headline,
    sentAt: broadcast!.sentAt.toISOString(),
  });
});

/* ─── GET /api/admin/broadcasts/banner ─── active in-app banner for users ── */
router.get("/admin/broadcasts/banner", async (req, res) => {
  const recent = await db
    .select({ id: broadcastsTable.id, headline: broadcastsTable.headline, body: broadcastsTable.body, sentAt: broadcastsTable.sentAt })
    .from(broadcastsTable)
    .orderBy(desc(broadcastsTable.sentAt))
    .limit(1);

  if (!recent.length) { res.json(null); return; }
  const b = recent[0]!;
  const ageMs = Date.now() - b.sentAt.getTime();
  if (ageMs > 24 * 60 * 60 * 1000) { res.json(null); return; }

  res.json({ id: b.id, headline: b.headline, body: b.body, sentAt: b.sentAt.toISOString() });
});

export default router;
