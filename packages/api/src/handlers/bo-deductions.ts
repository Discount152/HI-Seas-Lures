/**
 * Backoffice deductions (time, mileage) and bank transactions.
 * Phase 3.9
 */
import type { Context } from "hono";
import { eq, and, gte, lte, desc, asc, isNotNull, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { requireBoPermission } from "../middleware/bo-auth";
import { timeEntry, mileageEntry, bankTransaction } from "../schema/bo";
import type { Env } from "../env";

const TIME_CATEGORIES = ["work_from_home", "travel", "other"] as const;
const MILEAGE_PURPOSES = ["business", "client_visit", "other"] as const;

function parseDate(s: string | null): Date | null {
  if (!s) return null;
  const d = new Date(String(s).slice(0, 10));
  return isNaN(d.getTime()) ? null : d;
}

function toDateStr(d: Date | string | null | undefined): string {
  if (!d) return "";
  if (typeof d === "string") return d.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

// ---- Time entries ----

export async function getBoTimeEntriesList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));

  const conditions = [];
  if (dateFrom) conditions.push(gte(timeEntry.date, dateFrom.toISOString().slice(0, 10)));
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(timeEntry.date, end.toISOString().slice(0, 10)));
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(timeEntry)
    .where(whereClause)
    .orderBy(desc(timeEntry.date), desc(timeEntry.createdAt))
    .limit(500);

  const results = rows.map((e) => ({
    id: e.id,
    user_id: e.userId,
    date: toDateStr(e.date),
    hours: String(e.hours ?? "0"),
    description: e.description ?? "",
    category: e.category ?? "other",
    created_at: e.createdAt?.toISOString() ?? "",
  }));

  return c.json({ results, count: results.length });
}

export async function getBoTimeEntryDetail(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const entryId = parseInt(c.req.param("entry_id"), 10);
  if (isNaN(entryId)) return c.json({ detail: "not found" }, 404);

  const [e] = await db.select().from(timeEntry).where(eq(timeEntry.id, entryId)).limit(1);
  if (!e) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: e.id,
    user_id: e.userId,
    date: toDateStr(e.date),
    hours: String(e.hours ?? "0"),
    description: e.description ?? "",
    category: e.category ?? "other",
    created_at: e.createdAt?.toISOString() ?? "",
    updated_at: e.updatedAt?.toISOString() ?? "",
  });
}

export async function patchBoTimeEntry(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const entryId = parseInt(c.req.param("entry_id"), 10);
  if (isNaN(entryId)) return c.json({ detail: "not found" }, 404);

  const [e] = await db.select().from(timeEntry).where(eq(timeEntry.id, entryId)).limit(1);
  if (!e) return c.json({ detail: "not found" }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const updates: Record<string, unknown> = {};
  if (body.date !== undefined) {
    const d = parseDate(body.date as string);
    if (d) updates.date = d.toISOString().slice(0, 10);
  }
  if (body.hours !== undefined) {
    const h = parseFloat(String(body.hours));
    if (!isNaN(h) && h >= 0) updates.hours = String(h);
  }
  if (body.description !== undefined) updates.description = String(body.description).slice(0, 255);
  if (body.category !== undefined && TIME_CATEGORIES.includes(body.category as (typeof TIME_CATEGORIES)[number])) {
    updates.category = body.category;
  }
  updates.updatedAt = new Date();

  if (Object.keys(updates).length > 1) {
    await db.update(timeEntry).set(updates as Record<string, unknown>).where(eq(timeEntry.id, entryId));
  }

  const [updated] = await db.select().from(timeEntry).where(eq(timeEntry.id, entryId)).limit(1);
  if (!updated) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: updated.id,
    user_id: updated.userId,
    date: toDateStr(updated.date),
    hours: String(updated.hours ?? "0"),
    description: updated.description ?? "",
    category: updated.category ?? "other",
    created_at: updated.createdAt?.toISOString() ?? "",
    updated_at: updated.updatedAt?.toISOString() ?? "",
  });
}

