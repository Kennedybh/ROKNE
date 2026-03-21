import { jsonb, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { vehiclesTable } from "./vehicles";

export const scanImagesTable = pgTable("scan_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  vehicleId: uuid("vehicle_id").references(() => vehiclesTable.id, { onDelete: "set null" }),
  rokneId: text("rokne_id"),
  imageData: text("image_data").notNull(),
  mimeType: text("mime_type").notNull().default("image/jpeg"),
  exifData: jsonb("exif_data"),
  lat: numeric("lat"),
  lon: numeric("lon"),
  accuracy: numeric("accuracy"),
  sha256Hash: text("sha256_hash"),
  capturedAt: timestamp("captured_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ScanImage = typeof scanImagesTable.$inferSelect;
