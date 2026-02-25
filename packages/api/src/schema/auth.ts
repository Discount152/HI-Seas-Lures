/**
 * Auth schema — auth_user and store_profile tables
 */
import {
  pgTable,
  bigserial,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

/** auth_user — user accounts */
export const authUser = pgTable("auth_user", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  username: varchar("username", { length: 150 }).notNull(),
  first_name: varchar("first_name", { length: 150 }).default(""),
  last_name: varchar("last_name", { length: 150 }).default(""),
  email: varchar("email", { length: 254 }).notNull(),
  password: varchar("password", { length: 128 }).notNull(),
  is_staff: boolean("is_staff").default(false),
  is_active: boolean("is_active").default(true),
  is_superuser: boolean("is_superuser").default(false),
  date_joined: timestamp("date_joined", { withTimezone: true }).defaultNow(),
  last_login: timestamp("last_login", { withTimezone: true }),
});

/** store_profile — extended user data (shipping, stripe, membership) */
export const storeProfile = pgTable("store_profile", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  user_id: integer("user_id").notNull().unique(),
  phone: varchar("phone", { length: 32 }).default(""),
  shipping_name: varchar("shipping_name", { length: 120 }).default(""),
  shipping_street: varchar("shipping_street", { length: 200 }).default(""),
  shipping_city: varchar("shipping_city", { length: 100 }).default(""),
  shipping_state: varchar("shipping_state", { length: 100 }).default(""),
  shipping_postcode: varchar("shipping_postcode", { length: 16 }).default(""),
  shipping_country: varchar("shipping_country", { length: 2 }).default(""),
  stripe_customer_id: varchar("stripe_customer_id", { length: 255 }).default(""),
  is_member: boolean("is_member").default(false),
  customer_group_id: integer("customer_group_id"),
  preferred_currency: varchar("preferred_currency", { length: 3 }).default("EUR"),
});

/** auth_group — roles */
export const authGroup = pgTable("auth_group", {
  id: integer("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
});

/** auth_permission — permission definitions */
export const authPermission = pgTable("auth_permission", {
  id: integer("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  contentTypeId: integer("content_type_id").notNull(),
  codename: varchar("codename", { length: 100 }).notNull(),
});

/** auth_user_groups — user <-> group M2M */
export const authUserGroups = pgTable("auth_user_groups", {
  id: integer("id").primaryKey(),
  userId: integer("user_id").notNull(),
  groupId: integer("group_id").notNull(),
});

/** auth_group_permissions — group <-> permission M2M */
export const authGroupPermissions = pgTable("auth_group_permissions", {
  id: integer("id").primaryKey(),
  groupId: integer("group_id").notNull(),
  permissionId: integer("permission_id").notNull(),
});

/** store_customergroup — B2B customer groups */
export const storeCustomerGroup = pgTable("store_customergroup", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
});
