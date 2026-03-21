import { pgTable, text, integer, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const emergencyContactsTable = pgTable("emergency_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  relation: text("relation").notNull(),
  phone: text("phone").notNull(),
  order: integer("order").notNull().default(1),
});

export const insertEmergencyContactSchema = createInsertSchema(
  emergencyContactsTable
).omit({ id: true });

export type InsertEmergencyContact = z.infer<
  typeof insertEmergencyContactSchema
>;
export type EmergencyContact = typeof emergencyContactsTable.$inferSelect;
