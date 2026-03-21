import { pgTable, text, timestamp, uuid, pgEnum } from "drizzle-orm/pg-core";

export const chatStatusEnum = pgEnum("chat_status", ["active", "expired", "acknowledged"]);
export const chatSenderEnum = pgEnum("chat_sender", ["owner", "bystander"]);

export const chatSessionsTable = pgTable("chat_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  rokneId: uuid("rokne_id").notNull(),
  status: chatStatusEnum("status").notNull().default("active"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const chatMessagesTable = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => chatSessionsTable.id, { onDelete: "cascade" }),
  sender: chatSenderEnum("sender").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ChatSession = typeof chatSessionsTable.$inferSelect;
export type ChatMessage = typeof chatMessagesTable.$inferSelect;
