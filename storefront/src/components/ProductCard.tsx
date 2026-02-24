import Link from "next/link";
import Image from "next/image";
import { memo } from "react";
import type { Product } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import { useWishlistContext } from "@/contexts/WishlistContext";
import { ImageIcon, Heart } from "lucide-react";
import { OutOfStockBadge, LimitedBadge } from "@/components/ProductBadges";

function ProductCard({ product }: { product: Product }) {
  const wishlist = useWishlistContext();
  const inWishlist = wishlist?.isInWishlist(product.id) ?? false;
  const outOfStock = isOutOfStock(product);

  return (
    <Link
      href={`/products/${product.slug}`}
      className={`relative rounded-2xl p-4 border border-slate-200/70 bg-white shadow-[var(--shadow-soft)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)] transition block ${
        outOfStock ? "opacity-70" : ""
      }`}
    >
      {wishlist?.isAuthenticated && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            wishlist.toggle(product.id);
          }}
          className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 border border-slate-200/70 shadow-sm hover:bg-white"
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart size={18} className={inWishlist ? "fill-red-500 text-red-500" : "text-slate-500"} />
        </button>
      )}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
        {outOfStock && <OutOfStockBadge />}
        {product.is_limited_drop && <LimitedBadge />}
      </div>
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
        <div className="text-slate-500 text-sm mt-1">
          {product.wholesale_price_formatted ? (
            <>
              <span className="text-slate-900 font-medium">{product.wholesale_price_formatted}</span>
              <span className="text-slate-400 line-through ml-1">{product.price_formatted}</span>
            </>
          ) : (
            product.price_formatted
          )}
        </div>
        <div className="mt-3 inline-flex items-center gap-2 text-xs">
          {outOfStock ? (
            <>
              <span className="text-red-500">●</span>
              <span className="text-slate-500">Out of stock</span>
            </>
          ) : (
            <>
              <span className="text-green-600">●</span>
              <span className="text-slate-500">In stock</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

// Memoize to prevent unnecessary re-renders
export default memo(ProductCard);
