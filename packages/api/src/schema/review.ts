/**
 * Review schema — store_review table
 */
import { pgTable, bigserial, bigint, integer, varchar, text, timestamp } from "drizzle-orm/pg-core";

export const review = pgTable("store_review", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  userId: integer("user_id").notNull(),
  rating: integer("rating").notNull(),
  title: varchar("title", { length: 200 }).default(""),
  body: text("body").default(""),
  status: varchar("status", { length: 20 }).default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
