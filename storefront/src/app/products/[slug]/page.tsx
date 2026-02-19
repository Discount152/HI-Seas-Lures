"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { fetchProduct } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import type { Product, ProductImage, Category } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { ImageIcon, Minus, Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "@/app/shop/constants";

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

  const heroTitle = product?.name ?? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const heroSubtitle = product?.category?.name ?? (loading ? "Loading…" : "");

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={heroTitle}
        subtitle={heroSubtitle || undefined}
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
          </div>
        ) : !product ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">Product not found</h2>
            <Link href="/shop" className="text-slate-500 hover:text-slate-900 underline">
              Back to shop
            </Link>
          </div>
        ) : (
          <>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                product.category
                  ? { label: product.category.name, href: `/category/${product.category.slug}` }
                  : { label: "Shop", href: "/shop" },
                { label: product.name },
              ]}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Images */}
              <div>
                <div className="aspect-square bg-slate-100 border border-slate-200/70 rounded-xl overflow-hidden">
                  {mainImage ? (
                    <img
                      src={djangoMediaUrl(mainImage)}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-200 hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={64} className="text-slate-300" strokeWidth={1} />
                    </div>
                  )}
                </div>
                {product.images && product.images.length > 1 && (
                  <div className="flex gap-2 mt-4">
                    {product.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setMainImage(img.url)}
                        className={`w-16 h-16 rounded-lg border overflow-hidden transition-colors ${
                          djangoMediaUrl(img.url) === djangoMediaUrl(mainImage)
                            ? "border-slate-400 ring-2 ring-slate-300"
                            : "border-slate-200/70 hover:border-slate-300"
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
                <h2 className="text-3xl font-semibold text-slate-900 mb-2">{product.name}</h2>
                <p className="text-2xl text-slate-900 mb-4">{product.price_formatted}</p>

                <p className="mb-4 flex items-center gap-2 text-sm">
                  {product.is_active ? (
                    <span className="text-emerald-600">● In stock</span>
                  ) : (
                    <span className="text-red-500">● Out of stock</span>
                  )}
                </p>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex items-center border border-slate-200 rounded text-slate-900">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      disabled={!product.is_active}
                      className="px-3 py-2 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      value={qty}
                      onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                      min={1}
                      disabled={!product.is_active}
                      className="w-16 text-center bg-transparent border-x border-slate-200 py-2 disabled:opacity-50"
                    />
                    <button
                      onClick={() => setQty(qty + 1)}
                      disabled={!product.is_active}
                      className="px-3 py-2 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    onClick={handleAddToCart}
                    disabled={!product.is_active || adding}
                    className={buttonClasses({ variant: "primary", size: "md", className: "flex-1" })}
                  >
                    {adding ? "Adding..." : "Add to Cart"}
                  </button>
                </div>

                {product.description && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-slate-900 mb-2">Description</h3>
                    <p className="text-slate-500 text-sm">{product.description}</p>
                  </div>
                )}

                <div className="border-t border-slate-200 pt-4 text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Weight</span>
                    <span className="text-slate-900">{product.weight_grams}g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Shipping</span>
                    <span className="text-slate-900">Calculated at checkout</span>
                  </div>
                </div>
              </div>
            </div>

            {product.related && product.related.length > 0 && (
              <div className="mt-16">
                <h3 className="text-xl font-semibold text-slate-900 mb-6">Related Products</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {product.related.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
