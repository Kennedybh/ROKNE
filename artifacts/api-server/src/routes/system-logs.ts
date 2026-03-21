import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { systemLogsTable } from "@workspace/db/schema";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/system-logs", async (req, res) => {
  const limit = Math.min(parseInt(String(req.query["limit"] ?? "50"), 10), 200);

  const logs = await db
    .select()
    .from(systemLogsTable)
    .orderBy(desc(systemLogsTable.createdAt))
    .limit(limit);

  res.json(logs);
});

export default router;
