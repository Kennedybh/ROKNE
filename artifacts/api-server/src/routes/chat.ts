import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { chatSessionsTable, chatMessagesTable, vehiclesTable } from "@workspace/db/schema";
import { eq, and, asc } from "drizzle-orm";

const router: IRouter = Router();

const CHAT_TTL_MS = 10 * 60 * 1000; // 10 minutes

async function expireStale() {
  await db
    .update(chatSessionsTable)
    .set({ status: "expired" })
    .where(
      and(
        eq(chatSessionsTable.status, "active"),
      )
    );
}

router.post("/v/:rokneId/chat", async (req, res) => {
  const { rokneId } = req.params;
  if (!rokneId) { res.status(400).json({ error: "missing_rokne_id" }); return; }

  const [vehicle] = await db
    .select()
    .from(vehiclesTable)
    .where(eq(vehiclesTable.rokneId, rokneId));

  if (!vehicle) { res.status(404).json({ error: "vehicle_not_found" }); return; }

  const [existing] = await db
    .select()
    .from(chatSessionsTable)
    .where(and(eq(chatSessionsTable.rokneId, rokneId), eq(chatSessionsTable.status, "active")));

  const now = new Date();

  if (existing) {
    if (existing.expiresAt < now) {
      await db
        .update(chatSessionsTable)
        .set({ status: "expired" })
        .where(eq(chatSessionsTable.id, existing.id));
    } else {
      const messages = await db
        .select()
        .from(chatMessagesTable)
        .where(eq(chatMessagesTable.sessionId, existing.id))
        .orderBy(asc(chatMessagesTable.createdAt));
      res.json({ session: existing, messages });
      return;
    }
  }

  const expiresAt = new Date(now.getTime() + CHAT_TTL_MS);
  const [session] = await db
    .insert(chatSessionsTable)
    .values({ rokneId, expiresAt })
    .returning();

  res.json({ session, messages: [] });
});

router.get("/v/:rokneId/chat/:sessionId", async (req, res) => {
  const { sessionId } = req.params;

  const [session] = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, sessionId));

  if (!session) { res.status(404).json({ error: "session_not_found" }); return; }

  const now = new Date();
  if (session.status === "active" && session.expiresAt < now) {
    await db
      .update(chatSessionsTable)
      .set({ status: "expired" })
      .where(eq(chatSessionsTable.id, sessionId));
    session.status = "expired";
  }

  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, sessionId))
    .orderBy(asc(chatMessagesTable.createdAt));

  res.json({ session, messages });
});

router.post("/v/:rokneId/chat/:sessionId/message", async (req, res) => {
  const { sessionId } = req.params;
  const { sender, content } = req.body as { sender: "owner" | "bystander"; content: string };

  if (!sender || !content?.trim()) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }

  const [session] = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, sessionId));

  if (!session) { res.status(404).json({ error: "session_not_found" }); return; }
  if (session.status !== "active") {
    res.status(410).json({ error: "session_closed", status: session.status });
    return;
  }
  if (session.expiresAt < new Date()) {
    await db
      .update(chatSessionsTable)
      .set({ status: "expired" })
      .where(eq(chatSessionsTable.id, sessionId));
    res.status(410).json({ error: "session_expired" });
    return;
  }

  const [message] = await db
    .insert(chatMessagesTable)
    .values({ sessionId, sender, content: content.trim() })
    .returning();

  res.json({ message });
});

router.post("/v/:rokneId/chat/:sessionId/acknowledge", async (req, res) => {
  const { sessionId } = req.params;

  const [session] = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, sessionId));

  if (!session) { res.status(404).json({ error: "session_not_found" }); return; }

  await db
    .update(chatSessionsTable)
    .set({ status: "acknowledged" })
    .where(eq(chatSessionsTable.id, sessionId));

  res.json({ ok: true });
});

export { router as chatRouter };
