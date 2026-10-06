/**
 * Store schema — store_* tables
 * Table/column names use snake_case to match existing DB
 */
import {
  pgTable,
  bigserial,
  bigint,
  varchar,
  text,
  integer,
  smallint,
  boolean,
  timestamp,
  date,
  decimal,
  primaryKey,
} from "drizzle-orm/pg-core";

export const product = pgTable("store_product", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  description: text("description").default(""),
  priceCents: integer("price_cents").notNull(),
  weightGrams: integer("weight_grams").default(500),
  image: varchar("image", { length: 100 }),
  isActive: boolean("is_active").default(true),
  isArchived: boolean("is_archived").default(false),
  markedForDeletion: boolean("marked_for_deletion").default(false),
  isPublished: boolean("is_published").default(false),
  isLimitedDrop: boolean("is_limited_drop").default(false),
  limitedDropReleasedAt: timestamp("limited_drop_released_at", { withTimezone: true }),
  isSubscription: boolean("is_subscription").default(false),
  vatRate: smallint("vat_rate").default(21),
  sku: varchar("sku", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const productTag = pgTable("store_producttag", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  category: varchar("category", { length: 20 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// M2M: product <-> producttag
export const productTags = pgTable("store_product_tags", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  producttagId: bigint("producttag_id", { mode: "number" }).notNull(),
});

export const productImage = pgTable("store_productimage", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  image: varchar("image", { length: 100 }).notNull(),
  altText: varchar("alt_text", { length: 200 }).default(""),
  sortOrder: integer("sort_order").default(0),
  isPrimary: boolean("is_primary").default(false),
});

export const productVariant = pgTable("store_productvariant", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  colorName: varchar("color_name", { length: 50 }).notNull(),
  colorHex: varchar("color_hex", { length: 7 }),
  image: varchar("image", { length: 100 }),
  isDefault: boolean("is_default").default(false),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const stockLevel = pgTable("store_stocklevel", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  locationId: varchar("location_id", { length: 50 }).default("main"),
  quantity: integer("quantity").default(0),
  reservedQuantity: integer("reserved_quantity").default(0),
  reorderPoint: integer("reorder_point"),
  reorderQuantity: integer("reorder_quantity"),
  lastMovementAt: timestamp("last_movement_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const productSkuAlias = pgTable("store_productskualias", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  sku: varchar("sku", { length: 50 }).notNull().unique(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const stockMovement = pgTable("store_stockmovement", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  movementId: varchar("movement_id", { length: 36 }).notNull().unique(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  stockLevelId: bigint("stock_level_id", { mode: "number" }),
  locationId: varchar("location_id", { length: 50 }).default("main"),
  movementType: varchar("movement_type", { length: 20 }).notNull(),
  quantityDelta: integer("quantity_delta").notNull(),
  quantityBefore: integer("quantity_before").notNull(),
  quantityAfter: integer("quantity_after").notNull(),
  referenceType: varchar("reference_type", { length: 50 }),
  referenceId: varchar("reference_id", { length: 255 }),
  userId: integer("user_id"),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const order = pgTable("store_order", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  status: varchar("status", { length: 20 }).default("pending"),
  email: varchar("email", { length: 254 }).notNull(),
  phone: varchar("phone", { length: 32 }).default(""),
  shippingName: varchar("shipping_name", { length: 120 }).notNull(),
  shippingStreet: varchar("shipping_street", { length: 200 }).notNull(),
  shippingCity: varchar("shipping_city", { length: 100 }).notNull(),
  shippingState: varchar("shipping_state", { length: 100 }).default(""),
  shippingPostcode: varchar("shipping_postcode", { length: 16 }).notNull(),
  shippingCountry: varchar("shipping_country", { length: 2 }).default("NL"),
  currency: varchar("currency", { length: 3 }).default("EUR"),
  subtotalCents: integer("subtotal_cents").default(0),
  discountCents: integer("discount_cents").default(0),
  shippingCents: integer("shipping_cents").default(0),
  totalCents: integer("total_cents").default(0),
  totalVatCents: integer("total_vat_cents").default(0),
  invoiceNumber: varchar("invoice_number", { length: 32 }),
  invoiceDate: date("invoice_date"),
  supplyDate: date("supply_date"),
  customerVatId: varchar("customer_vat_id", { length: 32 }),
  simplifiedInvoice: boolean("simplified_invoice").default(false),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }),
  isTest: boolean("is_test").default(false),
});

export const orderItem = pgTable("store_orderitem", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  orderId: bigint("order_id", { mode: "number" }).notNull(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  productName: varchar("product_name", { length: 200 }).notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  weightGrams: integer("weight_grams").default(0),
  vatRatePercent: smallint("vat_rate_percent").default(21),
  vatCents: integer("vat_cents").default(0),
  quantity: integer("quantity").notNull(),
  lineTotalCents: integer("line_total_cents").notNull(),
});

export const storeReturn = pgTable("store_return", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  orderId: bigint("order_id", { mode: "number" }).notNull(),
  userId: integer("user_id"),
  status: varchar("status", { length: 20 }).default("requested"),
  reason: text("reason").default(""),
  rmaNumber: varchar("rma_number", { length: 32 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const returnItem = pgTable("store_returnitem", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  returnRequestId: bigint("return_request_id", { mode: "number" }).notNull(),
  orderItemId: bigint("order_item_id", { mode: "number" }).notNull(),
  quantity: integer("quantity").notNull(),
});

export const wishlist = pgTable("store_wishlist", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id").notNull(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const blogPost = pgTable("store_blogpost", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  excerpt: text("excerpt").default(""),
  body: text("body").default(""),
  isPublished: boolean("is_published").default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const newsletterSubscriber = pgTable("store_newslettersubscriber", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const visitorDay = pgTable("store_visitorday", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  visitorId: varchar("visitor_id", { length: 36 }).notNull(),
  day: date("day").notNull(),
  hits: integer("hits").default(1),
  firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow(),
});

export const subscription = pgTable("store_subscription", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id").notNull(),
  productId: bigint("product_id", { mode: "number" }).notNull(),
  status: varchar("status", { length: 20 }).default("active"),
  quantity: integer("quantity").default(1),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const userNotification = pgTable("store_usernotification", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id").notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  message: text("message").default(""),
  payload: text("payload"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** store_promotion — promotions/discounts with scope (all, categories, custom group) */
export const promotion = pgTable("store_promotion", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  code: varchar("code", { length: 32 }),
  type: varchar("type", { length: 32 }).notNull(), // percentage_discount | fixed_amount | free_shipping
  percentage: integer("percentage").default(0),
  amountCents: integer("amount_cents").default(0),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  isActive: boolean("is_active").default(true),
  scopeType: varchar("scope_type", { length: 32 }).notNull(), // all | categories | custom_group
  categorySlugs: text("category_slugs"), // JSON array when scope_type=categories
  customGroupName: varchar("custom_group_name", { length: 200 }),
  productIds: text("product_ids"), // JSON array of product IDs
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
