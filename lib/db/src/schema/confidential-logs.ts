import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const confidentialAccessLogsTable = pgTable("confidential_access_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  adminName: text("admin_name"),
  reason: text("reason").notNull(),
  targetUserId: uuid("target_user_id"),
  targetQuery: text("target_query"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ConfidentialAccessLog = typeof confidentialAccessLogsTable.$inferSelect;
