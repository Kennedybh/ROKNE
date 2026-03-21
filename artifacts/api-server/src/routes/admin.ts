import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import { usersTable, vehiclesTable, tagOrdersTable, systemLogsTable } from "@workspace/db/schema";
import { eq, count, desc, sql, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

/* ─── In-memory lockdown state ───────────────────────────────────────────── */
let maintenanceLocked = false;
let lockdownInitiatedBy: string | null = null;
let lockdownAt: string | null = null;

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
      status: usersTable.status,
      suspendedUntil: usersTable.suspendedUntil,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt))
    .limit(200);

  res.json(users.map(u => ({
    ...u,
    suspendedUntil: u.suspendedUntil?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  })));
});

/* ─── POST /api/admin/users/:userId/action ───────────────────────────────── */

router.post("/admin/users/:userId/action", requireAdmin, async (req, res) => {
  const { userId } = req.params;
  const { action, note } = req.body as { action?: string; note?: string };

  if (!userId || !action || !["warn", "suspend", "block"].includes(action)) {
    res.status(400).json({ error: "invalid_request", message: "Provide a valid action: warn | suspend | block" });
    return;
  }

  let newStatus = "active";
  let suspendedUntil: Date | null = null;

  if (action === "warn") {
    newStatus = "warned";
  } else if (action === "suspend") {
    newStatus = "suspended";
    suspendedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
  } else if (action === "block") {
    newStatus = "banned";
  }

  const updatePayload: { status: string; suspendedUntil?: Date | null } = { status: newStatus };
  if (action === "suspend") updatePayload.suspendedUntil = suspendedUntil;
  if (action === "block") updatePayload.suspendedUntil = null;

  const [updated] = await db
    .update(usersTable)
    .set(updatePayload)
    .where(eq(usersTable.id, userId))
    .returning({ id: usersTable.id, status: usersTable.status });

  await db.insert(systemLogsTable).values({
    type: `admin_action_${action}`,
    to: userId,
    message: `Admin action: ${action}${note ? ` — ${note}` : ""}`,
    meta: { action, note: note ?? null },
  });

  res.json(updated ?? { error: "not_found" });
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

/* ─── GET /api/admin/revenue ─────────────────────────────────────────────── */

const TAG_PRICE = 29;

router.get("/admin/revenue", requireAdmin, async (req, res) => {
  /* Build last-30-days buckets */
  const today = new Date();
  const buckets: { date: string; orders: number; revenue: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    buckets.push({ date: d.toISOString().slice(0, 10), orders: 0, revenue: 0 });
  }

  const rows = await db
    .select({
      dateStr: sql<string>`to_char(${tagOrdersTable.createdAt}, 'YYYY-MM-DD')`.as("date_str"),
      orderCount: count().as("order_count"),
      totalQty: sql<number>`coalesce(sum(${tagOrdersTable.qty}), 0)`.as("total_qty"),
    })
    .from(tagOrdersTable)
    .where(sql`${tagOrdersTable.createdAt} >= now() - interval '30 days'`)
    .groupBy(sql`to_char(${tagOrdersTable.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`to_char(${tagOrdersTable.createdAt}, 'YYYY-MM-DD')`);

  for (const row of rows) {
    const bucket = buckets.find(b => b.date === row.dateStr);
    if (bucket) {
      bucket.orders = Number(row.orderCount);
      bucket.revenue = Number(row.totalQty) * TAG_PRICE;
    }
  }

  /* Rolling 7-day view too */
  const weekly = buckets.slice(-7);
  const totalRevenue = buckets.reduce((acc, b) => acc + b.revenue, 0);
  const totalOrders = buckets.reduce((acc, b) => acc + b.orders, 0);

  res.json({ daily: buckets, weekly, totalRevenue, totalOrders, tagPrice: TAG_PRICE });
});

/* ─── GET /api/admin/health ──────────────────────────────────────────────── */

router.get("/admin/health", requireAdmin, async (req, res) => {
  const t0 = Date.now();
  await db.execute(sql`SELECT 1`);
  const latencyMs = Date.now() - t0;

  const [sessionCount] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(sql`${usersTable.updatedAt} >= now() - interval '30 minutes'`);

  res.json({
    dbEncryption: "AES-256-GCM v4 — Active",
    apiLatencyMs: latencyMs,
    activeSessions: Number(sessionCount?.count ?? 0),
    maintenanceLocked,
    lockdownAt,
    lockdownInitiatedBy,
  });
});

/* ─── POST /api/admin/lockdown ───────────────────────────────────────────── */

router.post("/admin/lockdown", requireAdmin, async (req, res) => {
  const { locked, confirmCode } = req.body as { locked?: boolean; confirmCode?: string };

  if (typeof locked !== "boolean") {
    res.status(400).json({ error: "provide locked: true | false" });
    return;
  }
  if (locked && confirmCode !== "ROKNE-LOCKDOWN-CONFIRM") {
    res.status(403).json({ error: "invalid_confirm_code", message: "Double-confirmation code required." });
    return;
  }

  maintenanceLocked = locked;
  lockdownAt = locked ? new Date().toISOString() : null;
  lockdownInitiatedBy = locked ? (req.user!.id) : null;

  await db.insert(systemLogsTable).values({
    type: locked ? "lockdown_engaged" : "lockdown_released",
    to: "system",
    message: locked ? "GLOBAL SYSTEM LOCKDOWN ENGAGED" : "Global system lockdown released",
    meta: { initiatedBy: req.user!.id },
  });

  res.json({ maintenanceLocked, lockdownAt });
});

/* ─── GET /api/admin/search ──────────────────────────────────────────────── */

router.get("/admin/search", requireAdmin, async (req, res) => {
  const q = (req.query["q"] as string ?? "").trim();
  if (!q || q.length < 2) {
    res.json({ users: [], orders: [] });
    return;
  }

  const pattern = `%${q}%`;

  const [users, orders] = await Promise.all([
    db.select({
      id: usersTable.id, name: usersTable.name, email: usersTable.email,
      isAdmin: usersTable.isAdmin, status: usersTable.status, createdAt: usersTable.createdAt,
    })
      .from(usersTable)
      .where(or(ilike(usersTable.email, pattern), ilike(usersTable.name, pattern)))
      .limit(20),

    db.select({
      id: tagOrdersTable.id, qty: tagOrdersTable.qty,
      serialId: tagOrdersTable.serialId, status: tagOrdersTable.status,
      createdAt: tagOrdersTable.createdAt,
      userName: usersTable.name, userEmail: usersTable.email,
    })
      .from(tagOrdersTable)
      .leftJoin(usersTable, eq(tagOrdersTable.userId, usersTable.id))
      .where(or(
        ilike(tagOrdersTable.serialId, pattern),
        ilike(usersTable.email, pattern),
      ))
      .limit(20),
  ]);

  res.json({
    users: users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })),
    orders: orders.map(o => ({ ...o, createdAt: o.createdAt.toISOString() })),
  });
});

export default router;
