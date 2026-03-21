import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const medicalIdTable = pgTable("medical_id", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  bloodType: text("blood_type"),
  allergies: text("allergies"),
  criticalInfoEncrypted: text("critical_info_encrypted").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMedicalIdSchema = createInsertSchema(medicalIdTable).omit({
  id: true,
  updatedAt: true,
});

export type InsertMedicalId = z.infer<typeof insertMedicalIdSchema>;
export type MedicalId = typeof medicalIdTable.$inferSelect;
