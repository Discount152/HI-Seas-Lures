"use client";

import useSWR from "swr";
import { fetchCart, addToCart as apiAddToCart, updateCartItem as apiUpdateCartItem, removeCartItem as apiRemoveCartItem, type CartData } from "@/lib/api";
import { useCallback } from "react";

const CART_KEY = "/api/cart";

/**
 * Fetcher function for SWR
 */
async function cartFetcher(): Promise<CartData> {
  return fetchCart();
}

/**
 * Hook to fetch cart with SWR caching
 * Provides cart data with automatic caching and revalidation
 */
export function useCartSwr() {
  const { data, error, isLoading, mutate } = useSWR<CartData>(
    CART_KEY,
    cartFetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 2000,
      // Don't retry on 404 (cart might not exist yet)
      shouldRetryOnError: (error) => {
        if (error?.status === 404) return false;
        return true;
      },
    }
  );

  const addToCart = useCallback(async (productId: number, qty = 1, variantId?: number) => {
    const newCart = await apiAddToCart(productId, qty, variantId);
    await mutate(newCart, false); // Update cache optimistically
    return newCart;
  }, [mutate]);

  const updateItem = useCallback(async (productId: number, qty: number, variantId?: number) => {
    const newCart = qty <= 0
      ? await apiRemoveCartItem(productId, variantId)
      : await apiUpdateCartItem(productId, qty, variantId);
    await mutate(newCart, false);
    return newCart;
  }, [mutate]);

  const removeItem = useCallback(async (productId: number, variantId?: number) => {
    const newCart = await apiRemoveCartItem(productId, variantId);
    await mutate(newCart, false);
    return newCart;
  }, [mutate]);

  const refresh = useCallback(() => mutate(), [mutate]);

  return {
    cart: data ?? null,
    error,
    isLoading,
    addToCart,
    updateItem,
    removeItem,
    refresh,
  };
}
