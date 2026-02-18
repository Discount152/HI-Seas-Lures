"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { HomeData, Product } from "@/lib/api";
import {
  fetchBestSellers,
  fetchLimitedDropsList,
  fetchNewArrivals,
} from "@/lib/api";
import { buttonClasses, Button, Card, Container } from "@/components/ui";
import ProductImageRotator, {
  ROTATOR_AUTOPLAY_MS,
} from "./ProductImageRotator";

type Props = {
  home: HomeData | null;
};

function last7DaysFromFeatured(featured: Product[]): Product[] {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  return featured
    .filter((p) => new Date(p.created_at) >= sevenDaysAgo)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, 5);
}

export default function HighlightsRow({ home }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [limitedDrops, setLimitedDrops] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);

  useEffect(() => {
    async function load() {
      const [arrivals, limited, best] = await Promise.all([
        fetchNewArrivals(),
        fetchLimitedDropsList(),
        fetchBestSellers(),
      ]);

      setNewArrivals(
        arrivals ?? (home ? last7DaysFromFeatured(home.featured) : [])
      );
      setLimitedDrops(
        limited ??
          (home?.limited_drop_product ? [home.limited_drop_product] : [])
      );
      setBestSellers(
        best ?? (home ? home.featured.slice(0, 10) : [])
      );
    }
    load();
  }, [home]);

  return (
    <>
      <section className="border-t border-slate-200/70 bg-slate-50 py-16">
        <Container className="px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <HighlightCard
              title="New Arrivals"
              description="Fresh pours from the last seven days."
              products={newArrivals}
              maxItems={5}
              mode="ordered"
              buttonHref="/shop/new"
              buttonLabel="Shop Now"
            />
            <HighlightCard
              title="Limited Drops"
              description="One-off colorways and seasonal collabs."
              products={limitedDrops}
              maxItems={5}
              mode="random-on-mount"
              linkTo="/limited"
              onButtonClick={() => setShowModal(true)}
              buttonLabel="Sign up for alerts"
            />
            <HighlightCard
              title="Best Sellers"
              description="Top performers from the past two weeks."
              products={bestSellers}
              maxItems={10}
              mode="ordered"
              buttonHref="/shop/best-sellers"
              buttonLabel="See Top 10"
            />
          </div>
        </Container>
      </section>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h3 className="text-xl font-semibold text-slate-900">
            Get limited drop alerts
          </h3>
          <p className="text-sm text-slate-600">
            Leave your details and we&apos;ll notify you as soon as fresh colors
            go live.
          </p>
          <form className="mt-6 space-y-4">
            <div className="space-y-1 text-left">
              <label
                htmlFor="limited-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="limited-email"
                type="email"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
            <div className="space-y-1 text-left">
              <label
                htmlFor="limited-phone"
                className="block text-sm font-medium text-slate-700"
              >
                Phone number
              </label>
              <input
                id="limited-phone"
                type="tel"
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full">
              Save my spot
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}

function HighlightCard({
  title,
  description,
  products,
  maxItems,
  mode,
  linkTo,
  buttonHref,
  buttonLabel,
  onButtonClick,
}: {
  title: string;
  description: string;
  products: Product[];
  maxItems: number;
  mode: "ordered" | "random-on-mount";
  linkTo?: string;
  buttonHref?: string;
  buttonLabel: string;
  onButtonClick?: () => void;
}) {
  return (
    <Card
      tone="light"
      shadow="soft"
      className="flex h-full flex-col overflow-hidden"
    >
      <ProductImageRotator
        products={products}
        maxItems={maxItems}
        autoplayMs={ROTATOR_AUTOPLAY_MS}
        mode={mode}
        linkTo={linkTo}
      />
      <div className="flex flex-1 flex-col gap-4 px-6 py-6">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
        <div className="mt-auto">
          {buttonHref ? (
            <Link
              href={buttonHref}
              className={buttonClasses({ variant: "primary", size: "mdTight", className: "block w-full" })}
            >
              {buttonLabel}
            </Link>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="mdTight"
              className="w-full"
              onClick={onButtonClick}
            >
              {buttonLabel}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function Modal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <Card tone="light" shadow="soft" className="w-full max-w-md p-6">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-slate-500 hover:text-slate-800"
          >
            Close
          </button>
        </div>
        <div className="space-y-4">{children}</div>
      </Card>
    </div>
  );
}
