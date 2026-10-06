/**
 * Backoffice settings handlers: regions, company, storefront-copy.
 * Requires staff auth (manage_settings for company/storefront-copy).
 */
import type { Context } from "hono";
import { eq, like } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { companySettings, storefrontCopy } from "../schema/bo";
import { getAllDefaults } from "../data/storefront-copy-defaults";
import { applyNavCopyAliases } from "../lib/nav-copy-aliases";
import { applySupportCopyAliases } from "../lib/support-copy-aliases";
import type { Env } from "../env";

export async function getBoRegions(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  return c.json({
    results: [
      { id: "default", name: "Default", currency_code: "EUR", is_default: true },
    ],
  });
}

export async function getBoCompanySettings(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.id, 1))
    .limit(1);

  if (!row) {
    const [inserted] = await db
      .insert(companySettings)
      .values({ id: 1, nextInvoiceNumber: 1 })
      .returning();
    const r = inserted ?? { companyName: "", companyAddress: "", vatNumber: "", nextInvoiceNumber: 1 };
    return c.json({
      company_name: r.companyName ?? "",
      company_address: r.companyAddress ?? "",
      vat_number: r.vatNumber ?? "",
      next_invoice_number: r.nextInvoiceNumber ?? 1,
    });
  }

  return c.json({
    company_name: row.companyName ?? "",
    company_address: row.companyAddress ?? "",
    vat_number: row.vatNumber ?? "",
    next_invoice_number: row.nextInvoiceNumber ?? 1,
  });
}

export async function patchBoCompanySettings(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: { company_name?: string; company_address?: string; vat_number?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);
  const [existing] = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.id, 1))
    .limit(1);

  const set: Record<string, string | number> = {};
  if (body.company_name !== undefined) set.companyName = String(body.company_name).slice(0, 200);
  if (body.company_address !== undefined) set.companyAddress = String(body.company_address);
  if (body.vat_number !== undefined) set.vatNumber = String(body.vat_number).slice(0, 32);

  if (existing && Object.keys(set).length > 0) {
    await db
      .update(companySettings)
      .set(set)
      .where(eq(companySettings.id, 1));
  } else if (!existing) {
    await db.insert(companySettings).values({
      id: 1,
      companyName: (body.company_name ?? "").slice(0, 200),
      companyAddress: body.company_address ?? "",
      vatNumber: (body.vat_number ?? "").slice(0, 32),
      nextInvoiceNumber: 1,
    });
  }

  const [updated] = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.id, 1))
    .limit(1);

  return c.json({
    company_name: updated?.companyName ?? "",
    company_address: updated?.companyAddress ?? "",
    vat_number: updated?.vatNumber ?? "",
    next_invoice_number: updated?.nextInvoiceNumber ?? 1,
  });
}

export async function getBoStorefrontCopy(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const url = new URL(c.req.url);
  const area = url.searchParams.get("area")?.trim() || null;

  const merged = { ...getAllDefaults() };

  const db = getDb(c.env.DATABASE_URL);
  const overrides = area
    ? await db
        .select()
        .from(storefrontCopy)
        .where(like(storefrontCopy.key, `${area}.%`))
    : await db.select().from(storefrontCopy);

  for (const row of overrides) {
    merged[row.key] = row.value ?? "";
  }
  const overrideKeySet = new Set(overrides.map((row) => row.key));
  applyNavCopyAliases(merged, overrideKeySet);
  applySupportCopyAliases(merged, overrideKeySet);

  return c.json(merged);
}

export async function patchBoStorefrontCopy(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  let body: { key?: string; value?: string; updates?: Record<string, string> };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const updates: Record<string, string> = body.updates
    ? (typeof body.updates === "object" ? body.updates : {})
    : body.key != null
      ? { [body.key]: body.value ?? "" }
      : {};

  if (Object.keys(updates).length === 0) {
    return c.json({ detail: "Provide 'key' and 'value' or 'updates'" }, 400);
  }

  try {
    const db = getDb(c.env.DATABASE_URL);
    for (const [k, v] of Object.entries(updates)) {
      const key = String(k).trim().slice(0, 200);
      if (!key) continue;
      await db
        .insert(storefrontCopy)
        .values({ key, value: String(v ?? ""), updatedAt: new Date() })
        .onConflictDoUpdate({
          target: storefrontCopy.key,
          set: { value: String(v ?? ""), updatedAt: new Date() },
        });
    }

    const url = new URL(c.req.url);
    const area = url.searchParams.get("area")?.trim() || null;
    const merged = { ...getAllDefaults() };
    const overrides = area
      ? await db
          .select()
          .from(storefrontCopy)
          .where(like(storefrontCopy.key, `${area}.%`))
      : await db.select().from(storefrontCopy);
    for (const row of overrides) {
      merged[row.key] = row.value ?? "";
    }
    const patchOverrideKeys = new Set(overrides.map((row) => row.key));
    applyNavCopyAliases(merged, patchOverrideKeys);
    applySupportCopyAliases(merged, patchOverrideKeys);

    return c.json(merged);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    return c.json({ detail: message }, 500);
  }
}
