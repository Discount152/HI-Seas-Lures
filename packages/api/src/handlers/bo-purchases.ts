/**
 * Backoffice purchases (expenses) handlers.
 * GET/POST /bo/api/purchases, GET/PATCH /bo/api/purchases/:id
 * GET/POST /bo/api/purchases/:id/documents
 */
import type { Context } from "hono";
import { eq, and, desc, asc, gte, lte, ilike, sql } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { requireBoPermission } from "../middleware/bo-auth";
import { purchase, document, contentType } from "../schema/bo";
import type { Env } from "../env";
type R2Bucket = { put: (k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) => Promise<void> };

const PURCHASE_CATEGORIES = ["stock", "marketing", "shipping", "professional_fees", "other"] as const;
const DOCUMENT_KINDS = ["receipt", "incoming_invoice"] as const;

function parseDate(s: string | null): Date | null {
  if (!s) return null;
  const d = new Date(String(s).slice(0, 10));
  return isNaN(d.getTime()) ? null : d;
}

export async function getBoPurchasesList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_purchases");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("page_size") ?? "50", 10) || 50));
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));
  const supplier = url.searchParams.get("supplier")?.trim();
  const category = url.searchParams.get("category")?.trim();
  const ordering = url.searchParams.get("ordering") || "-invoice_date";

  const conditions = [];
  if (dateFrom) conditions.push(gte(purchase.invoiceDate, dateFrom.toISOString().split("T")[0]));
  if (dateTo) conditions.push(lte(purchase.invoiceDate, dateTo.toISOString().split("T")[0]));
  if (supplier) conditions.push(ilike(purchase.supplierName, `%${supplier}%`));
  if (category && PURCHASE_CATEGORIES.includes(category as (typeof PURCHASE_CATEGORIES)[number])) {
    conditions.push(eq(purchase.category, category));
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderBy =
    ordering === "invoice_date"
      ? asc(purchase.invoiceDate)
      : ordering === "-invoice_date"
        ? desc(purchase.invoiceDate)
        : ordering === "created_at"
          ? asc(purchase.createdAt)
          : ordering === "-created_at"
            ? desc(purchase.createdAt)
            : ordering === "amount_incl_vat_cents"
              ? asc(purchase.amountInclVatCents)
              : ordering === "-amount_incl_vat_cents"
                ? desc(purchase.amountInclVatCents)
                : ordering === "supplier_name"
                  ? asc(purchase.supplierName)
                  : ordering === "-supplier_name"
                    ? desc(purchase.supplierName)
                    : desc(purchase.invoiceDate);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(purchase)
    .where(whereClause ?? sql`1=1`);
  const totalCount = countRow?.count ?? 0;
  const numPages = Math.ceil(totalCount / pageSize);

  const rows = await db
    .select()
    .from(purchase)
    .where(whereClause ?? sql`1=1`)
    .orderBy(orderBy, desc(purchase.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const results = rows.map((p) => ({
    id: p.id,
    supplier_name: p.supplierName ?? "",
    supplier_vat_id: p.supplierVatId ?? "",
    invoice_number: p.invoiceNumber ?? "",
    invoice_date: p.invoiceDate?.slice(0, 10) ?? null,
    supply_date: p.supplyDate?.slice(0, 10) ?? null,
    description: p.description ?? "",
    amount_ex_vat_cents: p.amountExVatCents ?? 0,
    vat_rate_percent: p.vatRatePercent ?? 21,
    vat_cents: p.vatCents ?? 0,
    amount_incl_vat_cents: p.amountInclVatCents ?? 0,
    category: p.category ?? "other",
    created_at: p.createdAt?.toISOString() ?? "",
    updated_at: p.updatedAt?.toISOString() ?? "",
  }));

  return c.json({ results, count: totalCount, page, page_size: pageSize, num_pages: numPages });
}

export async function postBoPurchaseCreate(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_purchases");
  if (err) return err;

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const supplierName = String(body.supplier_name ?? "").trim();
  if (!supplierName) return c.json({ detail: "supplier_name is required" }, 400);

  const amountEx = Math.max(0, parseInt(String(body.amount_ex_vat_cents ?? 0), 10) || 0);
  let vatRate = parseInt(String(body.vat_rate_percent ?? 21), 10) || 21;
  if (![0, 9, 21].includes(vatRate)) vatRate = 21;
  let vatCents = parseInt(String(body.vat_cents ?? 0), 10) || 0;
  if (vatCents === 0 && amountEx > 0) vatCents = Math.round(amountEx * vatRate / 100);
  let amountIncl = parseInt(String(body.amount_incl_vat_cents ?? 0), 10) || 0;
  if (amountIncl === 0) amountIncl = amountEx + vatCents;

  const invoiceDate = parseDate(body.invoice_date as string);
  const supplyDate = parseDate(body.supply_date as string);
  let category = String(body.category ?? "other").trim();
  if (!PURCHASE_CATEGORIES.includes(category as (typeof PURCHASE_CATEGORIES)[number])) category = "other";

  const db = getDb(c.env.DATABASE_URL);
  const [inserted] = await db
    .insert(purchase)
    .values({
      supplierName,
      supplierVatId: String(body.supplier_vat_id ?? "").slice(0, 32),
      invoiceNumber: String(body.invoice_number ?? "").slice(0, 64),
      invoiceDate: invoiceDate ? invoiceDate.toISOString().split("T")[0] : null,
      supplyDate: supplyDate ? supplyDate.toISOString().split("T")[0] : null,
      description: String(body.description ?? "").slice(0, 2000),
      amountExVatCents: amountEx,
      vatRatePercent: vatRate,
      vatCents: vatCents,
      amountInclVatCents: amountIncl,
      category,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create" }, 500);

  return c.json(
    {
      id: inserted.id,
      supplier_name: inserted.supplierName,
      supplier_vat_id: inserted.supplierVatId ?? "",
      invoice_number: inserted.invoiceNumber ?? "",
      invoice_date: inserted.invoiceDate?.slice(0, 10) ?? null,
      supply_date: inserted.supplyDate?.slice(0, 10) ?? null,
      description: inserted.description ?? "",
      amount_ex_vat_cents: inserted.amountExVatCents ?? 0,
      vat_rate_percent: inserted.vatRatePercent ?? 21,
      vat_cents: inserted.vatCents ?? 0,
      amount_incl_vat_cents: inserted.amountInclVatCents ?? 0,
      category: inserted.category ?? "other",
      created_at: inserted.createdAt?.toISOString() ?? "",
      updated_at: inserted.updatedAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoPurchaseDetail(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_purchases");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const id = parseInt(c.req.param("id"), 10);
  if (isNaN(id)) return c.json({ detail: "not found" }, 404);

  const [p] = await db.select().from(purchase).where(eq(purchase.id, id)).limit(1);
  if (!p) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: p.id,
    supplier_name: p.supplierName ?? "",
    supplier_vat_id: p.supplierVatId ?? "",
    invoice_number: p.invoiceNumber ?? "",
    invoice_date: p.invoiceDate?.slice(0, 10) ?? null,
    supply_date: p.supplyDate?.slice(0, 10) ?? null,
    description: p.description ?? "",
    amount_ex_vat_cents: p.amountExVatCents ?? 0,
    vat_rate_percent: p.vatRatePercent ?? 21,
    vat_cents: p.vatCents ?? 0,
    amount_incl_vat_cents: p.amountInclVatCents ?? 0,
    category: p.category ?? "other",
    created_at: p.createdAt?.toISOString() ?? "",
    updated_at: p.updatedAt?.toISOString() ?? "",
  });
}

export async function patchBoPurchase(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_purchases");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const id = parseInt(c.req.param("id"), 10);
  if (isNaN(id)) return c.json({ detail: "not found" }, 404);

  const [p] = await db.select().from(purchase).where(eq(purchase.id, id)).limit(1);
  if (!p) return c.json({ detail: "not found" }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const updates: Record<string, unknown> = {};
  if (body.supplier_name !== undefined) updates.supplierName = String(body.supplier_name).slice(0, 200);
  if (body.supplier_vat_id !== undefined) updates.supplierVatId = String(body.supplier_vat_id).slice(0, 32);
  if (body.invoice_number !== undefined) updates.invoiceNumber = String(body.invoice_number).slice(0, 64);
  if (body.invoice_date !== undefined) {
    const d = parseDate(body.invoice_date as string);
    updates.invoiceDate = d ? d.toISOString().split("T")[0] : null;
  }
  if (body.supply_date !== undefined) {
    const d = parseDate(body.supply_date as string);
    updates.supplyDate = d ? d.toISOString().split("T")[0] : null;
  }
  if (body.description !== undefined) updates.description = String(body.description).slice(0, 2000);
  if (body.amount_ex_vat_cents !== undefined) updates.amountExVatCents = Math.max(0, parseInt(String(body.amount_ex_vat_cents), 10) || 0);
  if (body.vat_rate_percent !== undefined) {
    const r = parseInt(String(body.vat_rate_percent), 10);
    if ([0, 9, 21].includes(r)) updates.vatRatePercent = r;
  }
  if (body.vat_cents !== undefined) updates.vatCents = Math.max(0, parseInt(String(body.vat_cents), 10) || 0);
  if (body.amount_incl_vat_cents !== undefined) updates.amountInclVatCents = Math.max(0, parseInt(String(body.amount_incl_vat_cents), 10) || 0);
  if (body.category !== undefined && PURCHASE_CATEGORIES.includes(String(body.category) as (typeof PURCHASE_CATEGORIES)[number])) {
    updates.category = body.category;
  }
  updates.updatedAt = new Date();

  if (Object.keys(updates).length > 1) {
    await db.update(purchase).set(updates as Record<string, unknown>).where(eq(purchase.id, id));
  }

  const [updated] = await db.select().from(purchase).where(eq(purchase.id, id)).limit(1);
  if (!updated) return c.json({ detail: "not found" }, 404);

  return c.json({
    id: updated.id,
    supplier_name: updated.supplierName ?? "",
    supplier_vat_id: updated.supplierVatId ?? "",
    invoice_number: updated.invoiceNumber ?? "",
    invoice_date: updated.invoiceDate?.slice(0, 10) ?? null,
    supply_date: updated.supplyDate?.slice(0, 10) ?? null,
    description: updated.description ?? "",
    amount_ex_vat_cents: updated.amountExVatCents ?? 0,
    vat_rate_percent: updated.vatRatePercent ?? 21,
    vat_cents: updated.vatCents ?? 0,
    amount_incl_vat_cents: updated.amountInclVatCents ?? 0,
    category: updated.category ?? "other",
    created_at: updated.createdAt?.toISOString() ?? "",
    updated_at: updated.updatedAt?.toISOString() ?? "",
  });
}

export async function getBoPurchaseDocuments(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_purchases");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const purchaseId = parseInt(c.req.param("id"), 10);
  if (isNaN(purchaseId)) return c.json({ detail: "not found" }, 404);

  const [p] = await db.select().from(purchase).where(eq(purchase.id, purchaseId)).limit(1);
  if (!p) return c.json({ detail: "not found" }, 404);

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "purchase")))
    .limit(1);

  if (!ct) return c.json({ results: [] });

  const docs = await db
    .select({ id: document.id, kind: document.kind, file: document.file, uploadedAt: document.uploadedAt })
    .from(document)
    .where(and(eq(document.contentTypeId, ct.id), eq(document.objectId, purchaseId)))
    .orderBy(desc(document.uploadedAt));

  const results = docs.map((d) => {
    const f = d.file ?? "";
    return {
      id: d.id,
      kind: d.kind,
      file: f ? `/bo/api/purchases/${purchaseId}/documents/${d.id}/file` : null,
      file_name: f.split("/").pop() ?? null,
      uploaded_at: d.uploadedAt?.toISOString() ?? "",
    };
  });

  return c.json({ results });
}

export async function postBoPurchaseDocumentUpload(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_purchases");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const purchaseId = parseInt(c.req.param("id"), 10);
  if (isNaN(purchaseId)) return c.json({ detail: "not found" }, 404);

  const [p] = await db.select().from(purchase).where(eq(purchase.id, purchaseId)).limit(1);
  if (!p) return c.json({ detail: "not found" }, 404);

  const formData = await c.req.formData();
  const file = formData.get("file") as unknown as File | string | null;
  if (!file || typeof file === "string") return c.json({ detail: "No file provided" }, 400);

  const kind = (formData.get("kind") as string)?.trim() || "receipt";
  if (!DOCUMENT_KINDS.includes(kind as (typeof DOCUMENT_KINDS)[number])) {
    return c.json({ detail: "Invalid kind" }, 400);
  }

  const env = c.env as Env;
  if (!env.R2_BUCKET) {
    return c.json({ detail: "Document upload requires R2. Configure R2_BUCKET in wrangler.toml." }, 501);
  }

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "purchase")))
    .limit(1);

  if (!ct) return c.json({ detail: "Content type not found" }, 500);

  const unique = crypto.randomUUID().slice(0, 8);
  const safeName = (file.name || "file").replace(/\s/g, "_").slice(0, 80);
  const key = `bo/documents/${kind}/${purchaseId}_${unique}_${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  await env.R2_BUCKET.put(key, arrayBuffer, {
    httpMetadata: { contentType: file.type || "application/octet-stream" },
  });

  const [inserted] = await db
    .insert(document)
    .values({ contentTypeId: ct.id, objectId: purchaseId, kind, file: key })
    .returning({ id: document.id, kind: document.kind, file: document.file, uploadedAt: document.uploadedAt });

  const f = inserted?.file ?? "";
  return c.json(
    {
      id: inserted?.id,
      kind: inserted?.kind,
      file: `/bo/api/purchases/${purchaseId}/documents/${inserted?.id}/file`,
      file_name: f.split("/").pop() ?? null,
      uploaded_at: inserted?.uploadedAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoPurchaseDocumentFile(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const purchaseId = parseInt(c.req.param("id"), 10);
  const docId = parseInt(c.req.param("docId"), 10);
  if (isNaN(purchaseId) || isNaN(docId)) return c.json({ error: "Invalid ID" }, 400);

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "purchase")))
    .limit(1);

  if (!ct) return c.json({ error: "Not found" }, 404);

  const [doc] = await db
    .select({ file: document.file })
    .from(document)
    .where(and(eq(document.id, docId), eq(document.contentTypeId, ct.id), eq(document.objectId, purchaseId)))
    .limit(1);

  if (!doc?.file) return c.json({ error: "Not found" }, 404);

  const env = c.env as { R2_BUCKET?: { get: (k: string) => Promise<{ body: ReadableStream } | null> } };
  if (!env.R2_BUCKET) return c.json({ error: "File storage not configured" }, 501);

  const obj = await env.R2_BUCKET.get(doc.file);
  if (!obj) return c.json({ error: "File not found" }, 404);

  return new Response(obj.body, {
    headers: {
      "Content-Disposition": `attachment; filename="${doc.file.split("/").pop() ?? "document"}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