export async function deleteBoTimeEntry(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const entryId = parseInt(c.req.param("entry_id"), 10);
  if (isNaN(entryId)) return c.json({ detail: "not found" }, 404);

  const [e] = await db.select().from(timeEntry).where(eq(timeEntry.id, entryId)).limit(1);
  if (!e) return c.json({ detail: "not found" }, 404);

  await db.delete(timeEntry).where(eq(timeEntry.id, entryId));
  return new Response(null, { status: 204 });
}

export async function postBoTimeEntryCreate(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_deductions");
  if (err) return err;

  const user = await getAuthenticatedStaffUser(c as Parameters<typeof getAuthenticatedStaffUser>[0]);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const dateStr = body.date as string;
  const hoursVal = body.hours;
  if (!dateStr || hoursVal == null) return c.json({ detail: "date and hours required" }, 400);

  const entryDate = parseDate(dateStr);
  if (!entryDate) return c.json({ detail: "invalid date format (use YYYY-MM-DD)" }, 400);

  const hours = parseFloat(String(hoursVal));
  if (isNaN(hours) || hours < 0) return c.json({ detail: "invalid hours" }, 400);

  let category = String(body.category ?? "other").trim();
  if (!TIME_CATEGORIES.includes(category as (typeof TIME_CATEGORIES)[number])) category = "other";

  const db = getDb(c.env.DATABASE_URL);
  const [inserted] = await db
    .insert(timeEntry)
    .values({
      userId: user.id,
      date: entryDate.toISOString().slice(0, 10),
      hours: String(hours),
      description: String(body.description ?? "").slice(0, 255),
      category,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create" }, 500);

  return c.json(
    {
      id: inserted.id,
      user_id: inserted.userId,
      date: toDateStr(inserted.date),
      hours: String(inserted.hours ?? "0"),
      description: inserted.description ?? "",
      category: inserted.category ?? "other",
      created_at: inserted.createdAt?.toISOString() ?? "",
      updated_at: inserted.updatedAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoTimeEntriesExportCsv(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));

  const conditions = [];
  if (dateFrom) conditions.push(gte(timeEntry.date, dateFrom.toISOString().slice(0, 10)));
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(timeEntry.date, end.toISOString().slice(0, 10)));
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(timeEntry)
    .where(whereClause)
    .orderBy(asc(timeEntry.date), asc(timeEntry.createdAt));

  const CATEGORY_LABELS: Record<string, string> = {
    work_from_home: "Work from home",
    travel: "Travel",
    other: "Other",
  };

  const lines = ["Date,Hours,Category,Description,User"];
  for (const e of rows) {
    const dateStr = toDateStr(e.date);
    const cat = CATEGORY_LABELS[e.category ?? "other"] ?? e.category;
    lines.push([dateStr, e.hours ?? "0", cat, (e.description ?? "").replace(/"/g, '""'), String(e.userId)].join(","));
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="time-entries.csv"',
    },
  });
}

// ---- Mileage entries ----

export async function getBoMileageEntriesList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));

  const conditions = [];
  if (dateFrom) conditions.push(gte(mileageEntry.date, dateFrom.toISOString().slice(0, 10)));
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(mileageEntry.date, end.toISOString().slice(0, 10)));
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(mileageEntry)
    .where(whereClause)
    .orderBy(desc(mileageEntry.date), desc(mileageEntry.createdAt))
    .limit(500);

  const results = rows.map((e) => ({
    id: e.id,
    user_id: e.userId,
    date: toDateStr(e.date),
    km: String(e.km ?? "0"),
    description: e.description ?? "",
    purpose: e.purpose ?? "business",
    created_at: e.createdAt?.toISOString() ?? "",
  }));

  return c.json({ results, count: results.length });
}

