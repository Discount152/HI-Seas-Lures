"use client";

import useSWR from "swr";
import { swrConfig } from "./swr-config";

type Fetcher<T> = () => Promise<{ status: number; data: T | null }>;

/**
 * Enhanced version of useBoFetch using SWR for caching and request deduplication.
 * 
 * @param fetcher - Function that returns Promise<{status, data}>
 * @param options - Optional SWR configuration overrides
 * @returns {data, isLoading, error, mutate}
 */
export function useBoFetchSwr<T>(
  fetcher: Fetcher<T>,
  options?: {
    key?: string;
    enabled?: boolean;
  }
) {
  const key = options?.key || `bo-fetch-${fetcher.toString().slice(0, 50)}`;
  const enabled = options?.enabled !== false;

  const { data: response, error, isLoading, mutate } = useSWR<{ status: number; data: T | null }>(
    enabled ? key : null,
    async () => {
      const result = await fetcher();
      if (result.status >= 400) {
        throw new Error(`API error: ${result.status}`);
      }
      return result;
    },
    {
      ...swrConfig,
      revalidateOnFocus: false,
      dedupingInterval: 2000,
    }
  );

  return {
    data: response?.data ?? null,
    isLoading,
    error: error || (response && response.status >= 400 ? new Error(`Status ${response.status}`) : null),
    refetch: mutate,
  };
}
