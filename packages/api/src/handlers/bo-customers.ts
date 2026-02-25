/**
 * Backoffice customer handlers.
 * Requires staff auth.
 */
import type { Context } from "hono";
import { eq, and, sql, desc, gte, lte } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { requireBoPermission } from "../middleware/bo-auth";
import { order } from "../schema/store";
import type { Env } from "../env";

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

function emailToKey(email: string): string {
  return encodeURIComponent(email.toLowerCase().trim());
}

export async function getBoCustomersList(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_customers");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(url.searchParams.get("page_size") || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
  );
  const q = url.searchParams.get("q")?.trim();
  const dateFrom = url.searchParams.get("date_from");
  const dateTo = url.searchParams.get("date_to");
  const isMember = url.searchParams.get("is_member");

  const fromDate = dateFrom ? new Date(dateFrom) : null;
  const toDate = dateTo ? new Date(dateTo) : null;
  if (toDate) toDate.setHours(23, 59, 59, 999);

  const rangeCondition =
    fromDate && toDate && !isNaN(fromDate.getTime()) && !isNaN(toDate.getTime())
      ? and(gte(order.createdAt, fromDate), lte(order.createdAt, toDate))
      : fromDate && !isNaN(fromDate.getTime())
        ? gte(order.createdAt, fromDate)
        : toDate && !isNaN(toDate.getTime())
          ? lte(order.createdAt, toDate)
          : undefined;

  const memberCondition =
    isMember === "true"
      ? sql`${order.userId} IS NOT NULL`
      : isMember === "false"
        ? sql`${order.userId} IS NULL`
        : undefined;

  const whereClause = and(
    rangeCondition ?? sql`1=1`,
    eq(order.status, "paid"),
    memberCondition ?? sql`1=1`
  );

  const emailsInRange = await db
    .selectDistinct({ email: order.email })
    .from(order)
    .where(whereClause);

  let emails = emailsInRange.map((r) => r.email ?? "").filter(Boolean);
  if (q) {
    const qLower = q.toLowerCase();
    emails = emails.filter((e) => e.toLowerCase().includes(qLower));
  }

  const totalCount = emails.length;
  const numPages = Math.ceil(totalCount / pageSize);
  const offset = (page - 1) * pageSize;
  const pageEmails = emails.slice(offset, offset + pageSize);

  const results = await Promise.all(
    pageEmails.map(async (email) => {
      const paidOrders = await db
        .select()
        .from(order)
        .where(and(eq(order.email, email), eq(order.status, "paid")));

      const lifetimeOrdersCount = paidOrders.length;
      const lifetimeSpendCents = paidOrders.reduce((sum, o) => sum + (o.totalCents ?? 0), 0);
      const sorted = [...paidOrders].sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      const lastOrder = sorted[0];
      const userId = paidOrders.find((o) => o.userId != null)?.userId ?? null;

      return {
        email,
        email_key: emailToKey(email),
        lifetime_orders_count: lifetimeOrdersCount,
        lifetime_spend_cents: lifetimeSpendCents,
        last_order_date: lastOrder?.createdAt?.toISOString().slice(0, 10) ?? null,
        user_id: userId,
        is_member: userId != null,
        aov_cents: lifetimeOrdersCount > 0 ? Math.round(lifetimeSpendCents / lifetimeOrdersCount) : 0,
      };
    })
  );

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

