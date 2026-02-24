"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Product, ProductVariant } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import ColorSwatchSelector from "@/components/ColorSwatchSelector";
import QuantitySelector from "@/components/QuantitySelector";
import { OutOfStockBadge, LimitedBadge } from "@/components/ProductBadges";
import { ImageIcon } from "lucide-react";

type Props = {
  product: Product;
  quantity: number;
  selectedVariantId: number | null;
  onQuantityChange: (quantity: number) => void;
  onVariantChange: (variantId: number) => void;
};

export default function BundleProductCard({
  product,
  quantity,
  selectedVariantId,
  onQuantityChange,
  onVariantChange,
}: Props) {
  const variants = product.variants || [];
  const outOfStock = isOutOfStock(product);
  const [displayImage, setDisplayImage] = useState<string>(product.image_url);

  // Update display image when variant changes
  useEffect(() => {
    if (selectedVariantId && variants.length > 0) {
      const variant = variants.find((v) => v.id === selectedVariantId);
      if (variant && variant.image_url) {
        setDisplayImage(variant.image_url);
      } else {
        setDisplayImage(product.image_url);
      }
    } else {
      setDisplayImage(product.image_url);
    }
  }, [selectedVariantId, variants, product.image_url]);

  // Set default variant on mount
  useEffect(() => {
    if (variants.length > 0 && !selectedVariantId) {
      const defaultVariant = variants.find((v) => v.is_default) || variants[0];
      onVariantChange(defaultVariant.id);
    }
  }, [variants, selectedVariantId, onVariantChange]);

  return (
    <div className="rounded-[var(--radius-card)] bg-white ring-1 ring-slate-200/70 shadow-[var(--shadow-soft)] p-4 transition-shadow duration-200 hover:shadow-[var(--shadow-float)] hover:-translate-y-[2px] transition-transform">
      {/* Product Image - Clickable to product detail */}
      <Link href={`/products/${product.slug}`} className="block relative">
        <div className="rounded-xl h-36 bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center mb-3">
          {displayImage ? (
            <img
              src={djangoMediaUrl(displayImage)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon size={32} className="text-slate-500" strokeWidth={1} />
          )}
        </div>
        <div className="absolute left-3 top-3 z-10 flex flex-col gap-1.5">
          {outOfStock && <OutOfStockBadge />}
          {product.is_limited_drop && <LimitedBadge />}
        </div>
      </Link>

      {/* Product Name - Clickable to product detail */}
      <Link href={`/products/${product.slug}`}>
        <div className="font-medium truncate mb-1 hover:text-slate-700">
          {product.name}
        </div>
      </Link>

      {/* Price */}
      <div className="text-slate-600 text-sm mb-3">{product.price_formatted}</div>

      {/* Color Swatch Selector */}
      {variants.length > 0 && (
        <ColorSwatchSelector
          variants={variants}
          selectedVariantId={selectedVariantId}
          onSelect={onVariantChange}
        />
      )}

      {/* Quantity Selector */}
      <div className="mt-3">
        <QuantitySelector
          value={quantity}
          min={0}
          max={outOfStock ? 0 : 99}
          onChange={onQuantityChange}
          disabled={outOfStock}
        />
      </div>

      {/* Stock Status */}
      <div className="mt-3 inline-flex items-center gap-2 text-xs">
        {outOfStock ? (
          <>
            <span className="text-red-400">●</span>
            <span className="text-slate-600">Out of stock</span>
          </>
        ) : (
          <>
            <span className="text-green-400">●</span>
            <span className="text-slate-600">In stock</span>
          </>
        )}
      </div>
    </div>
  );
}
