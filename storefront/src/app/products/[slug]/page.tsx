"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/hooks/useCart";
import { fetchProduct } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import type { Product, ProductImage, Category } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";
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

  // Loading: standard error/loading layout (hero + centered spinner)
  if (loading) {
    return (
      <PageStateWithHero title="Product" subtitle="Loading…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  // Not found: standard error layout (hero + centered message + CTA)
  if (!product) {
    return (
      <PageStateWithHero title="Shop">
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Product not found</h2>
          <p className="text-slate-600 mb-6 max-w-md">
            This product may have been removed or the link is incorrect.
          </p>
          <Link href="/shop" className={buttonClasses({ variant: "secondary", size: "md" })}>
            Back to shop
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  // Banner: prefer product primary image, then first gallery image, else fallback
  const bannerImageSrc = product.image_url
    ? djangoMediaUrl(product.image_url)
    : product.images?.[0]?.url
      ? djangoMediaUrl(product.images[0].url)
      : "/images/shop-hero.png";

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={product.name}
        subtitle={product.category?.name}
        imageSrc={bannerImageSrc}
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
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

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {/* Images */}
              <div>
                <div className="aspect-square rounded-[var(--radius-card)] border border-slate-200/70 bg-white overflow-hidden relative shadow-[var(--shadow-soft)]">
                  {mainImage ? (
                    <Image
                      src={djangoMediaUrl(mainImage)}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-200 hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 50vw"
                      priority
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={64} className="text-slate-400" strokeWidth={1} />
                    </div>
                  )}
                </div>
                {product.images && product.images.length > 1 && (
                  <div className="mt-4 flex gap-2">
                    {product.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setMainImage(img.url)}
                        className={`relative h-16 w-16 overflow-hidden rounded-lg border transition ${
                          djangoMediaUrl(img.url) === djangoMediaUrl(mainImage)
                            ? "border-slate-400 ring-2 ring-slate-300"
                            : "border-slate-200/70 hover:border-slate-300"
                        }`}
                      >
                        <Image
                          src={djangoMediaUrl(img.url)}
                          alt={img.alt}
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div>
                <h1 className="text-3xl font-semibold text-slate-900 mb-2">{product.name}</h1>
                <p className="text-2xl text-slate-900 mb-4">{product.price_formatted}</p>

                <p className="mb-4 flex items-center gap-2 text-sm">
                  {product.is_active ? (
                    <span className="text-green-600">● In stock</span>
                  ) : (
                    <span className="text-red-600">● Out of stock</span>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <div className="flex items-center rounded-[var(--radius-card)] border border-slate-200/70 bg-white overflow-hidden">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      disabled={!product.is_active}
                      className="p-2 hover:bg-slate-100 disabled:opacity-50 text-slate-700"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      value={qty}
                      onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                      min={1}
                      disabled={!product.is_active}
                      className="w-16 text-center border-x border-slate-200/70 py-2 text-slate-900 disabled:opacity-50"
                    />
                    <button
                      onClick={() => setQty(qty + 1)}
                      disabled={!product.is_active}
                      className="p-2 hover:bg-slate-100 disabled:opacity-50 text-slate-700"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    onClick={handleAddToCart}
                    disabled={!product.is_active || adding}
                    className={buttonClasses({ variant: "primary", size: "md" })}
                  >
                    {adding ? "Adding..." : "Add to Cart"}
                  </button>
                </div>

                {product.description && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-slate-900 mb-2">Description</h3>
                    <p className="text-slate-600 text-sm">{product.description}</p>
                  </div>
                )}

                <div className="space-y-2 border-t border-slate-200/70 pt-4 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Weight</span>
                    <span className="text-slate-900">{product.weight_grams}g</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span className="text-slate-900">Calculated at checkout</span>
                  </div>
                </div>
              </div>
            </div>

            {product.related && product.related.length > 0 && (
              <div className="mt-16">
                <h2 className="text-xl font-semibold text-slate-900 mb-6">Related Products</h2>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {product.related.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}
          </>
      </Container>
    </div>
  );
}
