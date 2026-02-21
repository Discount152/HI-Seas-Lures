import Link from "next/link";
import Image from "next/image";
import { memo } from "react";
import type { Product } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import { ImageIcon } from "lucide-react";

function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`relative rounded-2xl p-4 border border-slate-200/70 bg-white shadow-[var(--shadow-soft)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)] transition block ${
        !product.is_active ? "opacity-70" : ""
      }`}
    >
      {!product.is_active && (
        <span className="absolute top-3 left-3 z-10 text-xs px-2 py-1 rounded bg-red-100 border border-red-200 text-red-600">
          Out of stock
        </span>
      )}
      <div className="rounded-xl h-36 bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center relative">
        {product.image_url ? (
          <Image
            src={djangoMediaUrl(product.image_url)}
            alt={product.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <ImageIcon size={32} className="text-slate-400" strokeWidth={1} />
        )}
      </div>
      <div className="mt-3">
        <div className="font-medium text-slate-900 truncate">{product.name}</div>
        <div className="text-slate-500 text-sm mt-1">{product.price_formatted}</div>
        <div className="mt-3 inline-flex items-center gap-2 text-xs">
          {product.is_active ? (
            <>
              <span className="text-green-600">●</span>
              <span className="text-slate-500">In stock</span>
            </>
          ) : (
            <>
              <span className="text-red-500">●</span>
              <span className="text-slate-500">Out of stock</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

// Memoize to prevent unnecessary re-renders
export default memo(ProductCard);
