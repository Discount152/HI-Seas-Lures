/**
 * Backoffice schema — bo_* tables
 */
import { pgTable, bigserial, bigint, varchar, text, integer, timestamp, date, numeric } from "drizzle-orm/pg-core";

/** bo_site_image — site-wide image slots (hero, logo, trustbar, etc.); stored in R2, key here */
export const siteImage = pgTable("bo_site_image", {
  slot: varchar("slot", { length: 80 }).notNull().primaryKey(),
  r2Key: varchar("r2_key", { length: 255 }).notNull(),
  contentType: varchar("content_type", { length: 100 }).default("image/png"),
  /** CSS object-position for display (e.g. "center 40%", "center top") so images crop correctly */
  objectPosition: varchar("object_position", { length: 80 }).default("center 50%"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_stories_block — Stories page content blocks (text, image, video) */
export const storiesBlock = pgTable("bo_stories_block", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  type: varchar("type", { length: 20 }).notNull(), // 'text' | 'image' | 'video'
  /** For text: body. For video: embed URL (e.g. YouTube). Empty for image. */
  content: text("content").default(""),
  /** For type=image: R2 key. Null for text/video. */
  r2Key: varchar("r2_key", { length: 255 }),
  contentType: varchar("content_type", { length: 100 }),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_storefront_copy — key-value storefront copy overrides */
export const storefrontCopy = pgTable("bo_storefront_copy", {
  key: varchar("key", { length: 200 }).notNull().primaryKey(),
  value: text("value").default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_easter_copy — easter egg copy overrides (same keys as storefront copy) */
export const easterCopy = pgTable("bo_easter_copy", {
  key: varchar("key", { length: 200 }).notNull().primaryKey(),
  value: text("value").default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_easter_splash — single-row splash config; image from site image slot easter_splash */
export const easterSplash = pgTable("bo_easter_splash", {
  id: integer("id").primaryKey().default(1),
  message: text("message").default(""),
  durationSeconds: integer("duration_seconds").default(6),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_company_settings — company details for invoices */
export const companySettings = pgTable("bo_company_settings", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyName: varchar("company_name", { length: 200 }).default(""),
  companyAddress: text("company_address").default(""),
  vatNumber: varchar("vat_number", { length: 32 }).default(""),
  nextInvoiceNumber: integer("next_invoice_number").default(1),
});

/** bo_document — documents attached to orders, purchases, payroll */
export const document = pgTable("bo_document", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  contentTypeId: integer("content_type_id").notNull(),
  objectId: integer("object_id").notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  file: varchar("file", { length: 255 }).notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).defaultNow(),
});

/** django_content_type — generic FK (Document links to Order via content type) */
export const contentType = pgTable("django_content_type", {
  id: integer("id").primaryKey(),
  appLabel: varchar("app_label", { length: 100 }).notNull(),
  model: varchar("model", { length: 100 }).notNull(),
});

/** bo_purchase — expense entries for VAT deduction */
export const purchase = pgTable("bo_purchase", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  supplierName: varchar("supplier_name", { length: 200 }).notNull(),
  supplierVatId: varchar("supplier_vat_id", { length: 32 }).default(""),
  invoiceNumber: varchar("invoice_number", { length: 64 }).default(""),
  invoiceDate: date("invoice_date"),
  supplyDate: date("supply_date"),
  description: text("description").default(""),
  amountExVatCents: integer("amount_ex_vat_cents").default(0),
  vatRatePercent: integer("vat_rate_percent").default(21),
  vatCents: integer("vat_cents").default(0),
  amountInclVatCents: integer("amount_incl_vat_cents").default(0),
  category: varchar("category", { length: 32 }).default("other"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_payroll_employee — employees for payroll record-keeping */
export const payrollEmployee = pgTable("bo_payroll_employee", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  identifier: varchar("identifier", { length: 64 }).default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** bo_payroll_payment — payment records */
export const payrollPayment = pgTable("bo_payroll_payment", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  employeeId: bigint("employee_id", { mode: "number" }).notNull(),
  paymentDate: date("payment_date").notNull(),
  grossAmountCents: integer("gross_amount_cents").default(0),
  note: varchar("note", { length: 255 }).default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** bo_tax_deadline — configurable tax deadlines for calendar */
export const taxDeadline = pgTable("bo_tax_deadline", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  deadlineType: varchar("deadline_type", { length: 32 }).notNull(),
  dueDate: date("due_date").notNull(),
  reminderDays: integer("reminder_days").default(7),
  label: varchar("label", { length: 128 }).default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/** bo_time_entry — time logged for tax deductions */
export const timeEntry = pgTable("bo_time_entry", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id").notNull(),
  date: date("date").notNull(),
  hours: numeric("hours", { precision: 5, scale: 2 }).notNull(),
  description: varchar("description", { length: 255 }).default(""),
  category: varchar("category", { length: 32 }).default("other"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_mileage_entry — mileage for business travel (tax deduction) */
export const mileageEntry = pgTable("bo_mileage_entry", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id").notNull(),
  date: date("date").notNull(),
  km: numeric("km", { precision: 8, scale: 2 }).notNull(),
  description: varchar("description", { length: 255 }).default(""),
  purpose: varchar("purpose", { length: 32 }).default("business"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/** bo_bank_transaction — imported bank statement lines */
export const bankTransaction = pgTable("bo_bank_transaction", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  date: date("date").notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: varchar("currency", { length: 3 }).default("EUR"),
  counterpartyName: varchar("counterparty_name", { length: 200 }).default(""),
  counterpartyIban: varchar("counterparty_iban", { length: 34 }).default(""),
  reference: varchar("reference", { length: 500 }).default(""),
  importedAt: timestamp("imported_at", { withTimezone: true }).defaultNow(),
  sourceFile: varchar("source_file", { length: 255 }).default(""),
  orderId: bigint("order_id", { mode: "number" }),
  purchaseId: bigint("purchase_id", { mode: "number" }),
});

/** bo_auditlog — staff action audit trail */
export const auditLog = pgTable("bo_auditlog", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: integer("user_id"),
  action: varchar("action", { length: 80 }).notNull(),
  targetType: varchar("target_type", { length: 50 }).default(""),
  targetId: varchar("target_id", { length: 80 }).default(""),
  detail: text("detail").default("{}"),
  ipAddress: varchar("ip_address", { length: 45 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});
