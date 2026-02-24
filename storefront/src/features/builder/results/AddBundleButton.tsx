"use client";

import { useState } from "react";
import { useCart } from "@/hooks/useCart";
import type { Product } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

type Props = {
  products: Product[];
  quantities: Record<number, number>;
};

export default function AddBundleButton({ products, quantities }: Props) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddBundle = async () => {
    // Filter products with quantity > 0 and in stock
    const itemsToAdd = products.filter((p) => quantities[p.id] > 0 && !isOutOfStock(p));

    if (itemsToAdd.length === 0) {
      setError("Please select at least one product");
      return;
    }

    setAdding(true);
    setError(null);

    try {
      // Add each item to cart sequentially
      for (const product of itemsToAdd) {
        const qty = quantities[product.id];
        await addToCart(product.id, qty);
      }
      // Cart drawer opens automatically via useCart hook
    } catch (err) {
      console.error("Failed to add bundle to cart:", err);
      setError("Failed to add some items to cart. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const hasItems = products.some((p) => quantities[p.id] > 0 && !isOutOfStock(p));

  return (
    <div className="mt-8">
      {error && (
        <div className="mb-4 text-red-600 text-sm text-center">{error}</div>
      )}
      <button
        onClick={handleAddBundle}
        disabled={!hasItems || adding}
        className={cn(buttonClasses({ variant: "primary", size: "md" }), "w-full")}
      >
        {adding ? "Adding..." : "Add Bundle To Cart"}
      </button>
    </div>
  );
}