export async function getBoMileageEntryDetail(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const entryId = parseInt(c.req.param("entry_id"), 10);
  if (isNaN(entryId)) return c.json({ detail: "not found" }, 404);

  const [e] = await db.select().from(mileageEntry).where(eq(mileageEntry.id, entryId)).limit(1);
  if (!e) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: e.id,
    user_id: e.userId,
    date: toDateStr(e.date),
    km: String(e.km ?? "0"),
    description: e.description ?? "",
    purpose: e.purpose ?? "business",
    created_at: e.createdAt?.toISOString() ?? "",
    updated_at: e.updatedAt?.toISOString() ?? "",
  });
}

export async function patchBoMileageEntry(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const entryId = parseInt(c.req.param("entry_id"), 10);
  if (isNaN(entryId)) return c.json({ detail: "not found" }, 404);

  const [e] = await db.select().from(mileageEntry).where(eq(mileageEntry.id, entryId)).limit(1);
  if (!e) return c.json({ detail: "not found" }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const updates: Record<string, unknown> = {};
  if (body.date !== undefined) {
    const d = parseDate(body.date as string);
    if (d) updates.date = d.toISOString().slice(0, 10);
  }
  if (body.km !== undefined) {
    const k = parseFloat(String(body.km));
    if (!isNaN(k) && k >= 0) updates.km = String(k);
  }
  if (body.description !== undefined) updates.description = String(body.description).slice(0, 255);
  if (body.purpose !== undefined && MILEAGE_PURPOSES.includes(body.purpose as (typeof MILEAGE_PURPOSES)[number])) {
    updates.purpose = body.purpose;
  }
  updates.updatedAt = new Date();

  if (Object.keys(updates).length > 1) {
    await db.update(mileageEntry).set(updates as Record<string, unknown>).where(eq(mileageEntry.id, entryId));
  }

  const [updated] = await db.select().from(mileageEntry).where(eq(mileageEntry.id, entryId)).limit(1);
  if (!updated) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: updated.id,
    user_id: updated.userId,
    date: toDateStr(updated.date),
    km: String(updated.km ?? "0"),
    description: updated.description ?? "",
    purpose: updated.purpose ?? "business",
    created_at: updated.createdAt?.toISOString() ?? "",
    updated_at: updated.updatedAt?.toISOString() ?? "",
  });
}

export async function deleteBoMileageEntry(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const entryId = parseInt(c.req.param("entry_id"), 10);
  if (isNaN(entryId)) return c.json({ detail: "not found" }, 404);

  const [e] = await db.select().from(mileageEntry).where(eq(mileageEntry.id, entryId)).limit(1);
  if (!e) return c.json({ detail: "not found" }, 404);

  await db.delete(mileageEntry).where(eq(mileageEntry.id, entryId));
  return new Response(null, { status: 204 });
}

