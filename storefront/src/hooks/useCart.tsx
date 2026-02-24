"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CartData } from "@/lib/api";
import {
  fetchCart,
  addToCart as apiAddToCart,
  updateCartItem as apiUpdateCartItem,
  removeCartItem as apiRemoveCartItem,
} from "@/lib/api";

type CartContextType = {
  cart: CartData | null;
  loading: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  refresh: () => Promise<void>;
  addToCart: (productId: number, qty?: number, variantId?: number) => Promise<void>;
  updateItem: (productId: number, qty: number, variantId?: number) => Promise<void>;
  removeItem: (productId: number, variantId?: number) => Promise<void>;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await fetchCart();
      setCart(data);
    } catch {
      // silent — cart may not be available
    } finally {
      setLoading(false);
    }
  }, []);

  // Use ref to ensure stable reference for useEffect
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    refreshRef.current();
  }, []); // Empty deps - only run on mount

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addToCart = useCallback(
    async (productId: number, qty = 1, variantId?: number) => {
      const data = await apiAddToCart(productId, qty, variantId);
      setCart(data);
      setDrawerOpen(true);
    },
    []
  );

  const updateItem = useCallback(async (productId: number, qty: number, variantId?: number) => {
    if (qty <= 0) {
      const data = await apiRemoveCartItem(productId, variantId);
      setCart(data);
    } else {
      const data = await apiUpdateCartItem(productId, qty, variantId);
      setCart(data);
    }
  }, []);

  const removeItem = useCallback(async (productId: number, variantId?: number) => {
    const data = await apiRemoveCartItem(productId, variantId);
    setCart(data);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        openDrawer,
        closeDrawer,
        refresh,
        addToCart,
        updateItem,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
