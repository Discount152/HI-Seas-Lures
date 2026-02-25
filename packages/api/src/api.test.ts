/**
 * Phase 1.6 & 2.7 API contract and auth tests.
 * Run with: pnpm test (from packages/api)
 * For DB-dependent tests, use: env-cmd -f .dev.vars pnpm test
 */
import { describe, it, expect } from "vitest";
import { app } from "./index";

const base = "http://localhost";

/** Valid Neon URL has user:password@host (e.g. postgresql://user:pass@ep-xxx.neon.tech/db) */
const hasValidDbUrl = () => {
  const url = process.env.DATABASE_URL ?? "";
  return url.startsWith("postgresql://") && url.includes("@");
};

function mockEnv(overrides: Record<string, string> = {}) {
  return {
    DATABASE_URL: process.env.DATABASE_URL || "postgresql://u:p@localhost/db",
    AUTH_SECRET: process.env.AUTH_SECRET || "test-secret-at-least-32-characters-long",
    ...overrides,
  };
}

describe("Phase 1.6 - Auth", () => {
  it("GET /api/profile without Authorization returns 401", async () => {
    const res = await app.fetch(new Request(`${base}/api/profile`), mockEnv());
    expect(res.status).toBe(401);
    const json = (await res.json()) as { error: string };
    expect(json).toHaveProperty("error", "Authentication required");
  });
});

describe("Phase 1.6 - Contract: /api/auth/me", () => {
  it("GET /api/auth/me without token returns is_authenticated: false", async () => {
    const res = await app.fetch(new Request(`${base}/api/auth/me`), mockEnv());
    expect(res.status).toBe(200);
    const json = (await res.json()) as { is_authenticated: boolean; user: unknown };
    expect(json).toHaveProperty("is_authenticated", false);
    expect(json).toHaveProperty("user", null);
  });
});

describe("Phase 1.6 - Contract: /api/products", () => {
  it.skipIf(!hasValidDbUrl())("GET /api/products returns expected shape", async () => {
    const res = await app.fetch(new Request(`${base}/api/products`), mockEnv());
    expect(res.status).toBe(200);
    const json = (await res.json()) as { results: Record<string, unknown>[]; page: number; num_pages: number; count: number; has_next: boolean; has_previous: boolean };
    expect(json).toHaveProperty("results");
    expect(json).toHaveProperty("page");
    expect(json).toHaveProperty("num_pages");
    expect(json).toHaveProperty("count");
    expect(json).toHaveProperty("has_next");
    expect(json).toHaveProperty("has_previous");
    expect(Array.isArray(json.results)).toBe(true);
    if (json.results.length > 0) {
      const p = json.results[0];
      expect(p).toHaveProperty("id");
      expect(p).toHaveProperty("name");
      expect(p).toHaveProperty("slug");
      expect(p).toHaveProperty("price_cents");
      expect(p).toHaveProperty("price_formatted");
      expect(p).toHaveProperty("image_url");
    }
  });
});

describe("Phase 1.6 - Contract: /api/products/:slug", () => {
  it.skipIf(!hasValidDbUrl())("GET /api/products/nonexistent returns 404", async () => {
    const res = await app.fetch(new Request(`${base}/api/products/nonexistent-slug-xyz`), mockEnv());
    expect(res.status).toBe(404);
    const json = (await res.json()) as { error: string };
    expect(json).toHaveProperty("error", "Product not found");
  });
});

describe("Phase 2.7 - Webhook", () => {
  it("POST /stripe/webhook with invalid signature returns 400", async () => {
    const res = await app.fetch(
      new Request(`${base}/stripe/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Stripe-Signature": "invalid" },
        body: JSON.stringify({ type: "payment_intent.succeeded", data: {} }),
      }),
      mockEnv({ STRIPE_WEBHOOK_SECRET: "whsec_test" })
    );
    expect(res.status).toBe(400);
  });

  it("POST /stripe/webhook without secret configured returns 500", async () => {
    const res = await app.fetch(
      new Request(`${base}/stripe/webhook`, {
        method: "POST",
        headers: { "Stripe-Signature": "x" },
        body: "{}",
      }),
      mockEnv({ STRIPE_WEBHOOK_SECRET: "" })
    );
    expect(res.status).toBe(500);
  });
});
