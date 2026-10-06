"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { fetchProduct, fetchProductReviews, createReview, createSubscription } from "@/lib/api";
import { mediaUrl } from "@/lib/urls";
import { ProductImage } from "@/components/ProductImage";
import type { Product, ProductImage as ProductImageType, Category, ProductReview } from "@/lib/api";
import { isOutOfStock } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { OutOfStockBadge, LimitedBadge } from "@/components/ProductBadges";
import ColorSwatchSelector from "@/components/ColorSwatchSelector";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";
import { useWishlistContext } from "@/contexts/WishlistContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useSiteImages } from "@/contexts/SiteImagesContext";
import { useAuth } from "@/hooks/useAuth";
import { ImageIcon, Minus, Plus, Heart, Star } from "lucide-react";

type ProductDetail = Product & {
  images: ProductImageType[];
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
  const wishlist = useWishlistContext();
  const currencyCtx = useCurrency();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const inWishlist = wishlist?.isInWishlist(product?.id ?? 0) ?? false;
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [mainImage, setMainImage] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", body: "" });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const { isAuthenticated } = useAuth();
  const { getSiteImageUrl } = useSiteImages();

  useEffect(() => {
    setLoading(true);
    const opts = currencyCtx?.multiCurrencyEnabled && currencyCtx?.currency ? { currency: currencyCtx.currency } : undefined;
    fetchProduct(slug, opts)
      .then((data) => {
        setProduct(data);
        const variants = data.variants && data.variants.length > 0 ? data.variants : [];
        if (variants.length > 0) {
          const defaultVariant = variants.find((v) => v.is_default) ?? variants[0];
          setSelectedVariantId(defaultVariant.id);
          if (defaultVariant.image_url) {
            setMainImage(defaultVariant.image_url);
          } else if (data.images && data.images.length > 0) {
            setMainImage(data.images[0].url);
          } else if (data.image_url) {
            setMainImage(data.image_url);
          }
        } else if (data.images && data.images.length > 0) {
          setMainImage(data.images[0].url);
        } else if (data.image_url) {
          setMainImage(data.image_url);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug, currencyCtx?.currency]);

  // When variant selection changes, update main image if variant has one
  useEffect(() => {
    if (!product?.variants?.length || selectedVariantId == null) return;
    const v = product.variants.find((x) => x.id === selectedVariantId);
    if (v?.image_url) setMainImage(v.image_url);
  }, [product, selectedVariantId]);

  const outOfStock = product ? isOutOfStock(product) : false;

  async function handleAddToCart() {
    if (!product) return;
    setAddError(null);
    setAdding(true);
    try {
      await addToCart(product.id, qty, product.variants?.length ? selectedVariantId ?? undefined : undefined);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Could not add to cart");
    } finally {
      setAdding(false);
    }
  }

  useEffect(() => {
    if (!product?.slug) return;
    setReviewsLoading(true);
    fetchProductReviews(product.slug, reviewsPage)
      .then((data) => setReviews(data.reviews))
      .catch(() => setReviews([]))
      .finally(() => setReviewsLoading(false));
  }, [product?.slug, reviewsPage]);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product || reviewSubmitting || !isAuthenticated) return;
    setReviewSubmitting(true);
    try {
      await createReview({
        product_slug: product.slug,
        rating: reviewForm.rating,
        title: reviewForm.title || undefined,
        body: reviewForm.body || undefined,
      });
      setReviewSubmitted(true);
      setReviewForm({ rating: 5, title: "", body: "" });
    } catch (err) {
      console.error(err);
    }
    setReviewSubmitting(false);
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

  const productBannerUrl = product.image_url
    ? mediaUrl(product.image_url)
    : product.images?.[0]?.url
      ? mediaUrl(product.images[0].url)
      : null;
  const bannerImageSrc = productBannerUrl ?? (getSiteImageUrl("shop_hero") || undefined);

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={product.name}
        subtitle={product.category?.name}
        slot={productBannerUrl ? undefined : "shop_hero"}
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
              <div className="relative">
                <div className="absolute left-4 top-4 z-10 flex flex-col gap-1.5">
                  {outOfStock && <OutOfStockBadge />}
                  {product.is_limited_drop && <LimitedBadge />}
                </div>
                <div className="aspect-square rounded-[var(--radius-card)] border border-slate-200/70 bg-white overflow-hidden relative shadow-[var(--shadow-soft)]">
                  {mainImage ? (
                    <ProductImage
                      src={mainImage}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-200 hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 50vw"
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
                          mediaUrl(img.url) === mediaUrl(mainImage)
                            ? "border-slate-400 ring-2 ring-slate-300"
                            : "border-slate-200/70 hover:border-slate-300"
                        }`}
                      >
                        <ProductImage
                          src={img.url}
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
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h1 className="text-3xl font-semibold text-slate-900">{product.name}</h1>
                  {wishlist?.isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => wishlist.toggle(product.id)}
                      className="p-2 rounded-full border border-slate-200/70 bg-white hover:bg-slate-50 shrink-0"
                      aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                    >
                      <Heart size={22} className={inWishlist ? "fill-red-500 text-red-500" : "text-slate-500"} />
                    </button>
                  )}
                </div>
                <p className="text-2xl text-slate-900 mb-4">
                  {product.wholesale_price_formatted ? (
                    <>
                      <span>{product.wholesale_price_formatted}</span>
                      <span className="text-lg text-slate-500 line-through ml-2">{product.price_formatted}</span>
                    </>
                  ) : (
                    product.price_formatted
                  )}
                </p>

                {(product.review_count ?? 0) > 0 && (
                  <p className="mb-4 flex items-center gap-2 text-sm text-slate-600">
                    <span className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          size={16}
                          className={
                            (product.review_rating_avg ?? 0) >= i
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }
                        />
                      ))}
                    </span>
                    <span>{product.review_rating_avg?.toFixed(1)}</span>
                    <span>({product.review_count} review{product.review_count === 1 ? "" : "s"})</span>
                  </p>
                )}

                <p className="mb-4 flex items-center gap-2 text-sm">
                  {outOfStock ? (
                    <span className="text-red-600">● Out of stock</span>
                  ) : (
                    <span className="text-green-600">● In stock</span>
                  )}
                </p>

                {product.variants && product.variants.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-slate-700 mb-2">Color</p>
                    <ColorSwatchSelector
                      variants={product.variants}
                      selectedVariantId={selectedVariantId}
                      onSelect={setSelectedVariantId}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <div className="flex items-center rounded-[var(--radius-card)] border border-slate-200/70 bg-white overflow-hidden">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      className="p-2 hover:bg-slate-100 text-slate-700"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      value={qty}
                      onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                      min={1}
                      className="w-16 text-center border-x border-slate-200/70 py-2 text-slate-900"
                    />
                    <button
                      onClick={() => setQty(qty + 1)}
                      className="p-2 hover:bg-slate-100 text-slate-700"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    onClick={handleAddToCart}
                    disabled={adding}
                    className={buttonClasses({ variant: "primary", size: "md" })}
                  >
                    {adding ? "Adding..." : "Add to Cart"}
                  </button>
                  {addError && (
                    <p className="text-sm text-red-600" role="alert">
                      {addError}
                    </p>
                  )}
                  {product.is_subscription && isAuthenticated && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!product || subscribing) return;
                        setSubscribing(true);
                        try {
                          await createSubscription(product.id, qty);
                          window.location.href = "/account/subscriptions";
                        } catch (e) {
                          console.error(e);
                        }
                        setSubscribing(false);
                      }}
                      disabled={subscribing}
                      className={buttonClasses({ variant: "secondary", size: "md" })}
                    >
                      {subscribing ? "Subscribing…" : "Subscribe"}
                    </button>
                  )}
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

            {/* Reviews */}
            <div className="mt-12 border-t border-slate-200/70 pt-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-4">Reviews</h2>
              {reviewsLoading ? (
                <p className="text-slate-500 text-sm">Loading reviews…</p>
              ) : reviews.length === 0 && !isAuthenticated ? (
                <p className="text-slate-500 text-sm">No reviews yet.</p>
              ) : (
                <ul className="space-y-4 mb-8">
                  {reviews.map((r) => (
                    <li key={r.id} className="border-b border-slate-100 pb-4 last:border-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="flex">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star
                              key={i}
                              size={14}
                              className={r.rating >= i ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                            />
                          ))}
                        </span>
                        <span className="text-sm font-medium text-slate-700">{r.user_display}</span>
                        <span className="text-xs text-slate-400">
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {r.title && <p className="font-medium text-slate-800 text-sm">{r.title}</p>}
                      {r.body && <p className="text-slate-600 text-sm">{r.body}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {isAuthenticated && (
                <div className="bg-slate-50 rounded-lg border border-slate-200/70 p-4">
                  {reviewSubmitted ? (
                    <p className="text-sm text-green-700">Thank you! Your review has been submitted for moderation.</p>
                  ) : (
                    <form onSubmit={handleSubmitReview} className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Rating</label>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setReviewForm((f) => ({ ...f, rating: i }))}
                              className="p-1"
                            >
                              <Star
                                size={24}
                                className={reviewForm.rating >= i ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Title (optional)</label>
                        <input
                          type="text"
                          value={reviewForm.title}
                          onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                          className="w-full max-w-md rounded border border-slate-200 px-3 py-2 text-sm"
                          maxLength={200}
                          placeholder="Summary of your experience"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Review (optional)</label>
                        <textarea
                          value={reviewForm.body}
                          onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                          className="w-full max-w-md rounded border border-slate-200 px-3 py-2 text-sm min-h-[80px]"
                          maxLength={2000}
                          placeholder="Tell others what you think"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={reviewSubmitting}
                        className={buttonClasses({ variant: "secondary", size: "sm" })}
                      >
                        {reviewSubmitting ? "Submitting…" : "Submit review"}
                      </button>
                    </form>
                  )}
                </div>
              )}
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
