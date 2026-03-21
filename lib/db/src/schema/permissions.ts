import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const permissionsTable = pgTable("permissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  location: text("location").notNull().default("not_requested"),
  motion: text("motion").notNull().default("not_requested"),
  notifications: text("notifications").notNull().default("not_requested"),
  microphone: text("microphone").notNull().default("not_requested"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPermissionsSchema = createInsertSchema(
  permissionsTable
).omit({ id: true, updatedAt: true });

export type InsertPermissions = z.infer<typeof insertPermissionsSchema>;
export type Permissions = typeof permissionsTable.$inferSelect;
