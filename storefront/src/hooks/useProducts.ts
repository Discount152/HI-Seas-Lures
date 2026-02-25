"use client";

import useSWR from "swr";
import { fetchProducts, type Product } from "@/lib/api";

const CART_KEY = "/api/products";

/**
 * Fetcher function for SWR
 */
async function productsFetcher(url: string): Promise<Product[]> {
  const params = new URLSearchParams(url.split("?")[1] || "");
  const filters: Record<string, string> = {};
  params.forEach((value, key) => {
    filters[key] = value;
  });
  
  const res = await fetchProducts(filters);
  return res.results;
}

/**
 * Hook to fetch products with SWR caching
 */
export function useProducts(filters?: Record<string, string>) {
  const key = filters && Object.keys(filters).length > 0
    ? `${CART_KEY}?${new URLSearchParams(filters).toString()}`
    : CART_KEY;

  const { data, error, isLoading, mutate } = useSWR<Product[]>(
    key,
    productsFetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 2000,
    }
  );

  return {
    products: data ?? [],
    error,
    isLoading,
    refresh: mutate,
  };
}