export async function postBoMileageEntryCreate(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_deductions");
  if (err) return err;

  const user = await getAuthenticatedStaffUser(c as Parameters<typeof getAuthenticatedStaffUser>[0]);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const dateStr = body.date as string;
  const kmVal = body.km;
  if (!dateStr || kmVal == null) return c.json({ detail: "date and km required" }, 400);

  const entryDate = parseDate(dateStr);
  if (!entryDate) return c.json({ detail: "invalid date format (use YYYY-MM-DD)" }, 400);

  const km = parseFloat(String(kmVal));
  if (isNaN(km) || km < 0) return c.json({ detail: "invalid km" }, 400);

  let purpose = String(body.purpose ?? "business").trim();
  if (!MILEAGE_PURPOSES.includes(purpose as (typeof MILEAGE_PURPOSES)[number])) purpose = "business";

  const db = getDb(c.env.DATABASE_URL);
  const [inserted] = await db
    .insert(mileageEntry)
    .values({
      userId: user.id,
      date: entryDate.toISOString().slice(0, 10),
      km: String(km),
      description: String(body.description ?? "").slice(0, 255),
      purpose,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create" }, 500);

  return c.json(
    {
      id: inserted.id,
      user_id: inserted.userId,
      date: toDateStr(inserted.date),
      km: String(inserted.km ?? "0"),
      description: inserted.description ?? "",
      purpose: inserted.purpose ?? "business",
      created_at: inserted.createdAt?.toISOString() ?? "",
      updated_at: inserted.updatedAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoMileageEntriesExportCsv(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_deductions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));

  const conditions = [];
  if (dateFrom) conditions.push(gte(mileageEntry.date, dateFrom.toISOString().slice(0, 10)));
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(mileageEntry.date, end.toISOString().slice(0, 10)));
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(mileageEntry)
    .where(whereClause)
    .orderBy(asc(mileageEntry.date), asc(mileageEntry.createdAt));

  const PURPOSE_LABELS: Record<string, string> = {
    business: "Business",
    client_visit: "Client visit",
    other: "Other",
  };

  const lines = ["Date,Km,Purpose,Description,User"];
  for (const e of rows) {
    const dateStr = toDateStr(e.date);
    const purp = PURPOSE_LABELS[e.purpose ?? "business"] ?? e.purpose;
    lines.push([dateStr, e.km ?? "0", purp, (e.description ?? "").replace(/"/g, '""'), String(e.userId)].join(","));
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mileage-entries.csv"',
    },
  });
}

// ---- Bank transactions ----

export async function getBoBankTransactionsList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_bank_transactions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));
  const hasOrder = url.searchParams.get("has_order");
  const hasPurchase = url.searchParams.get("has_purchase");

  const conditions = [];
  if (dateFrom) conditions.push(gte(bankTransaction.date, dateFrom.toISOString().slice(0, 10)));
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(bankTransaction.date, end.toISOString().slice(0, 10)));
  }
  if (hasOrder === "true") conditions.push(isNotNull(bankTransaction.orderId));
  else if (hasOrder === "false") conditions.push(isNull(bankTransaction.orderId));
  if (hasPurchase === "true") conditions.push(isNotNull(bankTransaction.purchaseId));
  else if (hasPurchase === "false") conditions.push(isNull(bankTransaction.purchaseId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(bankTransaction)
    .where(whereClause)
    .orderBy(desc(bankTransaction.date), desc(bankTransaction.importedAt))
    .limit(500);

  const results = rows.map((t) => ({
    id: t.id,
    date: toDateStr(t.date),
    amount_cents: t.amountCents ?? 0,
    currency: t.currency ?? "EUR",
    counterparty_name: t.counterpartyName ?? "",
    counterparty_iban: t.counterpartyIban ?? "",
    reference: t.reference ?? "",
    imported_at: t.importedAt?.toISOString() ?? "",
    source_file: t.sourceFile ?? "",
    order_id: t.orderId,
    purchase_id: t.purchaseId,
  }));

  return c.json({ results, count: results.length });
}

export async function getBoBankTransactionDetail(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_bank_transactions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const transactionId = parseInt(c.req.param("transaction_id"), 10);
  if (isNaN(transactionId)) return c.json({ detail: "not found" }, 404);

  const [t] = await db.select().from(bankTransaction).where(eq(bankTransaction.id, transactionId)).limit(1);
  if (!t) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: t.id,
    date: toDateStr(t.date),
    amount_cents: t.amountCents ?? 0,
    currency: t.currency ?? "EUR",
    counterparty_name: t.counterpartyName ?? "",
    counterparty_iban: t.counterpartyIban ?? "",
    reference: t.reference ?? "",
    imported_at: t.importedAt?.toISOString() ?? "",
    source_file: t.sourceFile ?? "",
    order_id: t.orderId,
    purchase_id: t.purchaseId,
  });
}

