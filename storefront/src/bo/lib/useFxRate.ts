"use client";

import { useEffect, useState } from "react";

const MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

interface CachedRate {
  rate: number;
  ts: number;
}

function readCache(key: string): CachedRate | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedRate>;
    if (typeof parsed.rate !== "number" || typeof parsed.ts !== "number") return null;
    if (Date.now() - parsed.ts > MAX_AGE_MS) return null;
    return { rate: parsed.rate, ts: parsed.ts };
  } catch {
    return null;
  }
}

function writeCache(key: string, rate: number) {
  try {
    localStorage.setItem(key, JSON.stringify({ rate, ts: Date.now() }));
  } catch {
    // ignore storage failures
  }
}

/**
 * Shared hook to fetch and cache an FX rate from Frankfurter API (ECB-based).
 *
 * @param from  - Source currency (e.g. "USD")
 * @param to    - Target currency (e.g. "EUR")
 * @param fallback - Fallback rate if fetch fails and no cache exists
 * @returns { rate, loading }
 */
export function useFxRate(from: string, to: string, fallback: number): { rate: number; loading: boolean } {
  const cacheKey = `fx_${from.toLowerCase()}_${to.toLowerCase()}_v2`;
  const [rate, setRate] = useState<number>(() => readCache(cacheKey)?.rate ?? fallback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();

    async function fetchRate() {
      const cached = readCache(cacheKey);
      if (cached) {
        if (alive) {
          setRate(cached.rate);
          setLoading(false);
        }
        return;
      }

      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          const res = await fetch(
            `https://api.frankfurter.app/latest?from=${from}&to=${to}`,
            { signal: controller.signal },
          );
          if (!res.ok) throw new Error(`FX fetch failed: ${res.status}`);
          const data = (await res.json()) as { rates?: Record<string, number> };
          const r = data?.rates?.[to];
          if (!r || typeof r !== "number") throw new Error("Missing rate in response");
          writeCache(cacheKey, r);
          if (alive) {
            setRate(r);
            setLoading(false);
          }
          return;
        } catch (err) {
          if ((err as Error).name === "AbortError") return;
          if (attempt < MAX_RETRIES - 1) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * (attempt + 1)));
          }
        }
      }

      // All retries exhausted — use fallback
      if (alive) {
        setRate(fallback);
        setLoading(false);
      }
    }

    fetchRate();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [from, to, fallback, cacheKey]);

  return { rate, loading };
}
