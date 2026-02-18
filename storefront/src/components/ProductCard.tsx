import Link from "next/link";
import { clsx } from "clsx";
import type { Product } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import { ImageIcon } from "lucide-react";
import { Card } from "@/components/ui";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={clsx(
        "relative block transition hover:translate-y-[-2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white rounded-[var(--radius-card)]",
        !product.is_active && "opacity-70"
      )}
    >
      <Card tone="light" shadow="soft" hoverLift className="relative p-4 h-full">
      {!product.is_active && (
        <span className="absolute top-3 left-3 z-10 text-xs px-2 py-1 rounded bg-red-50 border border-red-200 text-red-600 font-medium">
          Out of stock
        </span>
      )}
      <div className="rounded-xl h-36 bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center">
        {product.image_url ? (
          <img
            src={djangoMediaUrl(product.image_url)}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon size={32} className="text-slate-400" strokeWidth={1} />
        )}
      </div>
      <div className="mt-3">
        <div className="font-medium truncate text-slate-900">{product.name}</div>
        <div className="text-slate-500 text-sm mt-1">{product.price_formatted}</div>
        <div className="mt-3 inline-flex items-center gap-2 text-xs">
          {product.is_active ? (
            <>
              <span className="text-emerald-500">●</span>
              <span className="text-slate-500">In stock</span>
            </>
          ) : (
            <>
              <span className="text-red-400">●</span>
              <span className="text-slate-500">Out of stock</span>
            </>
          )}
        </div>
      </div>
      </Card>
    </Link>
  );
}
