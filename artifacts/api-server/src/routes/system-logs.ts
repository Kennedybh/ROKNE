import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { systemLogsTable } from "@workspace/db/schema";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

function redactPhone(phone: string): string {
  if (phone.length <= 4) return "****";
  return phone.slice(0, -4).replace(/\d/g, "*") + phone.slice(-4);
}

router.get("/system-logs", async (req, res) => {
  const devKey = process.env["ROKNE_DEV_KEY"];
  const providedKey = req.headers["x-dev-key"] ?? req.query["devKey"];

  if (!devKey || providedKey !== devKey) {
    res.status(401).json({
      error: "unauthorized",
      message: "System logs require a valid ROKNE_DEV_KEY. Set it as the X-Dev-Key header or ?devKey= query parameter.",
    });
    return;
  }

  const limit = Math.min(parseInt(String(req.query["limit"] ?? "50"), 10), 200);

  const logs = await db
    .select()
    .from(systemLogsTable)
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(limit);

  res.json(
    logs.map((log) => ({
      ...log,
      to: redactPhone(log.to),
      createdAt: log.createdAt.toISOString(),
    }))
  );
});

export default router;
