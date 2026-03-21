import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import { usersTable, vehiclesTable, tagOrdersTable, systemLogsTable } from "@workspace/db/schema";
import { eq, count, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

/* ─── Admin guard middleware ─────────────────────────────────────────────── */

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "unauthenticated" });
    return;
  }
  const userId = req.user!.id;

  const [user] = await db.select({ isAdmin: usersTable.isAdmin, email: usersTable.email })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  const adminEmail = process.env["ADMIN_EMAIL"] ?? "";
  const isAdmin = user?.isAdmin === true || (adminEmail && user?.email === adminEmail);

  if (!isAdmin) {
    res.status(403).json({ error: "forbidden", message: "Admin access required." });
    return;
  }
  next();
}

/* ─── GET /api/admin/check ───────────────────────────────────────────────── */

router.get("/admin/check", async (req, res) => {
  if (!req.isAuthenticated()) { res.json({ isAdmin: false }); return; }
  const [user] = await db.select({ isAdmin: usersTable.isAdmin, email: usersTable.email })
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.id));
  const adminEmail = process.env["ADMIN_EMAIL"] ?? "";
  const isAdmin = user?.isAdmin === true || (!!adminEmail && user?.email === adminEmail);
  res.json({ isAdmin });
});

/* ─── GET /api/admin/stats ───────────────────────────────────────────────── */

router.get("/admin/stats", requireAdmin, async (req, res) => {
  const [userCount] = await db.select({ count: count() }).from(usersTable);
  const [vehicleCount] = await db.select({ count: count() }).from(vehiclesTable);
  const [pendingOrders] = await db
    .select({ count: count() })
    .from(tagOrdersTable)
    .where(eq(tagOrdersTable.status, "pending"));
  const [totalOrders] = await db.select({ count: count() }).from(tagOrdersTable);
  const [totalAlerts] = await db.select({ count: count() }).from(systemLogsTable);

  res.json({
    totalUsers: Number(userCount?.count ?? 0),
    totalVehicles: Number(vehicleCount?.count ?? 0),
    pendingOrders: Number(pendingOrders?.count ?? 0),
    totalTagsOrdered: Number(totalOrders?.count ?? 0),
    totalSosAlerts: Number(totalAlerts?.count ?? 0),
  });
});

/* ─── GET /api/admin/activity ────────────────────────────────────────────── */

router.get("/admin/activity", requireAdmin, async (req, res) => {
  const recentUsers = await db
    .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, createdAt: usersTable.createdAt })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt))
    .limit(15);

  const recentLogs = await db
    .select()
    .from(systemLogsTable)
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(15);

  const userEvents = recentUsers.map(u => ({
    id: `user-${u.id}`,
    type: "user_registered" as const,
    label: `New user registered: ${u.name?.split(" ")[0] ?? "Anonymous"}`,
    detail: u.email ?? undefined,
    ts: u.createdAt.toISOString(),
  }));

  const logEvents = recentLogs.map(l => ({
    id: `log-${l.id}`,
    type: l.type as string,
    label: l.type === "sms"
      ? `SOS alert dispatched`
      : l.type === "call"
      ? `Emergency call initiated`
      : `System event: ${l.type}`,
    detail: l.message.slice(0, 80),
    ts: l.createdAt.toISOString(),
  }));

  const feed = [...userEvents, ...logEvents]
    .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
    .slice(0, 20);

  res.json(feed);
});

/* ─── GET /api/admin/users ───────────────────────────────────────────────── */

router.get("/admin/users", requireAdmin, async (req, res) => {
  const users = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      isAdmin: usersTable.isAdmin,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt))
    .limit(200);

  res.json(users.map(u => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  })));
});

/* ─── GET /api/admin/orders ──────────────────────────────────────────────── */

router.get("/admin/orders", requireAdmin, async (req, res) => {
  const orders = await db
    .select({
      id: tagOrdersTable.id,
      qty: tagOrdersTable.qty,
      serialId: tagOrdersTable.serialId,
      shippingAddress: tagOrdersTable.shippingAddress,
      status: tagOrdersTable.status,
      createdAt: tagOrdersTable.createdAt,
      userId: tagOrdersTable.userId,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(tagOrdersTable)
    .leftJoin(usersTable, eq(tagOrdersTable.userId, usersTable.id))
    .orderBy(desc(tagOrdersTable.createdAt))
    .limit(500);

  res.json(orders.map(o => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
  })));
});

/* ─── PATCH /api/admin/orders/:orderId ───────────────────────────────────── */

router.patch("/admin/orders/:orderId", requireAdmin, async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body as { status?: string };

  if (!orderId || !status || !["pending", "shipped", "cancelled"].includes(status)) {
    res.status(400).json({ error: "invalid_request", message: "Provide a valid status: pending | shipped | cancelled" });
    return;
  }

  const [updated] = await db
    .update(tagOrdersTable)
    .set({ status, updatedAt: new Date() })
    .where(eq(tagOrdersTable.id, orderId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "not_found", message: "Order not found" });
    return;
  }

  res.json({ id: updated.id, status: updated.status });
});

/* ─── GET /api/admin/alerts ──────────────────────────────────────────────── */

router.get("/admin/alerts", requireAdmin, async (req, res) => {
  const alerts = await db
    .select()
    .from(systemLogsTable)
    .where(eq(systemLogsTable.type, "crash_alert"))
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(50);

  res.json(alerts.map(a => ({
    id: a.id,
    to: a.to.replace(/\d(?=\d{4})/g, "*"),
    message: a.message,
    meta: a.meta,
    createdAt: a.createdAt.toISOString(),
  })));
});

/* ─── POST /api/admin/promote ────────────────────────────────────────────── */

router.post("/admin/promote", requireAdmin, async (req, res) => {
  const { userId, isAdmin: makeAdmin } = req.body as { userId?: string; isAdmin?: boolean };
  if (!userId) {
    res.status(400).json({ error: "userId required" });
    return;
  }
  const [updated] = await db
    .update(usersTable)
    .set({ isAdmin: !!makeAdmin })
    .where(eq(usersTable.id, userId))
    .returning({ id: usersTable.id, isAdmin: usersTable.isAdmin });

  res.json(updated ?? { error: "not_found" });
});

export default router;