export async function patchBoBankTransaction(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_bank_transactions");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const transactionId = parseInt(c.req.param("transaction_id"), 10);
  if (isNaN(transactionId)) return c.json({ detail: "not found" }, 404);

  const [t] = await db.select().from(bankTransaction).where(eq(bankTransaction.id, transactionId)).limit(1);
  if (!t) return c.json({ detail: "not found" }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const updates: Record<string, unknown> = {};
  if (body.order_id !== undefined) updates.orderId = body.order_id ? parseInt(String(body.order_id), 10) : null;
  if (body.purchase_id !== undefined) updates.purchaseId = body.purchase_id ? parseInt(String(body.purchase_id), 10) : null;

  if (Object.keys(updates).length > 0) {
    await db.update(bankTransaction).set(updates as Record<string, unknown>).where(eq(bankTransaction.id, transactionId));
  }

  const [updated] = await db.select().from(bankTransaction).where(eq(bankTransaction.id, transactionId)).limit(1);
  if (!updated) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: updated.id,
    date: toDateStr(updated.date),
    amount_cents: updated.amountCents ?? 0,
    currency: updated.currency ?? "EUR",
    counterparty_name: updated.counterpartyName ?? "",
    reference: updated.reference ?? "",
    order_id: updated.orderId,
    purchase_id: updated.purchaseId,
  });
}

export async function postBoBankTransactionsImport(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_bank_transactions");
  if (err) return err;

  const formData = await c.req.formData();
  const file = formData.get("file") as unknown as File | string | null;
  if (!file || typeof file === "string") return c.json({ detail: "No file provided" }, 400);

  let content: string;
  try {
    content = await file.text();
  } catch {
    return c.json({ detail: "File must be UTF-8 text" }, 400);
  }

  const sourceName = (file.name || "upload.csv").slice(0, 255);
  const lines = content.split(/\r?\n/).filter((l) => l.trim());
  const headers = lines[0]?.toLowerCase().split(",").map((h) => h.trim()) ?? [];
  const dateIdx = headers.findIndex((h) => h === "date");
  const amountIdx = headers.findIndex((h) => h === "amount");
  const currencyIdx = headers.findIndex((h) => h === "currency");
  const counterpartyIdx = headers.findIndex((h) => h === "counterparty_name" || h === "counterparty" || h === "name");
  const referenceIdx = headers.findIndex((h) => h === "reference" || h === "description");
  const ibanIdx = headers.findIndex((h) => h === "counterparty_iban" || h === "iban");

  if (dateIdx < 0 || amountIdx < 0) {
    return c.json({ detail: "CSV must have date and amount columns" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  let created = 0;
  const errors: string[] = [];

  for (let i = 1; i < Math.min(lines.length, 1001); i++) {
    const vals = lines[i].split(",").map((v) => v.trim());
    const dateStr = vals[dateIdx] ?? "";
    const amountStr = vals[amountIdx] ?? "";
    if (!dateStr || !amountStr) continue;

    let transDate: Date;
    try {
      transDate = new Date(dateStr.slice(0, 10));
      if (isNaN(transDate.getTime())) throw new Error("invalid");
    } catch {
      try {
        const [d, m, y] = dateStr.slice(0, 10).split(/[-/]/);
        transDate = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
        if (isNaN(transDate.getTime())) throw new Error("invalid");
      } catch {
        errors.push(`Row ${i + 2}: invalid date ${dateStr.slice(0, 20)}`);
        continue;
      }
    }

    let amountCents: number;
    try {
      const amountFloat = parseFloat(amountStr.replace(",", "."));
      amountCents = Math.round(amountFloat * 100);
    } catch {
      errors.push(`Row ${i + 2}: invalid amount ${amountStr.slice(0, 20)}`);
      continue;
    }

    const currency = (vals[currencyIdx] ?? "EUR").slice(0, 3) || "EUR";
    const counterparty = (vals[counterpartyIdx] ?? "").slice(0, 200);
    const reference = (vals[referenceIdx] ?? "").slice(0, 500);
    const counterpartyIban = (vals[ibanIdx] ?? "").slice(0, 34);

    await db.insert(bankTransaction).values({
      date: transDate.toISOString().slice(0, 10),
      amountCents,
      currency,
      counterpartyName: counterparty,
      counterpartyIban,
      reference,
      sourceFile: sourceName,
    });
    created++;
  }

  if (lines.length > 1000) errors.push("Stopped after 1000 rows");

  return c.json({ created, errors: errors.slice(0, 50) });
}
