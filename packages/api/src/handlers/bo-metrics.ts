/**
 * Backoffice metrics handlers (dashboard KPIs).
 * Requires staff auth.
 */
import type { Context } from "hono";
import { eq, and, sql, gte, lte, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { order, visitorDay } from "../schema/store";
import type { Env } from "../env";

function startOfWeekSunday(d: Date): Date {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = day === 0 ? 0 : day;
  copy.setDate(copy.getDate() - diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function parseVisitorsRange(today: Date, rangeKey: string): { start: Date; end: Date } {
  const end = new Date(today);
  end.setHours(23, 59, 59, 999);
  const start = new Date(today);
  if (rangeKey === "7d") start.setDate(start.getDate() - 6);
  else if (rangeKey === "14d") start.setDate(start.getDate() - 13);
  else if (rangeKey === "30d") start.setDate(start.getDate() - 29);
  else if (rangeKey === "90d") start.setDate(start.getDate() - 89);
  else start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  return { start, end };
}

const VALID_REVENUE_RANGES = ["7d", "14d", "this_month", "3m", "6m", "12m"];

function parseRevenueRange(today: Date, rangeKey: string): { start: Date; end: Date } {
  if (!VALID_REVENUE_RANGES.includes(rangeKey)) {
    throw new Error("invalid range");
  }
  const end = new Date(today);
  end.setHours(23, 59, 59, 999);
  const start = new Date(today);
  if (rangeKey === "7d") start.setDate(start.getDate() - 6);
  else if (rangeKey === "14d") start.setDate(start.getDate() - 13);
  else if (rangeKey === "this_month") start.setDate(1);
  else if (rangeKey === "3m") {
    start.setMonth(start.getMonth() - 2);
    start.setDate(1);
  } else if (rangeKey === "6m") {
    start.setMonth(start.getMonth() - 5);
    start.setDate(1);
  } else if (rangeKey === "12m") {
    start.setMonth(start.getMonth() - 11);
    start.setDate(1);
  } else start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  return { start, end };
}

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getBoMetricsNetSales(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const wherePaid = eq(order.status, "paid");

  const [agg] = await db
    .select({
      grossCents: sql<number>`COALESCE(SUM(${order.subtotalCents}), 0)::int`,
      discountCents: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`,
      shippingCents: sql<number>`COALESCE(SUM(${order.shippingCents}), 0)::int`,
    })
    .from(order)
    .where(wherePaid);

  const gross = agg?.grossCents ?? 0;
  const discounts = agg?.discountCents ?? 0;
  const shipping = agg?.shippingCents ?? 0;
  const netCents = gross - discounts - shipping;

  const url = new URL(c.req.url);
  const includeBreakdown = url.searchParams.get("breakdown")?.toLowerCase() === "true";

  const payload: Record<string, unknown> = {
    net_sales_cents: netCents,
    currency: "EUR",
  };
  if (includeBreakdown) {
    payload.breakdown = {
      gross_cents: gross,
      returns_cents: 0,
      discounts_cents: discounts,
      allowances_cents: 0,
      shipping_costs_cents: shipping,
    };
  }
  return c.json(payload);
}

export async function getBoMetricsNetSalesWeekCompare(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const now = new Date();
  const currentStart = startOfWeekSunday(now);
  const prevStart = new Date(currentStart);
  prevStart.setDate(prevStart.getDate() - 7);
  const prevEnd = new Date(currentStart);

  const wherePaid = eq(order.status, "paid");

  const [currentAgg] = await db
    .select({
      grossCents: sql<number>`COALESCE(SUM(${order.subtotalCents}), 0)::int`,
      discountCents: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`,
      shippingCents: sql<number>`COALESCE(SUM(${order.shippingCents}), 0)::int`,
    })
    .from(order)
    .where(
      and(
        wherePaid,
        gte(order.createdAt, currentStart),
        sql`${order.createdAt} < ${now}`,
      )
    );

  const [prevAgg] = await db
    .select({
      grossCents: sql<number>`COALESCE(SUM(${order.subtotalCents}), 0)::int`,
      discountCents: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`,
      shippingCents: sql<number>`COALESCE(SUM(${order.shippingCents}), 0)::int`,
    })
    .from(order)
    .where(
      and(
        wherePaid,
        gte(order.createdAt, prevStart),
        sql`${order.createdAt} < ${prevEnd}`,
      )
    );

  const currentNet =
    (currentAgg?.grossCents ?? 0) - (currentAgg?.discountCents ?? 0) - (currentAgg?.shippingCents ?? 0);
  const prevNet =
    (prevAgg?.grossCents ?? 0) - (prevAgg?.discountCents ?? 0) - (prevAgg?.shippingCents ?? 0);

  return c.json({
    currency: "EUR",
    net_sales_cents: currentNet,
    previous_week_net_sales_cents: prevNet,
    breakdown: {
      current: {
        gross_cents: currentAgg?.grossCents ?? 0,
        discount_cents: currentAgg?.discountCents ?? 0,
        shipping_cents: currentAgg?.shippingCents ?? 0,
      },
      previous: {
        gross_cents: prevAgg?.grossCents ?? 0,
        discount_cents: prevAgg?.discountCents ?? 0,
        shipping_cents: prevAgg?.shippingCents ?? 0,
      },
    },
  });
}

export async function getBoMetricsOrdersFulfilledWeekCompare(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const now = new Date();
  const currentStart = startOfWeekSunday(now);
  const prevStart = new Date(currentStart);
  prevStart.setDate(prevStart.getDate() - 7);
  const prevEnd = new Date(currentStart);

  // Schema has no fulfilled_at; treat paid as fulfilled
  const fulfilledStatuses = ["paid", "shipped", "delivered", "fulfilled"];
  const whereFulfilled = inArray(order.status, fulfilledStatuses);

  const [currentCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(order)
    .where(
      and(
        whereFulfilled,
        gte(order.createdAt, currentStart),
        sql`${order.createdAt} < ${now}`,
      )
    );

  const [prevCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(order)
    .where(
      and(
        whereFulfilled,
        gte(order.createdAt, prevStart),
        sql`${order.createdAt} < ${prevEnd}`,
      )
    );

  const payload: Record<string, unknown> = {
    current_week_fulfilled_orders: currentCount?.count ?? 0,
    previous_week_fulfilled_orders: prevCount?.count ?? 0,
  };
  return c.json(payload);
}

export async function getBoMetricsVisitorsWeekCompare(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const now = new Date();
  const today = toDateString(now);
  const currentStart = startOfWeekSunday(now);
  const currentStartDay = toDateString(currentStart);
  const prevStart = new Date(currentStart);
  prevStart.setDate(prevStart.getDate() - 7);
  const prevEnd = new Date(currentStart);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStartDay = toDateString(prevStart);
  const prevEndDay = toDateString(prevEnd);

  const [currentCount] = await db
    .select({ count: sql<number>`count(DISTINCT visitor_id)::int` })
    .from(visitorDay)
    .where(and(gte(visitorDay.day, currentStartDay), lte(visitorDay.day, today)));

  const [prevCount] = await db
    .select({ count: sql<number>`count(DISTINCT visitor_id)::int` })
    .from(visitorDay)
    .where(and(gte(visitorDay.day, prevStartDay), lte(visitorDay.day, prevEndDay)));

  return c.json({
    current_week_visitors: currentCount?.count ?? 0,
    previous_week_visitors: prevCount?.count ?? 0,
  });
}

export async function getBoMetricsVisitorsRangeCompare(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const rangeKey = url.searchParams.get("range") || "7d";
  const compare = url.searchParams.get("compare") === "1";

  const today = new Date();
  const { start, end } = parseVisitorsRange(today, rangeKey);
  const startDate = toDateString(start);
  const endDate = toDateString(end);
  const daysCount = Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;

  const [currentCount] = await db
    .select({ count: sql<number>`count(DISTINCT visitor_id)::int` })
    .from(visitorDay)
    .where(and(gte(visitorDay.day, startDate), lte(visitorDay.day, endDate)));

  const payload: Record<string, unknown> = {
    visitors: currentCount?.count ?? 0,
  };

  if (compare) {
    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - daysCount + 1);
    const prevStartDate = toDateString(prevStart);
    const prevEndDate = toDateString(prevEnd);

    const [prevCount] = await db
      .select({ count: sql<number>`count(DISTINCT visitor_id)::int` })
      .from(visitorDay)
      .where(and(gte(visitorDay.day, prevStartDate), lte(visitorDay.day, prevEndDate)));

    payload.compare = { visitors: prevCount?.count ?? 0 };
  }

  return c.json(payload);
}

export async function getBoMetricsRevenueAnalytics(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const rangeKey = url.searchParams.get("range") || "7d";

  const today = new Date();
  let start: Date;
  let end: Date;
  try {
    const parsed = parseRevenueRange(today, rangeKey);
    start = parsed.start;
    end = parsed.end;
  } catch {
    return c.json({ detail: "invalid range" }, 400);
  }

  const wherePaid = and(
    eq(order.status, "paid"),
    gte(order.createdAt, start),
    lte(order.createdAt, end),
  );

  const rows = await db
    .select({
      day: sql<string>`DATE(${order.createdAt})::text`,
      revenueCents: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
      orders: sql<number>`count(*)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`)
    .groupBy(sql`DATE(${order.createdAt})`)
    .orderBy(sql`DATE(${order.createdAt})`);

  const byDay: Record<string, { revenue_cents: number; orders: number }> = {};
  for (const r of rows) {
    if (r.day) byDay[r.day] = { revenue_cents: r.revenueCents ?? 0, orders: r.orders ?? 0 };
  }

  const points: { day: string; revenue_cents: number; orders: number }[] = [];
  const d = new Date(start);
  const endDate = new Date(end);
  while (d <= endDate) {
    const dayStr = toDateString(d);
    const v = byDay[dayStr] ?? { revenue_cents: 0, orders: 0 };
    points.push({ day: dayStr, revenue_cents: v.revenue_cents, orders: v.orders });
    d.setDate(d.getDate() + 1);
  }

  return c.json({ range: rangeKey, points });
}

export async function getBoAnalyticsFeed(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = url.searchParams.get("date_from");
  const dateTo = url.searchParams.get("date_to");

  if (!dateFrom || !dateTo) {
    return c.json({ error: "date_from and date_to required (YYYY-MM-DD)" }, 400);
  }

  const startDt = new Date(dateFrom);
  startDt.setHours(0, 0, 0, 0);
  const endDt = new Date(dateTo);
  endDt.setHours(23, 59, 59, 999);

  if (isNaN(startDt.getTime()) || isNaN(endDt.getTime())) {
    return c.json({ error: "date_from and date_to required (YYYY-MM-DD)" }, 400);
  }

  const wherePaid = and(
    eq(order.status, "paid"),
    gte(order.createdAt, startDt),
    lte(order.createdAt, endDt),
  );

  const [revAgg] = await db
    .select({
      subtotal: sql<number>`COALESCE(SUM(${order.subtotalCents}), 0)::int`,
      discount: sql<number>`COALESCE(SUM(${order.discountCents}), 0)::int`,
      ordersCount: sql<number>`count(*)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`);

  const subtotal = revAgg?.subtotal ?? 0;
  const discount = revAgg?.discount ?? 0;
  const ordersCount = revAgg?.ordersCount ?? 0;
  const revenueCents = subtotal - discount;
  const aovCents = ordersCount > 0 ? Math.round(revenueCents / ordersCount) : 0;

  const [uniqueCount] = await db
    .select({ count: sql<number>`count(DISTINCT LOWER(${order.email}))::int` })
    .from(order)
    .where(wherePaid ?? sql`1=1`);

  return c.json({
    date_from: dateFrom,
    date_to: dateTo,
    orders: {
      orders_paid: ordersCount,
      net_merch_sales_cents: revenueCents,
      aov_cents: aovCents,
    },
    customers: { unique_customers: uniqueCount?.count ?? 0 },
    finance: { revenue_cents: revenueCents, orders_count: ordersCount },
  });
}
