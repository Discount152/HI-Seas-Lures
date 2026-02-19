"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import { useCart } from "@/hooks/useCart";
import { buttonClasses, Button, Card, Container, Section } from "@/components/ui";

type Props = {
  products: Product[];
};

export default function FeaturedProducts({ products }: Props) {
  const topProducts = products?.slice(0, 3) ?? [];

  return (
    <Section tone="light" size="dense">
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
              Top sellers
            </p>
            <h2 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
              Proven fish-catchers for northern waters
            </h2>
            <p className="text-sm text-slate-600 sm:text-base">
              These patterns lead the pack for perch, zander, and pike. Each bait
              ships tuned, scented, and ready to hunt.
            </p>
          </div>
          <Link
            href="/shop"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            View full catalog
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {topProducts.length > 0 ? (
            topProducts.map((product) => (
              <ProductHighlightCard key={product.id} product={product} />
            ))
          ) : (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-slate-50/50 px-6 py-12 text-center text-sm text-slate-600">
              No featured products right now.{" "}
              <Link href="/shop" className="font-medium text-slate-900 hover:underline">
                Browse the full catalog
              </Link>
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}

function ProductHighlightCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);

  async function handleAddToCart() {
    try {
      setAdding(true);
      await addToCart(product.id, 1);
    } finally {
      setAdding(false);
    }
  }

  return (
    <Card
      tone="light"
      shadow="soft"
      hoverLift
      className="group h-full transition-shadow duration-200 hover:shadow-[var(--shadow-float)]"
    >
      <div className="relative overflow-hidden rounded-t-3xl p-3">
        <img
          src={djangoMediaUrl(product.image_url)}
          alt={product.name}
          className="h-56 w-full object-cover rounded-lg transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {product.is_limited_drop && (
          <span className="absolute left-4 top-4 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold uppercase text-white shadow-lg">
            Limited
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4 px-6 py-6">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900 line-clamp-2">
            {product.name}
          </h3>
          <p className="text-sm text-slate-500 line-clamp-3">
            {product.description || "High performance soft plastic bait."}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-4">
          <span className="text-lg font-semibold text-slate-900">
            {product.price_formatted}
          </span>
          <div className="flex gap-2">
            <Link
              href={`/products/${product.slug}`}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              View
            </Link>
            <Button
              onClick={handleAddToCart}
              disabled={adding}
              variant="primary"
              size="sm"
            >
              {adding ? "Adding…" : "Add"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
