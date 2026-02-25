/**
 * Backoffice tax calendar handler.
 * GET /bo/api/pages/tax/calendar
 */
import type { Context } from "hono";
import { gte, lte, asc, and } from "drizzle-orm";
import { getDb } from "../db";
import { requireBoPermission } from "../middleware/bo-auth";
import { taxDeadline } from "../schema/bo";
import type { Env } from "../env";

const DEADLINE_TYPE_LABELS: Record<string, string> = {
  vat_quarterly: "VAT return (quarterly)",
  vat_monthly: "VAT return (monthly)",
  income_tax_annual: "Income tax (annual)",
  payroll_monthly: "Payroll (monthly)",
};

export async function getBoTaxCalendar(c: Context<{ Bindings: Env }>) {
  const err = requireBoPermission(c, "bo.view_orders");
  if (err) return err;

  const db = getDb(c.env.DATABASE_URL);
  const url = new URL(c.req.url);
  let daysAhead = 90;
  try {
    const v = parseInt(url.searchParams.get("days_ahead") ?? "90", 10);
    if (!isNaN(v) && v > 0) daysAhead = Math.min(365, v);
  } catch {
    /* use default */
  }

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + daysAhead);
  const endDateStr = endDate.toISOString().split("T")[0];

  const rows = await db
    .select()
    .from(taxDeadline)
    .where(and(gte(taxDeadline.dueDate, todayStr), lte(taxDeadline.dueDate, endDateStr)))
    .orderBy(asc(taxDeadline.dueDate))
    .limit(50);

  const results = rows.map((d) => ({
    id: d.id,
    deadline_type: d.deadlineType,
    due_date: d.dueDate ?? "",
    reminder_days: d.reminderDays ?? 7,
    label: d.label || DEADLINE_TYPE_LABELS[d.deadlineType] || d.deadlineType,
  }));

  return c.json({ results });
}
