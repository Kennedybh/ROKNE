import { pgTable, text, uuid, timestamp, jsonb } from "drizzle-orm/pg-core";

export const systemLogsTable = pgTable("system_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type").notNull(),
  to: text("to").notNull(),
  message: text("message").notNull(),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type SystemLog = typeof systemLogsTable.$inferSelect;
