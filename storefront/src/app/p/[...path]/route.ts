/**
 * Proxy to Hono API - avoids CORS by routing client → storefront → Hono.
 * Handles /p/api/home, /p/api/products, /p/cart/data, etc.
 */
import { NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || process.env.API_PROXY_URL?.trim() || "http://localhost:8787";

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const pathStr = path.join("/");
  const requestUrl = new URL(request.url);
  const search = requestUrl.search;
  const url = `${API_URL}/${pathStr}${search}`;
  const cookie = request.headers.get("Cookie");
  const auth = request.headers.get("Authorization");
  const headers: Record<string, string> = {};
  if (cookie) headers.Cookie = cookie;
  if (auth) headers.Authorization = auth;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: Object.keys(headers).length ? headers : undefined,
    });

    const ct = res.headers.get("Content-Type") || "";
    const isJson = ct.includes("application/json") || ct.includes("text/");

    if (!isJson) {
      const responseHeaders = new Headers();
      if (ct) responseHeaders.set("Content-Type", ct);
      const cc = res.headers.get("Cache-Control");
      if (cc) responseHeaders.set("Cache-Control", cc);
      return new NextResponse(res.body, { status: res.status, headers: responseHeaders });
    }

    const data = await res.json().catch(() => ({}));
    const nextRes = NextResponse.json(data, { status: res.status });
    const setCookie = res.headers.get("Set-Cookie");
    if (setCookie) nextRes.headers.set("Set-Cookie", setCookie);
    return nextRes;
  } catch (err) {
    console.error("[api-proxy] GET error:", err);
    return NextResponse.json(
      { error: "Could not reach the API. Is it running? cd packages/api && pnpm dev" },
      { status: 503 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const pathStr = path.join("/");
  const url = `${API_URL}/${pathStr}`;
  try {
    const contentType = request.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const body = isJson ? await request.json() : await request.formData();
    const cookie = request.headers.get("Cookie");
    const auth = request.headers.get("Authorization");
    const init: RequestInit = {
      method: "POST",
      headers: {
        ...(isJson ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(auth ? { Authorization: auth } : {}),
      },
      body: isJson ? JSON.stringify(body) : body instanceof FormData ? body : undefined,
    };
    const res = await fetch(url, init);
    const data = await res.json().catch(() => ({}));
    const nextRes = NextResponse.json(data, { status: res.status });
    const setCookie = res.headers.get("Set-Cookie");
    if (setCookie) nextRes.headers.set("Set-Cookie", setCookie);
    return nextRes;
  } catch (err) {
    console.error("[api-proxy] POST error:", err);
    return NextResponse.json(
      { error: "Could not reach the API. Is it running? cd packages/api && pnpm dev" },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const pathStr = path.join("/");
  const url = `${API_URL}/${pathStr}`;
  try {
    const body = await request.json();
    const auth = request.headers.get("Authorization");
    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: auth } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("[api-proxy] PATCH error:", err);
    return NextResponse.json(
      { error: "Could not reach the API. Is it running? cd packages/api && pnpm dev" },
      { status: 503 }
    );
  }
}
