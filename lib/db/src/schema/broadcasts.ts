import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const broadcastsTable = pgTable("broadcasts", {
  id: uuid("id").primaryKey().defaultRandom(),
  headline: text("headline").notNull(),
  body: text("body").notNull(),
  audience: text("audience").notNull().default("all"),
  deliveryMethods: text("delivery_methods").notNull().default("[]"),
  status: text("status").notNull().default("sent"),
  recipientCount: integer("recipient_count").notNull().default(0),
  readCount: integer("read_count").notNull().default(0),
  clickCount: integer("click_count").notNull().default(0),
  sentBy: uuid("sent_by").references(() => usersTable.id, { onDelete: "set null" }),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Broadcast = typeof broadcastsTable.$inferSelect;