export async function getBoCustomerDetail(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const emailKey = c.req.param("email_key");
  const email = decodeURIComponent(emailKey);

  const db = getDb(c.env.DATABASE_URL);

  const orders = await db
    .select()
    .from(order)
    .where(eq(order.email, email))
    .orderBy(desc(order.createdAt));

  if (orders.length === 0) return c.json({ error: "Customer not found" }, 404);

  const paidOrders = orders.filter((o) => o.status === "paid");
  const lifetimeOrdersCount = paidOrders.length;
  const lifetimeSpendCents = paidOrders.reduce((sum, o) => sum + (o.totalCents ?? 0), 0);
  const aovCents = lifetimeOrdersCount > 0 ? Math.round(lifetimeSpendCents / lifetimeOrdersCount) : 0;
  const firstOrder = orders[orders.length - 1];
  const lastOrder = orders[0];
  const userId = orders.find((o) => o.userId != null)?.userId ?? null;

  const shippingAddresses = [...new Map(orders.map((o) => [`${o.shippingStreet}|${o.shippingCity}|${o.shippingPostcode}|${o.shippingCountry}`, { name: o.shippingName ?? "", street: o.shippingStreet ?? "", city: o.shippingCity ?? "", postcode: o.shippingPostcode ?? "", country: o.shippingCountry ?? "" }])).values()];

  return c.json({
    email,
    phone: orders[0]?.phone ?? "",
    user_id: userId,
    is_member: userId != null,
    lifetime_orders_count: lifetimeOrdersCount,
    lifetime_spend_cents: lifetimeSpendCents,
    aov_cents: aovCents,
    first_order_date: firstOrder?.createdAt?.toISOString().slice(0, 10) ?? null,
    last_order_date: lastOrder?.createdAt?.toISOString().slice(0, 10) ?? null,
    order_history: paidOrders.slice(0, 50).map((o) => ({
      id: o.id,
      created_at: o.createdAt?.toISOString() ?? "",
      status: o.status ?? "pending",
      total_cents: o.totalCents ?? 0,
      shipping_name: o.shippingName ?? "",
      shipping_postcode: o.shippingPostcode ?? "",
      shipping_country: o.shippingCountry ?? "",
    })),
    shipping_addresses: shippingAddresses,
  });
}

export async function getBoCustomersSummary(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  const dateFrom = url.searchParams.get("date_from");
  const dateTo = url.searchParams.get("date_to");

  let from = new Date();
  from.setDate(from.getDate() - 30);
  from.setHours(0, 0, 0, 0);
  let to = new Date();

  if (dateFrom) {
    const d = new Date(dateFrom);
    if (!isNaN(d.getTime())) from = d;
  }
  if (dateTo) {
    const d = new Date(dateTo);
    d.setHours(23, 59, 59, 999);
    if (!isNaN(d.getTime())) to = d;
  }

  const wherePaid = and(gte(order.createdAt, from), lte(order.createdAt, to), eq(order.status, "paid"));

  const customersByEmail = await db
    .select({
      email: order.email,
      orderCount: sql<number>`count(*)::int`,
      spendCents: sql<number>`COALESCE(SUM(${order.totalCents}), 0)::int`,
    })
    .from(order)
    .where(wherePaid ?? sql`1=1`)
    .groupBy(order.email);

  const uniqueCustomers = customersByEmail.length;
  const newCustomers = customersByEmail.filter((row) => (row.orderCount ?? 0) === 1).length;
  const returningCustomers = uniqueCustomers - newCustomers;
  const repeatPurchaseRate = uniqueCustomers > 0 ? (returningCustomers / uniqueCustomers) * 100 : 0;
  const totalOrders = customersByEmail.reduce((sum, row) => sum + (row.orderCount ?? 0), 0);
  const avgOrdersPerCustomer = uniqueCustomers > 0 ? totalOrders / uniqueCustomers : 0;
  const totalSpend = customersByEmail.reduce((sum, row) => sum + (row.spendCents ?? 0), 0);
  const avgLifetimeSpendCents = uniqueCustomers > 0 ? Math.round(totalSpend / uniqueCustomers) : 0;

  return c.json({
    kpis: {
      unique_customers: uniqueCustomers,
      new_customers: newCustomers,
      returning_customers: returningCustomers,
      repeat_purchase_rate: Math.round(repeatPurchaseRate * 100) / 100,
      avg_orders_per_customer: Math.round(avgOrdersPerCustomer * 100) / 100,
      avg_lifetime_spend_cents: avgLifetimeSpendCents,
    },
  });
}
