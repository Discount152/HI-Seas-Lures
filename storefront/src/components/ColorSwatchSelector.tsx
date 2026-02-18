"use client";

import type { ProductVariant } from "@/lib/api";

type Props = {
  variants: ProductVariant[];
  selectedVariantId: number | null;
  onSelect: (variantId: number) => void;
};

export default function ColorSwatchSelector({
  variants,
  selectedVariantId,
  onSelect,
}: Props) {
  if (!variants || variants.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      {variants.map((variant) => {
        const isSelected = variant.id === selectedVariantId;
        return (
          <button
            key={variant.id}
            onClick={() => onSelect(variant.id)}
            className={`w-6 h-6 rounded-full border-2 transition-transform transition-colors ${
              isSelected
                ? "border-slate-200 ring-2 ring-slate-500 scale-110"
                : "border-slate-300 hover:border-slate-400 hover:scale-105"
            }`}
            style={{
              backgroundColor: variant.color_hex || "#ccc",
            }}
            aria-label={`Select ${variant.color_name} color`}
            aria-pressed={isSelected}
            title={variant.color_name}
          />
        );
      })}
    </div>
  );
}
