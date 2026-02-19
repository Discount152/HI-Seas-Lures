/**
 * storefront/src/components/ProductCard.tsx
 * ChatGPT reference — layout/UI tweaks
 *
 * STYLING: 100% utility-driven (Tailwind). No custom CSS, no CSS modules, no variants.
 * Uses: .card, .muted from globals.css. Rest is inline Tailwind classes.
 */

import Link from "next/link";
import type { Product } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import { ImageIcon } from "lucide-react";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`relative card rounded-2xl p-4 hover:translate-y-[-2px] transition block ${
        !product.is_active ? "opacity-70" : ""
      }`}
    >
      {!product.is_active && (
        <span className="absolute top-3 left-3 z-10 text-xs px-2 py-1 rounded bg-red-500/15 border border-red-500/30 text-red-200">
          Out of stock
        </span>
      )}
      <div className="rounded-xl h-36 bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center">
        {product.image_url ? (
          <img
            src={djangoMediaUrl(product.image_url)}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon size={32} className="muted" strokeWidth={1} />
        )}
      </div>
      <div className="mt-3">
        <div className="font-medium truncate">{product.name}</div>
        <div className="muted text-sm mt-1">{product.price_formatted}</div>
        <div className="mt-3 inline-flex items-center gap-2 text-xs">
          {product.is_active ? (
            <>
              <span className="text-green-400">●</span>
              <span className="muted">In stock</span>
            </>
          ) : (
            <>
              <span className="text-red-400">●</span>
              <span className="muted">Out of stock</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
