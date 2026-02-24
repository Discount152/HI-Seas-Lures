import Link from "next/link";
import { clsx } from "clsx";
import type { Product } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import ProductGalleryRotator from "@/components/ProductGalleryRotator";
import { Card } from "@/components/ui";
import { OutOfStockBadge, LimitedBadge } from "@/components/ProductBadges";

export default function LimitedProductCard({ product }: { product: Product }) {
  const outOfStock = isOutOfStock(product);
  const q = product.available_quantity;
  const showOnlyXLeft = q != null && q > 0 && q < 101;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={clsx(
        "relative block transition hover:translate-y-[-2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white rounded-[var(--radius-card)]",
        outOfStock && "opacity-70"
      )}
    >
      <Card tone="light" shadow="soft" hoverLift className="relative p-4 h-full">
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
          {outOfStock && <OutOfStockBadge />}
          {product.is_limited_drop && <LimitedBadge />}
        </div>
        {showOnlyXLeft && (
          <span className="absolute top-3 right-3 z-10 text-xs px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 font-medium">
            Only {product.available_quantity} left
          </span>
        )}
        <div className="rounded-xl overflow-hidden w-full">
          <ProductGalleryRotator product={product} />
        </div>
        <div className="mt-3">
          <div className="font-medium truncate text-slate-900">{product.name}</div>
          <div className="text-slate-500 text-sm mt-1">{product.price_formatted}</div>
          <div className="mt-3 inline-flex items-center gap-2 text-xs">
            {outOfStock ? (
              <>
                <span className="text-red-400">●</span>
                <span className="text-slate-500">Out of stock</span>
              </>
            ) : (
              <>
                <span className="text-emerald-500">●</span>
                <span className="text-slate-500">In stock</span>
              </>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
