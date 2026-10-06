/**
 * Backoffice order handlers - list, detail, patch, summary, UBL, documents.
 * Requires staff auth.
 */
import type { Context } from "hono";
import { eq, and, sql, desc, asc, gte, lte, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { requireBoPermission } from "../middleware/bo-auth";
import { order, orderItem, product } from "../schema/store";
import { document, companySettings, contentType } from "../schema/bo";
import type { Env } from "../env";

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

function buildOrdersWhere(url: URL) {
  const conditions: ReturnType<typeof eq>[] = [];
  const status = url.searchParams.get("status");
  const dateFrom = url.searchParams.get("date_from");
  const dateTo = url.searchParams.get("date_to");
  const country = url.searchParams.get("country");
  const q = url.searchParams.get("q")?.trim();

  if (status) conditions.push(eq(order.status, status));
  if (dateFrom) {
    const d = new Date(dateFrom);
    if (!isNaN(d.getTime())) conditions.push(gte(order.createdAt, d));
  }
  if (dateTo) {
    const d = new Date(dateTo);
    d.setHours(23, 59, 59, 999);
    if (!isNaN(d.getTime())) conditions.push(lte(order.createdAt, d));
  }
  if (country) conditions.push(eq(order.shippingCountry, country.toUpperCase().slice(0, 2)));
  if (q) {
    const n = parseInt(q, 10);
    if (!isNaN(n)) {
      conditions.push(eq(order.id, n));
    } else {
      conditions.push(
        sql`(${order.email} ILIKE ${`%${q}%`} OR ${order.shippingName} ILIKE ${`%${q}%`})`
      );
    }
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function getBoOrdersList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_orders");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(url.searchParams.get("page_size") || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
  );
  const ordering = url.searchParams.get("ordering") || "-created_at";

  const whereClause = buildOrdersWhere(url);
  const orderBy = ordering === "created_at" ? asc(order.createdAt) : desc(order.createdAt);

  const offset = (page - 1) * pageSize;

  const orders = await db
    .select()
    .from(order)
    .where(whereClause)
    .orderBy(orderBy)
    .limit(pageSize + 1)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(order)
    .where(whereClause);
  const totalCount = countResult[0]?.count ?? 0;

  const results = await Promise.all(
    orders.slice(0, pageSize).map(async (o) => {
      const items = await db
        .select({ quantity: orderItem.quantity })
        .from(orderItem)
        .where(eq(orderItem.orderId, o.id));
      const itemsCount = items.reduce((sum, i) => sum + (i.quantity ?? 0), 0);

      return {
        id: o.id,
        created_at: o.createdAt?.toISOString() ?? "",
        status: o.status ?? "pending",
        invoice_number: o.invoiceNumber ?? null,
        invoice_date: o.invoiceDate?.slice(0, 10) ?? null,
        supply_date: o.supplyDate?.slice(0, 10) ?? null,
        total_vat_cents: o.totalVatCents ?? 0,
        email: o.email ?? "",
        shipping_name: o.shippingName ?? "",
        shipping_postcode: o.shippingPostcode ?? "",
        shipping_country: o.shippingCountry ?? "",
        items_count: itemsCount,
        subtotal_cents: o.subtotalCents ?? 0,
        discount_cents: o.discountCents ?? 0,
        shipping_cents: o.shippingCents ?? 0,
        total_cents: o.totalCents ?? 0,
        stripe_payment_intent_id: o.stripePaymentIntentId ?? "",
        user_id: o.userId,
      };
    })
  );

  const numPages = Math.ceil(totalCount / pageSize);

  return c.json({
    results,
    count: totalCount,
    page,
    page_size: pageSize,
    num_pages: numPages,
    has_next: page < numPages,
    has_previous: page > 1,
    next: page < numPages ? page + 1 : null,
    previous: page > 1 ? page - 1 : null,
  });
}

export async function getBoOrderDetail(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const orderId = parseInt(c.req.param("id"), 10);
  if (isNaN(orderId)) return c.json({ error: "Invalid order ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return c.json({ error: "Order not found" }, 404);

  const items = await db
    .select({
      id: orderItem.id,
      productId: orderItem.productId,
      productName: orderItem.productName,
      unitPriceCents: orderItem.unitPriceCents,
      quantity: orderItem.quantity,
      lineTotalCents: orderItem.lineTotalCents,
      weightGrams: orderItem.weightGrams,
      vatRatePercent: orderItem.vatRatePercent,
      vatCents: orderItem.vatCents,
    })
    .from(orderItem)
    .where(eq(orderItem.orderId, o.id));

  const productIds = [...new Set(items.map((i) => i.productId))];
  const products =
    productIds.length > 0
      ? await db.select({ id: product.id, slug: product.slug }).from(product).where(inArray(product.id, productIds))
      : [];
  const slugMap = new Map(products.map((p) => [p.id, p.slug]));

  return c.json({
    id: o.id,
    created_at: o.createdAt?.toISOString() ?? "",
    updated_at: o.updatedAt?.toISOString() ?? "",
    status: o.status ?? "pending",
    invoice_number: o.invoiceNumber ?? null,
    invoice_date: o.invoiceDate?.slice(0, 10) ?? null,
    supply_date: o.supplyDate?.slice(0, 10) ?? null,
    customer_vat_id: o.customerVatId ?? "",
    simplified_invoice: o.simplifiedInvoice ?? false,
    total_vat_cents: o.totalVatCents ?? 0,
    email: o.email ?? "",
    phone: o.phone ?? "",
    shipping_name: o.shippingName ?? "",
    shipping_street: o.shippingStreet ?? "",
    shipping_city: o.shippingCity ?? "",
    shipping_postcode: o.shippingPostcode ?? "",
    shipping_country: o.shippingCountry ?? "",
    subtotal_cents: o.subtotalCents ?? 0,
    discount_cents: o.discountCents ?? 0,
    shipping_cents: o.shippingCents ?? 0,
    total_cents: o.totalCents ?? 0,
    currency: o.currency ?? "EUR",
    stripe_payment_intent_id: o.stripePaymentIntentId ?? "",
    user_id: o.userId,
    items: items.map((i) => ({
      id: i.id,
      product_id: i.productId,
      product_name: i.productName,
      product_slug: slugMap.get(i.productId) ?? null,
      unit_price_cents: i.unitPriceCents,
      quantity: i.quantity,
      line_total_cents: i.lineTotalCents,
      weight_grams: i.weightGrams ?? 0,
      vat_rate_percent: i.vatRatePercent ?? 21,
      vat_cents: i.vatCents ?? 0,
    })),
  });
}

export async function patchBoOrder(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const orderId = parseInt(c.req.param("id"), 10);
  if (isNaN(orderId)) return c.json({ error: "Invalid order ID" }, 400);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  const status = body.status as string | undefined;
  if (!status || !["pending", "paid", "failed"].includes(status)) {
    return c.json({ error: "Invalid status" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return c.json({ error: "Order not found" }, 404);

  await db
    .update(order)
    .set({ status, updatedAt: new Date() })
    .where(eq(order.id, orderId));

  const [updated] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!updated) return c.json({ error: "Order not found" }, 404);

  return c.json({
    id: updated.id,
    status: updated.status,
    updated_at: updated.updatedAt?.toISOString() ?? "",
  });
}

export async function getBoOrdersSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const range = url.searchParams.get("range") || "7d";
  const status = url.searchParams.get("status");

  let days = 7;
  if (range === "30d") days = 30;
  else if (range === "90d") days = 90;

  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const whereClause = status ? and(gte(order.createdAt, from), eq(order.status, status)) : gte(order.createdAt, from);

  const paid = await db
    .select({ count: sql<number>`count(*)::int`, total: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`, discount: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`, shipping: sql<number>`COALESCE(SUM(${order.shippingCents}), 0)::int` })
    .from(order)
    .where(and(whereClause ?? sql`1=1`, eq(order.status, "paid")));

  const [pendingCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(order)
    .where(and(whereClause ?? sql`1=1`, eq(order.status, "pending")));

  const [failedCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(order)
    .where(and(whereClause ?? sql`1=1`, eq(order.status, "failed")));

  const ordersPaid = paid[0]?.count ?? 0;
  const netMerchSales = (paid[0]?.total ?? 0) - (paid[0]?.shipping ?? 0);
  const aovCents = ordersPaid > 0 ? Math.round((paid[0]?.total ?? 0) / ordersPaid) : 0;

  const seriesDaily = await db
    .select({
      date: sql<string>`DATE(${order.createdAt})::text`,
      net_merch_sales_cents: sql<number>`COALESCE(SUM(${order.totalCents} - ${order.shippingCents}), 0)::int`,
      orders_paid: sql<number>`count(*)::int`,
    })
    .from(order)
    .where(and(whereClause ?? sql`1=1`, eq(order.status, "paid")))
    .groupBy(sql`DATE(${order.createdAt})`)
    .orderBy(sql`DATE(${order.createdAt})`);

  const topCountries = await db
    .select({
      country: order.shippingCountry,
      orders: sql<number>`count(*)::int`,
    })
    .from(order)
    .where(and(whereClause ?? sql`1=1`, eq(order.status, "paid")))
    .groupBy(order.shippingCountry)
    .orderBy(sql`count(*) DESC`)
    .limit(10);

  const [statusBreakdown] = await db
    .select({
      paid: sql<number>`count(*) FILTER (WHERE ${order.status} = 'paid')::int`,
      pending: sql<number>`count(*) FILTER (WHERE ${order.status} = 'pending')::int`,
      failed: sql<number>`count(*) FILTER (WHERE ${order.status} = 'failed')::int`,
    })
    .from(order)
    .where(whereClause ?? sql`1=1`);

  return c.json({
    kpis: {
      net_merch_sales_cents: netMerchSales,
      orders_paid: ordersPaid,
      aov_cents: aovCents,
      discount_cents: paid[0]?.discount ?? 0,
      discount_rate_bps: netMerchSales > 0 ? Math.round(((paid[0]?.discount ?? 0) / netMerchSales) * 10000) : 0,
      shipping_cents: paid[0]?.shipping ?? 0,
      pending: pendingCount?.count ?? 0,
      failed: failedCount?.count ?? 0,
    },
    series_daily: seriesDaily.map((s) => ({
      date: s.date,
      net_merch_sales_cents: s.net_merch_sales_cents ?? 0,
      orders_paid: s.orders_paid ?? 0,
    })),
    status_breakdown: {
      paid: statusBreakdown?.paid ?? 0,
      pending: statusBreakdown?.pending ?? 0,
      failed: statusBreakdown?.failed ?? 0,
    },
    top_shipping_countries: topCountries.map((row) => ({
      country: row.country ?? "",
      orders: row.orders ?? 0,
    })),
  });
}

function escapeCsv(val: string | number | null | undefined): string {
  if (val == null) return "";
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function getBoOrdersExportCsv(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const ordering = url.searchParams.get("ordering") || "-created_at";
  const whereClause = buildOrdersWhere(url);
  const orderBy = ordering === "created_at" ? asc(order.createdAt) : desc(order.createdAt);

  const orders = await db
    .select()
    .from(order)
    .where(whereClause)
    .orderBy(orderBy)
    .limit(10000);

  const header =
    "id,created_at,status,email,shipping_name,shipping_postcode,shipping_country,subtotal_cents,discount_cents,shipping_cents,total_cents,total_vat_cents,invoice_number,invoice_date,supply_date,stripe_payment_intent_id";

  const rows = orders.map((o) =>
    [
      o.id,
      o.createdAt?.toISOString().slice(0, 19) ?? "",
      o.status ?? "pending",
      o.email ?? "",
      o.shippingName ?? "",
      o.shippingPostcode ?? "",
      o.shippingCountry ?? "",
      o.subtotalCents ?? 0,
      o.discountCents ?? 0,
      o.shippingCents ?? 0,
      o.totalCents ?? 0,
      o.totalVatCents ?? 0,
      o.invoiceNumber ?? "",
      o.invoiceDate?.slice(0, 10) ?? "",
      o.supplyDate?.slice(0, 10) ?? "",
      o.stripePaymentIntentId ?? "",
    ]
      .map(escapeCsv)
      .join(",")
  );

  const csv = [header, ...rows].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-export-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}

export async function postBoOrdersBulkStatus(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: { order_ids?: number[]; status?: string };
  try {
    body = (await c.req.json()) as { order_ids?: number[]; status?: string };
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  const orderIds = Array.isArray(body.order_ids) ? body.order_ids.filter((id) => typeof id === "number") : [];
  const status = body.status as string | undefined;

  if (orderIds.length === 0) {
    return c.json({ error: "order_ids must be a non-empty array" }, 400);
  }
  const allowedStatuses = ["pending", "paid", "failed", "fulfilled", "shipped", "delivered"];
  if (!status || !allowedStatuses.includes(status)) {
    return c.json({ error: "Invalid status" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const errors: { order_id: number; reason: string }[] = [];
  let updated = 0;

  for (const orderId of orderIds) {
    const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
    if (!o) {
      errors.push({ order_id: orderId, reason: "Order not found" });
      continue;
    }
    try {
      await db.update(order).set({ status, updatedAt: new Date() }).where(eq(order.id, orderId));
      updated++;
    } catch (e) {
      errors.push({ order_id: orderId, reason: String(e) });
    }
  }

  return c.json({ updated, failed: errors.length, errors });
}

export async function getBoOrdersReceivables(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);

  const pending = await db
    .select({
      id: order.id,
      createdAt: order.createdAt,
      email: order.email,
      shippingName: order.shippingName,
      totalCents: order.totalCents,
    })
    .from(order)
    .where(eq(order.status, "pending"))
    .orderBy(desc(order.createdAt));

  const totalDueCents = pending.reduce((sum, o) => sum + (o.totalCents ?? 0), 0);

  return c.json({
    results: pending.map((o) => ({
      id: o.id,
      created_at: o.createdAt?.toISOString() ?? "",
      email: o.email ?? "",
      shipping_name: o.shippingName ?? "",
      total_cents: o.totalCents ?? 0,
    })),
    total_due_cents: totalDueCents,
    count: pending.length,
  });
}

const NS = "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2";
const CAC = "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2";
const CBC = "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2";

function escapeXml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function getBoOrderUblExport(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const orderId = parseInt(c.req.param("id"), 10);
  if (isNaN(orderId)) return c.json({ error: "Invalid order ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return c.json({ error: "Order not found" }, 404);

  const items = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId));

  const [company] = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.id, 1))
    .limit(1);

  const cur = o.currency ?? "EUR";
  const invNum = o.invoiceNumber ?? String(o.id);
  const invDate = o.invoiceDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10);
  const totalVat = o.totalVatCents ?? 0;
  const subtotal = o.subtotalCents ?? 0;
  const total = o.totalCents ?? 0;

  const addrLines = (company?.companyAddress ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="${NS}" xmlns:cac="${CAC}" xmlns:cbc="${CBC}">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017</cbc:CustomizationID>
  <cbc:ID>${escapeXml(invNum)}</cbc:ID>
  <cbc:IssueDate>${invDate}</cbc:IssueDate>
  <cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml((company?.companyName ?? "Supplier").slice(0, 256))}</cbc:Name></cac:PartyName>
      <cac:PostalAddress>${addrLines[0] ? `<cbc:StreetName>${escapeXml(addrLines[0].slice(0, 256))}</cbc:StreetName>` : ""}</cac:PostalAddress>
      ${company?.vatNumber ? `<cac:PartyTaxScheme><cbc:CompanyID>${escapeXml((company.vatNumber ?? "").slice(0, 32))}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml((o.shippingName ?? "").slice(0, 256))}</cbc:Name></cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>${escapeXml((o.shippingStreet ?? "").slice(0, 256))}</cbc:StreetName>
        <cbc:CityName>${escapeXml((o.shippingCity ?? "").slice(0, 256))}</cbc:CityName>
        <cbc:PostalZone>${escapeXml((o.shippingPostcode ?? "").slice(0, 32))}</cbc:PostalZone>
        ${o.shippingState ? `<cbc:CountrySubentity>${escapeXml((o.shippingState ?? "").slice(0, 32))}</cbc:CountrySubentity>` : ""}
        <cac:Country><cbc:IdentificationCode>${(o.shippingCountry ?? "NL").slice(0, 2)}</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      ${o.customerVatId ? `<cac:PartyTaxScheme><cbc:CompanyID>${escapeXml((o.customerVatId ?? "").slice(0, 32))}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : ""}
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${cur}">${(totalVat / 100).toFixed(2)}</cbc:TaxAmount>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${cur}">${(subtotal / 100).toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${cur}">${((total - totalVat) / 100).toFixed(2)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${cur}">${(total / 100).toFixed(2)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${cur}">${(total / 100).toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
`;

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const name = (item.productName ?? "").slice(0, 256);
    const qty = item.quantity ?? 0;
    const lineTotal = item.lineTotalCents ?? 0;
    const unitPrice = item.unitPriceCents ?? 0;
    xml += `  <cac:InvoiceLine>
    <cbc:ID>${idx + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="C62">${qty}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${cur}">${(lineTotal / 100).toFixed(2)}</cbc:LineExtensionAmount>
    <cac:Item><cbc:Description>${escapeXml(name)}</cbc:Description></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${cur}">${(unitPrice / 100).toFixed(2)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
`;
  }

  xml += "</Invoice>";

  const filename = `invoice-${o.id}-${invNum}.xml`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function getBoOrderDocuments(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const orderId = parseInt(c.req.param("id"), 10);
  if (isNaN(orderId)) return c.json({ error: "Invalid order ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return c.json({ error: "Order not found" }, 404);

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "store"), eq(contentType.model, "order")))
    .limit(1);

  if (!ct) return c.json({ results: [] });

  const docs = await db
    .select({
      id: document.id,
      kind: document.kind,
      file: document.file,
      uploadedAt: document.uploadedAt,
    })
    .from(document)
    .where(and(eq(document.contentTypeId, ct.id), eq(document.objectId, orderId)))
    .orderBy(desc(document.uploadedAt));

  const results = docs.map((d) => {
    const f = d.file ?? "";
    const fileName = f.split("/").pop() ?? null;
    return {
      id: d.id,
      kind: d.kind,
      file: f ? `/bo/api/orders/${orderId}/documents/${d.id}/file` : null,
      file_name: fileName,
      uploaded_at: d.uploadedAt?.toISOString() ?? "",
    };
  });

  return c.json({ results });
}

export async function postBoOrderDocumentUpload(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const orderId = parseInt(c.req.param("id"), 10);
  if (isNaN(orderId)) return c.json({ error: "Invalid order ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [o] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!o) return c.json({ error: "Order not found" }, 404);

  const formData = await c.req.formData();
  const file = formData.get("file") as unknown as File | string | null;
  if (!file || typeof file === "string") {
    return c.json({ detail: "No file provided" }, 400);
  }

  const kind = (formData.get("kind") as string)?.trim() || "outgoing_invoice";
  if (kind !== "outgoing_invoice") {
    return c.json({ detail: "Invalid kind" }, 400);
  }

  const env = c.env as { DATABASE_URL: string; R2_BUCKET?: { put: (k: string, v: ArrayBuffer, o?: object) => Promise<void> } };
  if (!env.R2_BUCKET) {
    return c.json(
      { detail: "Document upload requires R2 bucket (Phase 3.11). Configure R2_BUCKET in wrangler.toml." },
      501
    );
  }

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "store"), eq(contentType.model, "order")))
    .limit(1);

  if (!ct) return c.json({ detail: "Content type not found" }, 500);

  const unique = crypto.randomUUID().slice(0, 8);
  const safeName = (file.name || "file").replace(/\s/g, "_").slice(0, 80);
  const key = `bo/documents/${kind}/${orderId}_${unique}_${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  await env.R2_BUCKET.put(key, arrayBuffer, {
    httpMetadata: { contentType: file.type || "application/octet-stream" },
  });

  const [inserted] = await db
    .insert(document)
    .values({
      contentTypeId: ct.id,
      objectId: orderId,
      kind,
      file: key,
    })
    .returning({ id: document.id, kind: document.kind, file: document.file, uploadedAt: document.uploadedAt });

  const f = inserted?.file ?? "";
  const fileName = f.split("/").pop() ?? null;

  return c.json(
    {
      id: inserted?.id,
      kind: inserted?.kind,
      file: `/bo/api/orders/${orderId}/documents/${inserted?.id}/file`,
      file_name: fileName,
      uploaded_at: inserted?.uploadedAt?.toISOString() ?? "",
    },
    201
  );
}

export async function getBoOrderDocumentFile(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const orderId = parseInt(c.req.param("id"), 10);
  const docId = parseInt(c.req.param("docId"), 10);
  if (isNaN(orderId) || isNaN(docId)) return c.json({ error: "Invalid ID" }, 400);

  const db = getDb(c.env.DATABASE_URL);

  const [ct] = await db
    .select({ id: contentType.id })
    .from(contentType)
    .where(and(eq(contentType.appLabel, "store"), eq(contentType.model, "order")))
    .limit(1);

  if (!ct) return c.json({ error: "Not found" }, 404);

  const [doc] = await db
    .select({ file: document.file })
    .from(document)
    .where(
      and(
        eq(document.id, docId),
        eq(document.contentTypeId, ct.id),
        eq(document.objectId, orderId)
      )
    )
    .limit(1);

  if (!doc?.file) return c.json({ error: "Not found" }, 404);

  const env = c.env as { R2_BUCKET?: { get: (k: string) => Promise<{ body: ReadableStream } | null> } };
  if (!env.R2_BUCKET) return c.json({ error: "File storage not configured" }, 501);

  const obj = await env.R2_BUCKET.get(doc.file);
  if (!obj) return c.json({ error: "File not found" }, 404);

  const fileName = doc.file.split("/").pop() ?? "document";
  return new Response(obj.body, {
    headers: {
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
