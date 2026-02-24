"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { fetchWishlist, addToWishlist, removeFromWishlist } from "@/lib/api";

export function useWishlist() {
  const { isAuthenticated } = useAuth();
  const [productIds, setProductIds] = useState<Set<number>>(new Set());
  const [products, setProducts] = useState<Array<{ id: number; name: string; slug: string; price_formatted: string; image_url: string }>>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setProductIds(new Set());
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchWishlist();
      setProductIds(new Set(data.product_ids));
      setProducts(data.products);
    } catch {
      setProductIds(new Set());
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = useCallback(
    async (productId: number) => {
      if (!isAuthenticated) return;
      try {
        await addToWishlist(productId);
        setProductIds((prev) => new Set(prev).add(productId));
      } catch {
        // ignore
      }
    },
    [isAuthenticated]
  );

  const remove = useCallback(
    async (productId: number) => {
      if (!isAuthenticated) return;
      try {
        await removeFromWishlist(productId);
        setProductIds((prev) => {
          const next = new Set(prev);
          next.delete(productId);
          return next;
        });
        setProducts((prev) => prev.filter((p) => p.id !== productId));
      } catch {
        // ignore
      }
    },
    [isAuthenticated]
  );

  const toggle = useCallback(
    async (productId: number) => {
      if (!isAuthenticated) return;
      if (productIds.has(productId)) {
        await remove(productId);
      } else {
        await add(productId);
      }
    },
    [isAuthenticated, productIds, add, remove]
  );

  const isInWishlist = useCallback(
    (productId: number) => productIds.has(productId),
    [productIds]
  );

  return {
    productIds,
    products,
    loading,
    refresh,
    add,
    remove,
    toggle,
    isInWishlist,
  };
}
