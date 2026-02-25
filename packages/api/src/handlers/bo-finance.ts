/**
 * Backoffice finance & discounts handlers.
 * Requires staff auth.
 */
import type { Context } from "hono";
import { eq, and, sql, gte, lte } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { order, orderItem } from "../schema/store";
import type { Env } from "../env";

function parseRange(range: string): number {
  if (range === "30d") return 30;
  if (range === "90d") return 90;
  return 7;
}

function getDateRange(url: URL): { from: Date; to: Date } {
  const range = url.searchParams.get("range") || "7d";
  const startDate = url.searchParams.get("start_date");
  const endDate = url.searchParams.get("end_date");

  let to = endDate ? new Date(endDate) : new Date();
  if (isNaN(to.getTime())) to = new Date();
  to.setHours(23, 59, 59, 999);

  let from: Date;
  if (startDate) {
    from = new Date(startDate);
    if (isNaN(from.getTime())) {
      from = new Date();
      from.setDate(from.getDate() - parseRange(range));
    }
  } else {
    from = new Date();
    from.setDate(from.getDate() - parseRange(range));
  }
  from.setHours(0, 0, 0, 0);

  return { from, to };
}

export async function getBoDiscountsSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const range = url.searchParams.get("range") || "7d";
  const days = parseRange(range);

  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const wherePaid = and(gte(order.createdAt, from), eq(order.status, "paid"));

  const [discountedAgg] = await db
    .select({
      count: sql<number>`count(*)::int`,
      totalRevenue: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
      totalDiscount: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`,
    })
    .from(order)
    .where(and(wherePaid ?? sql`1=1`, sql`${order.discountCents} > 0`));

  const [nonDiscountedAgg] = await db
    .select({
      count: sql<number>`count(*)::int`,
      totalRevenue: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
    })
    .from(order)
    .where(and(wherePaid ?? sql`1=1`, sql`COALESCE(${order.discountCents}, 0) = 0`));

  const discountedCount = discountedAgg?.count ?? 0;
  const discountedRevenue = discountedAgg?.totalRevenue ?? 0;
  const totalDiscountCents = discountedAgg?.totalDiscount ?? 0;
  const nonDiscountedCount = nonDiscountedAgg?.count ?? 0;
  const nonDiscountedRevenue = nonDiscountedAgg?.totalRevenue ?? 0;

  const seriesDaily = await db
    .select({
      date: sql<string>`DATE(${order.createdAt})::text`,
      discountCents: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`,
      discountedOrders: sql<number>`count(*) FILTER (WHERE ${order.discountCents} > 0)::int`,
      totalOrders: sql<number>`count(*)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`)
    .groupBy(sql`DATE(${order.createdAt})`)
    .orderBy(sql`DATE(${order.createdAt})`);

  return c.json({
    kpis: {
      discounted_orders_count: discountedCount,
      discounted_revenue_cents: discountedRevenue,
      total_discount_cents: totalDiscountCents,
      avg_discount_per_discounted_cents: discountedCount > 0 ? Math.round(totalDiscountCents / discountedCount) : 0,
      aov_discounted_cents: discountedCount > 0 ? Math.round(discountedRevenue / discountedCount) : 0,
      aov_non_discounted_cents: nonDiscountedCount > 0 ? Math.round(nonDiscountedRevenue / nonDiscountedCount) : 0,
    },
    series_daily: seriesDaily.map((s) => ({
      date: s.date,
      discount_cents: s.discountCents ?? 0,
      discounted_orders: s.discountedOrders ?? 0,
      total_orders: s.totalOrders ?? 0,
      discounted_share: (s.totalOrders ?? 0) > 0 ? (s.discountedOrders ?? 0) / (s.totalOrders ?? 1) : 0,
    })),
  });
}

