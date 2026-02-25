/**
 * Backoffice documents list (global archive).
 * GET /bo/api/documents
 */
import type { Context } from "hono";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { requireBoPermission } from "../middleware/bo-auth";
import { document, contentType } from "../schema/bo";
import type { Env } from "../env";

const DOCUMENT_KINDS = ["outgoing_invoice", "incoming_invoice", "receipt", "payslip"] as const;

function parseDate(s: string | null): Date | null {
  if (!s) return null;
  const d = new Date(String(s).slice(0, 10));
  return isNaN(d.getTime()) ? null : d;
}

export async function getBoDocumentsList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_orders");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const linkedType = url.searchParams.get("linked_type")?.trim().toLowerCase();
  const kind = url.searchParams.get("kind")?.trim();
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));

  const ctOrder = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "store"), eq(contentType.model, "order")))
    .limit(1);
  const ctPurchase = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "purchase")))
    .limit(1);
  const ctPayroll = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "payrollpayment")))
    .limit(1);

  const ctOrderId = ctOrder[0]?.id;
  const ctPurchaseId = ctPurchase[0]?.id;
  const ctPayrollId = ctPayroll[0]?.id;

  const conditions = [];
  if (linkedType === "order" && ctOrderId) conditions.push(eq(document.contentTypeId, ctOrderId));
  else if (linkedType === "purchase" && ctPurchaseId) conditions.push(eq(document.contentTypeId, ctPurchaseId));
  else if (linkedType === "payroll" && ctPayrollId) conditions.push(eq(document.contentTypeId, ctPayrollId));

  if (kind && DOCUMENT_KINDS.includes(kind as (typeof DOCUMENT_KINDS)[number])) {
    conditions.push(eq(document.kind, kind));
  }

  if (dateFrom) {
    const start = new Date(dateFrom);
    start.setHours(0, 0, 0, 0);
    conditions.push(gte(document.uploadedAt, start));
  }
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(document.uploadedAt, end));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const docs = await db
    .select({
      id: document.id,
      contentTypeId: document.contentTypeId,
      objectId: document.objectId,
      kind: document.kind,
      file: document.file,
      uploadedAt: document.uploadedAt,
    })
    .from(document)
    .where(whereClause ?? sql`1=1`)
    .orderBy(desc(document.uploadedAt))
    .limit(500);

  const idToType: Record<number, string> = {};
  if (ctOrderId) idToType[ctOrderId] = "order";
  if (ctPurchaseId) idToType[ctPurchaseId] = "purchase";
  if (ctPayrollId) idToType[ctPayrollId] = "payroll";

  const results = docs.map((d) => {
    const linkedTypeVal = idToType[d.contentTypeId] ?? "other";
    const f = d.file ?? "";
    let fileUrl: string | null = null;
    if (f) {
      if (linkedTypeVal === "order") fileUrl = `/bo/api/orders/${d.objectId}/documents/${d.id}/file`;
      else if (linkedTypeVal === "purchase") fileUrl = `/bo/api/purchases/${d.objectId}/documents/${d.id}/file`;
      else if (linkedTypeVal === "payroll") fileUrl = `/bo/api/payroll/payments/${d.objectId}/documents/${d.id}/file`;
    }
    return {
      id: d.id,
      kind: d.kind,
      file: fileUrl,
      file_name: f ? f.split("/").pop() ?? null : null,
      uploaded_at: d.uploadedAt?.toISOString() ?? "",
      linked_type: linkedTypeVal,
      linked_id: d.objectId,
    };
  });

  return c.json({ results, count: results.length });
}
