"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { fetchProduct } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import type { Product, ProductImage, Category } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { ImageIcon, Minus, Plus } from "lucide-react";

type ProductDetail = Product & {
  images: ProductImage[];
  category: Category | null;
  related: Product[];
};

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { addToCart } = useCart();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [mainImage, setMainImage] = useState<string>("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchProduct(slug)
      .then((data) => {
        setProduct(data);
        if (data.images && data.images.length > 0) {
          setMainImage(data.images[0].url);
        } else if (data.image_url) {
          setMainImage(data.image_url);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleAddToCart() {
    if (!product || !product.is_active) return;
    setAdding(true);
    try {
      await addToCart(product.id, qty);
    } catch (err) {
      console.error(err);
    }
    setAdding(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-semibold mb-4">Product not found</h1>
        <Link href="/shop" className="muted hover:text-white underline">
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Breadcrumb */}
      <nav className="text-sm muted mb-6">
        <Link href="/" className="hover:text-white">Home</Link>
        {" → "}
        {product.category ? (
          <Link href={`/category/${product.category.slug}`} className="hover:text-white">
            {product.category.name}
          </Link>
        ) : (
          <Link href="/shop" className="hover:text-white">Shop</Link>
        )}
        {" → "}
        <span className="text-white">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div className="aspect-square bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            {mainImage ? (
              <img
                src={djangoMediaUrl(mainImage)}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-200 hover:scale-110"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ImageIcon size={64} className="muted" strokeWidth={1} />
              </div>
            )}
          </div>
          {/* Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-2 mt-4">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setMainImage(img.url)}
                  className={`w-16 h-16 rounded-lg border overflow-hidden hover:border-white/30 ${
                    djangoMediaUrl(img.url) === djangoMediaUrl(mainImage)
                      ? "border-white/50"
                      : "border-white/10"
                  }`}
                >
                  <img
                    src={djangoMediaUrl(img.url)}
                    alt={img.alt}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          <h1 className="text-3xl font-semibold mb-2">{product.name}</h1>
          <p className="text-2xl mb-4">{product.price_formatted}</p>

          {/* Stock */}
          <p className="mb-4 flex items-center gap-2 text-sm">
            {product.is_active ? (
              <span className="text-green-400">● In stock</span>
            ) : (
              <span className="text-red-400">● Out of stock</span>
            )}
          </p>

          {/* Qty + Add to Cart */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center border border-white/10 rounded">
              <button
                onClick={() => setQty(Math.max(1, qty - 1))}
                disabled={!product.is_active}
                className="px-3 py-2 hover:bg-white/10 disabled:opacity-50"
              >
                <Minus size={16} />
              </button>
              <input
                type="number"
                value={qty}
                onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                min={1}
                disabled={!product.is_active}
                className="w-16 text-center bg-transparent border-x border-white/10 py-2 disabled:opacity-50"
              />
              <button
                onClick={() => setQty(qty + 1)}
                disabled={!product.is_active}
                className="px-3 py-2 hover:bg-white/10 disabled:opacity-50"
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={!product.is_active || adding}
              className="flex-1 py-3 bg-white text-black rounded font-medium hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {adding ? "Adding..." : "Add to Cart"}
            </button>
          </div>

          {/* Description */}
          {product.description && (
            <div className="mb-6">
              <h3 className="text-sm font-medium mb-2">Description</h3>
              <p className="muted text-sm">{product.description}</p>
            </div>
          )}

          {/* Specs */}
          <div className="border-t border-white/10 pt-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="muted">Weight</span>
              <span>{product.weight_grams}g</span>
            </div>
            <div className="flex justify-between">
              <span className="muted">Shipping</span>
              <span>Calculated at checkout</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {product.related && product.related.length > 0 && (
        <div className="mt-16">
          <h2 className="text-xl font-semibold mb-6">Related Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {product.related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
