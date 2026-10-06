"use client";

import { useState, useEffect } from "react";
import type { Product } from "@/lib/api";
import BundleProductCard from "./BundleProductCard";
import AddBundleButton from "./AddBundleButton";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";

const LURE_FINDER_HOME = "/lure-finder";

/** Same surface as builder well, without top margin (panel already has padding) */
const RESULTS_WELL =
  "rounded-[var(--radius-card)] bg-slate-100/80 ring-1 ring-slate-200/70 p-6";

type Props = {
  products: Product[];
};

export default function BundleResultsPage({ products }: Props) {
  const eyebrow = useCopy("builder.hero.eyebrow", "Lure Finder");
  const title = useCopy("builder.results.title", "Custom bundle for you");
  const subtitle = useCopy("builder.results.subtitle", "Based on your selections");
  const breadcrumbLabel = useCopy("builder.results.breadcrumb_label", "Lure Finder");
  const bundleLabel = useCopy("builder.results.breadcrumb_bundle", "Your bundle");

  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number | null>>({});

  useEffect(() => {
    const initialQuantities: Record<number, number> = {};
    const initialVariants: Record<number, number | null> = {};

    products.forEach((product) => {
      initialQuantities[product.id] = 1;
      if (product.variants && product.variants.length > 0) {
        const defaultVariant =
          product.variants.find((v) => v.is_default) || product.variants[0];
        initialVariants[product.id] = defaultVariant.id;
      } else {
        initialVariants[product.id] = null;
      }
    });

    setQuantities(initialQuantities);
    setSelectedVariants(initialVariants);
  }, [products]);

  const handleQuantityChange = (productId: number, quantity: number) => {
    setQuantities((prev) => ({ ...prev, [productId]: quantity }));
  };

  const handleVariantChange = (productId: number, variantId: number) => {
    setSelectedVariants((prev) => ({ ...prev, [productId]: variantId }));
  };

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        slot="builder_hero"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: breadcrumbLabel, href: LURE_FINDER_HOME },
            { label: bundleLabel },
          ]}
        />
        <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-float)] md:p-8">
          <div className={RESULTS_WELL}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <BundleProductCard
                  key={product.id}
                  product={product}
                  quantity={quantities[product.id] || 0}
                  selectedVariantId={selectedVariants[product.id] || null}
                  onQuantityChange={(qty) => handleQuantityChange(product.id, qty)}
                  onVariantChange={(variantId) =>
                    handleVariantChange(product.id, variantId)
                  }
                />
              ))}
            </div>
          </div>

          <AddBundleButton products={products} quantities={quantities} />
        </div>
      </Container>
    </div>
  );
}
