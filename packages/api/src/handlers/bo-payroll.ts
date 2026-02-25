/**
 * Backoffice payroll handlers.
 * GET/POST /bo/api/payroll/employees
 * GET/POST /bo/api/payroll/payments
 * GET/POST /bo/api/payroll/payments/:id/documents
 */
import type { Context } from "hono";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { requireBoPermission } from "../middleware/bo-auth";
import { payrollEmployee, payrollPayment, document, contentType } from "../schema/bo";
import type { Env } from "../env";
type R2Bucket = { put: (k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) => Promise<void> };

function parseDate(s: string | null): Date | null {
  if (!s) return null;
  const d = new Date(String(s).slice(0, 10));
  return isNaN(d.getTime()) ? null : d;
}

export async function getBoPayrollEmployees(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_payroll");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const rows = await db.select().from(payrollEmployee).orderBy(payrollEmployee.name);

  const results = rows.map((e) => ({
    id: e.id,
    name: e.name,
    identifier: e.identifier ?? "",
    created_at: e.createdAt?.toISOString() ?? "",
  }));

  return c.json({ results });
}

export async function postBoPayrollEmployeeCreate(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_payroll");
  if (err) return err;

  let body: { name?: string; identifier?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const name = String(body.name ?? "").trim();
  if (!name) return c.json({ detail: "name is required" }, 400);

  const db = getDb(c.env.DATABASE_URL);
  const [inserted] = await db
    .insert(payrollEmployee)
    .values({ name, identifier: String(body.identifier ?? "").slice(0, 64), createdAt: new Date() })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create" }, 500);

  return c.json(
    {
      id: inserted.id,
      name: inserted.name,
      identifier: inserted.identifier ?? "",
      created_at: inserted.createdAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoPayrollPayments(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_payroll");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const employeeId = url.searchParams.get("employee_id");
  const dateFrom = parseDate(url.searchParams.get("date_from"));
  const dateTo = parseDate(url.searchParams.get("date_to"));

  const conditions = [];
  if (employeeId) {
    const eid = parseInt(employeeId, 10);
    if (!isNaN(eid)) conditions.push(eq(payrollPayment.employeeId, eid));
  }
  if (dateFrom) conditions.push(gte(payrollPayment.paymentDate, dateFrom.toISOString().split("T")[0]));
  if (dateTo) conditions.push(lte(payrollPayment.paymentDate, dateTo.toISOString().split("T")[0]));
  const whereClause = conditions.length > 0 ? and(...conditions) : sql`1=1`;

  const rows = await db
    .select({
      id: payrollPayment.id,
      employeeId: payrollPayment.employeeId,
      employeeName: payrollEmployee.name,
      paymentDate: payrollPayment.paymentDate,
      grossAmountCents: payrollPayment.grossAmountCents,
      note: payrollPayment.note,
      createdAt: payrollPayment.createdAt,
    })
    .from(payrollPayment)
    .innerJoin(payrollEmployee, eq(payrollPayment.employeeId, payrollEmployee.id))
    .where(whereClause)
    .orderBy(desc(payrollPayment.paymentDate), desc(payrollPayment.createdAt))
    .limit(100);

  const results = rows.map((r) => ({
    id: r.id,
    employee_id: r.employeeId,
    employee_name: r.employeeName ?? "",
    payment_date: r.paymentDate?.slice(0, 10) ?? "",
    gross_amount_cents: r.grossAmountCents ?? 0,
    note: r.note ?? "",
    created_at: r.createdAt?.toISOString() ?? "",
  }));

  return c.json({ results });
}

export async function postBoPayrollPaymentCreate(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_payroll");
  if (err) return err;

  let body: { employee_id?: number; payment_date?: string; gross_amount_cents?: number; note?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const employeeId = body.employee_id ?? parseInt(String((body as Record<string, unknown>).employee_id), 10);
  if (!employeeId) return c.json({ detail: "employee_id is required" }, 400);

  const paymentDateParsed = parseDate(body.payment_date as string);
  if (!paymentDateParsed) return c.json({ detail: "payment_date is required" }, 400);
  const paymentDate = paymentDateParsed.toISOString().split("T")[0];

  const gross = Math.max(0, parseInt(String(body.gross_amount_cents ?? 0), 10) || 0);

  const db = getDb(c.env.DATABASE_URL);
  const [emp] = await db.select().from(payrollEmployee).where(eq(payrollEmployee.id, employeeId)).limit(1);
  if (!emp) return c.json({ detail: "Employee not found" }, 404);

  const [inserted] = await db
    .insert(payrollPayment)
    .values({
      employeeId,
      paymentDate,
      grossAmountCents: gross,
      note: String(body.note ?? "").slice(0, 255),
      createdAt: new Date(),
    })
    .returning();

  if (!inserted) return c.json({ detail: "Failed to create" }, 500);

  return c.json(
    {
      id: inserted.id,
      employee_id: inserted.employeeId,
      employee_name: emp.name,
      payment_date: inserted.paymentDate?.slice(0, 10) ?? "",
      gross_amount_cents: inserted.grossAmountCents ?? 0,
      note: inserted.note ?? "",
      created_at: inserted.createdAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoPayrollPaymentDocuments(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_payroll");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const paymentId = parseInt(c.req.param("id"), 10);
  if (isNaN(paymentId)) return c.json({ detail: "not found" }, 404);

  const [pay] = await db.select().from(payrollPayment).where(eq(payrollPayment.id, paymentId)).limit(1);
  if (!pay) return c.json({ detail: "not found" }, 404);

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "payrollpayment")))
    .limit(1);

  if (!ct) return c.json({ results: [] });

  const docs = await db
    .select({ id: document.id, kind: document.kind, file: document.file, uploadedAt: document.uploadedAt })
    .from(document)
    .where(and(eq(document.contentTypeId, ct.id), eq(document.objectId, paymentId)))
    .orderBy(desc(document.uploadedAt));

  const results = docs.map((d) => {
    const f = d.file ?? "";
    return {
      id: d.id,
      kind: d.kind,
      file: f ? `/bo/api/payroll/payments/${paymentId}/documents/${d.id}/file` : null,
      file_name: f.split("/").pop() ?? null,
      uploaded_at: d.uploadedAt?.toISOString() ?? "",
    };
  });

  return c.json({ results });
}

export async function postBoPayrollPaymentDocumentUpload(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.manage_payroll");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const paymentId = parseInt(c.req.param("id"), 10);
  if (isNaN(paymentId)) return c.json({ detail: "not found" }, 404);

  const [pay] = await db.select().from(payrollPayment).where(eq(payrollPayment.id, paymentId)).limit(1);
  if (!pay) return c.json({ detail: "not found" }, 404);

  const formData = await c.req.formData();
  const file = formData.get("file") as unknown as File | string | null;
  if (!file || typeof file === "string") return c.json({ detail: "No file provided" }, 400);

  const env = c.env as Env;
  if (!env.R2_BUCKET) {
    return c.json({ detail: "Document upload requires R2. Configure R2_BUCKET in wrangler.toml." }, 501);
  }

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "payrollpayment")))
    .limit(1);

  if (!ct) return c.json({ detail: "Content type not found" }, 500);

  const kind = "payslip";
  const unique = crypto.randomUUID().slice(0, 8);
  const safeName = (file.name || "file").replace(/\s/g, "_").slice(0, 80);
  const key = `bo/documents/${kind}/${paymentId}_${unique}_${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  await env.R2_BUCKET.put(key, arrayBuffer, {
    httpMetadata: { contentType: file.type || "application/octet-stream" },
  });

  const [inserted] = await db
    .insert(document)
    .values({ contentTypeId: ct.id, objectId: paymentId, kind, file: key })
    .returning({ id: document.id, kind: document.kind, file: document.file, uploadedAt: document.uploadedAt });

  const f = inserted?.file ?? "";
  return c.json(
    {
      id: inserted?.id,
      kind: inserted?.kind,
      file: `/bo/api/payroll/payments/${paymentId}/documents/${inserted?.id}/file`,
      file_name: f.split("/").pop() ?? null,
      uploaded_at: inserted?.uploadedAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoPayrollPaymentDocumentFile(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const paymentId = parseInt(c.req.param("id"), 10);
  const docId = parseInt(c.req.param("docId"), 10);
  if (isNaN(paymentId) || isNaN(docId)) return c.json({ error: "Invalid ID" }, 400);

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "bo"), eq(contentType.model, "payrollpayment")))
    .limit(1);

  if (!ct) return c.json({ error: "Not found" }, 404);

  const [doc] = await db
    .select({ file: document.file })
    .from(document)
    .where(and(eq(document.id, docId), eq(document.contentTypeId, ct.id), eq(document.objectId, paymentId)))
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
