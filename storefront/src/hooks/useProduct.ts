"use client";

import useSWR from "swr";
import { fetchProduct, type Product } from "@/lib/api";

/**
 * Fetcher function for SWR
 */
async function productFetcher(slug: string): Promise<Product> {
  return fetchProduct(slug);
}

/**
 * Hook to fetch a single product with SWR caching
 */
export function useProduct(slug: string | null) {
  const { data, error, isLoading, mutate } = useSWR<Product>(
    slug ? `/api/products/${slug}` : null,
    () => productFetcher(slug!),
    {
      revalidateOnFocus: false,
      dedupingInterval: 2000,
    }
  );

  return {
    product: data ?? null,
    error,
    isLoading,
    refresh: mutate,
  };
}