export async function getBoFinanceSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const range = url.searchParams.get("range") || "7d";
  const days = parseRange(range);

  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const wherePaid = and(gte(order.createdAt, from), eq(order.status, "paid"));

  const [agg] = await db
    .select({
      revenueCents: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
      taxCents: sql<number>`COALESCE(SUM(${order.totalVatCents}), 0)::int`,
      ordersCount: sql<number>`count(*)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`);

  const seriesDaily = await db
    .select({
      date: sql<string>`DATE(${order.createdAt})::text`,
      revenueCents: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`)
    .groupBy(sql`DATE(${order.createdAt})`)
    .orderBy(sql`DATE(${order.createdAt})`);

  const revenueCents = agg?.revenueCents ?? 0;
  const taxCents = agg?.taxCents ?? 0;

  return c.json({
    kpis: {
      revenue_cents: revenueCents,
      cogs_cents: 0,
      gross_profit_cents: revenueCents,
      tax_cents: taxCents,
      orders_count: agg?.ordersCount ?? 0,
    },
    series_daily: seriesDaily.map((s) => ({
      date: s.date,
      revenue_cents: s.revenueCents ?? 0,
    })),
  });
}

export async function getBoFinanceVatSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const { from, to } = getDateRange(url);

  const wherePaid = and(
    gte(order.createdAt, from),
    lte(order.createdAt, to),
    eq(order.status, "paid")
  );

  const byRate = await db
    .select({
      rate: orderItem.vatRatePercent,
      turnoverCents: sql<number>`COALESCE(SUM(${orderItem.lineTotalCents} - ${orderItem.vatCents}), 0)::int`,
      vatCents: sql<number>`COALESCE(SUM(${orderItem.vatCents}), 0)::int`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(wherePaid ?? sql`1=1`)
    .groupBy(orderItem.vatRatePercent);

  const [totals] = await db
    .select({
      totalTurnover: sql<number>`COALESCE(SUM(${order.totalCents} - ${order.totalVatCents}), 0)::int`,
      totalVat: sql<number>`COALESCE(SUM(${order.totalVatCents}), 0)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`);

  const totalTurnoverCents = totals?.totalTurnover ?? 0;
  const totalVatCents = totals?.totalVat ?? 0;

  return c.json({
    period: {
      start: from.toISOString().slice(0, 10),
      end: to.toISOString().slice(0, 10),
    },
    by_rate: byRate.map((r) => ({
      rate: r.rate ?? 21,
      turnover_cents: r.turnoverCents ?? 0,
      vat_cents: r.vatCents ?? 0,
    })),
    total_turnover_cents: totalTurnoverCents,
    total_vat_cents: totalVatCents,
    deductible_vat_cents: 0,
    net_vat_cents: totalVatCents,
  });
}

export async function getBoFinanceLedgerSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const range = url.searchParams.get("range") || "7d";
  const days = parseRange(range);

  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const wherePaid = and(gte(order.createdAt, from), eq(order.status, "paid"));

  const [agg] = await db
    .select({
      incomeCents: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
      vatCollected: sql<number>`COALESCE(SUM(${order.totalVatCents}), 0)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`);

  const incomeCents = agg?.incomeCents ?? 0;
  const vatCollectedCents = agg?.vatCollected ?? 0;

  return c.json({
    period: {
      start: from.toISOString().slice(0, 10),
      end: new Date().toISOString().slice(0, 10),
    },
    income_cents: incomeCents,
    expenses_cents: 0,
    vat_collected_cents: vatCollectedCents,
    vat_deductible_cents: 0,
    net_vat_cents: vatCollectedCents,
    profit_relevant_cents: incomeCents,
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

export async function getBoFinanceVatExportCsv(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const { from, to } = getDateRange(url);

  const wherePaid = and(
    gte(order.createdAt, from),
    lte(order.createdAt, to),
    eq(order.status, "paid")
  );

  const byRate = await db
    .select({
      rate: orderItem.vatRatePercent,
      turnoverCents: sql<number>`COALESCE(SUM(${orderItem.lineTotalCents} - ${orderItem.vatCents}), 0)::int`,
      vatCents: sql<number>`COALESCE(SUM(${orderItem.vatCents}), 0)::int`,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .where(wherePaid ?? sql`1=1`)
    .groupBy(orderItem.vatRatePercent);

  const header = "vat_rate_percent,turnover_cents,vat_cents";
  const rows = byRate.map((r) =>
    [r.rate ?? 21, r.turnoverCents ?? 0, r.vatCents ?? 0].map(escapeCsv).join(",")
  );
  const csv = [header, ...rows].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vat-report-${from.toISOString().slice(0, 10)}-${to.toISOString().slice(0, 10)}.csv"`,
    },
  });
}
