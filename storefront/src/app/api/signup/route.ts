/**
 * Proxy signup to Hono API (server-side).
 * Avoids CORS by routing client → storefront API → Hono API.
 * Placed outside /api/auth/ to avoid NextAuth catch-all conflict.
 */
import { NextResponse } from "next/server";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() ||
  "http://localhost:8787";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const res = await fetch(`${API_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({ error: res.statusText }));
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[signup] API proxy error:", message);
    return NextResponse.json(
      { error: "Could not reach the API. Is it running? Start it with: cd packages/api && pnpm dev" },
      { status: 503 }
    );
  }
}
