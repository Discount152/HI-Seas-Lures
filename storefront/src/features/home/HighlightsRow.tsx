"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/api";
import FormattedCopy from "@/components/FormattedCopy";
import { useCopy } from "@/hooks/useCopy";
import ProductImageRotator, { ROTATOR_AUTOPLAY_MS } from "./ProductImageRotator";

type Highlight = {
  title: string;
  description: string;
  href: string;
  buttonLabel: string;
  buttonHref?: string;
  onButtonClick?: () => void;
  products: Product[];
};

type HighlightsRowProps = {
  newArrivals: Product[];
  limitedDrops: Product[];
  bestSellers: Product[];
};

export default function HighlightsRow({
  newArrivals,
  limitedDrops,
  bestSellers,
}: HighlightsRowProps) {
  const [showModal, setShowModal] = useState(false);
  const newArrivalsTitle = useCopy("home.highlights.new_arrivals.title", "New Arrivals");
  const newArrivalsDescription = useCopy("home.highlights.new_arrivals.description", "Fresh pours from the last seven days.");
  const newArrivalsButton = useCopy("home.highlights.new_arrivals.button", "Shop Now");
  const limitedDropsTitle = useCopy("home.highlights.limited_drops.title", "Limited Drops");
  const limitedDropsDescription = useCopy("home.highlights.limited_drops.description", "One-off colorways and seasonal collabs.");
  const limitedDropsButton = useCopy("home.highlights.limited_drops.button", "Sign up for alerts");
  const bestSellersTitle = useCopy("home.highlights.best_sellers.title", "Best Sellers");
  const bestSellersDescription = useCopy("home.highlights.best_sellers.description", "Top performers from the past two weeks.");
  const bestSellersButton = useCopy("home.highlights.best_sellers.button", "See Top 10");

  const highlights: Highlight[] = [
    {
      title: newArrivalsTitle,
      description: newArrivalsDescription,
      href: "/shop/new",
      buttonLabel: newArrivalsButton,
      buttonHref: "/shop/new",
      products: newArrivals,
    },
    {
      title: limitedDropsTitle,
      description: limitedDropsDescription,
      href: "/limited",
      buttonLabel: limitedDropsButton,
      onButtonClick: () => setShowModal(true),
      products: limitedDrops,
    },
    {
      title: bestSellersTitle,
      description: bestSellersDescription,
      href: "/shop/best-sellers",
      buttonLabel: bestSellersButton,
      buttonHref: "/shop/best-sellers",
      products: bestSellers,
    },
  ];

  return (
    <>
      <section className="bg-white">
        <div className="w-full px-6 py-16">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((item) => (
              <HighlightCard
                key={item.title}
                highlight={item}
                onPrimaryAction={item.onButtonClick}
              />
            ))}
          </div>
        </div>
      </section>

      {showModal && (
        <HighlightsModal onClose={() => setShowModal(false)} />
      )}
    </>
  );
}

function HighlightCard({
  highlight,
  onPrimaryAction,
}: {
  highlight: Highlight;
  onPrimaryAction?: () => void;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-white/40 bg-slate-100 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.45)]">
      <div className="pt-3 px-3">
        <ProductImageRotator
          products={highlight.products}
          maxItems={4}
          autoplayMs={ROTATOR_AUTOPLAY_MS}
          mode="random-on-mount"
          linkTo={highlight.href}
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 px-6 py-6">
        <div className="space-y-2">
          <Link href={highlight.href}>
            <h3 className="text-lg font-semibold text-slate-900 hover:text-slate-700 transition-colors">
              {highlight.title}
            </h3>
          </Link>
          <FormattedCopy content={highlight.description} className="text-sm text-slate-600" />
        </div>
        <div className="mt-auto">
          {highlight.buttonHref ? (
            <Link
              href={highlight.buttonHref}
              className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              {highlight.buttonLabel}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              {highlight.buttonLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function HighlightsModal({ onClose }: { onClose: () => void }) {
  const title = useCopy("home.highlights.modal.title", "Get limited drop alerts");
  const body = useCopy("home.highlights.modal.body", "Leave your details and we'll notify you as soon as fresh colors go live.");
  const emailLabel = useCopy("home.highlights.modal.email_label", "Email");
  const phoneLabel = useCopy("home.highlights.modal.phone_label", "Phone number");
  const submitLabel = useCopy("home.highlights.modal.submit", "Save my spot");
  const closeLabel = useCopy("home.highlights.modal.close", "Close");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-slate-500 hover:text-slate-800"
          >
            {closeLabel}
          </button>
        </div>
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
          <FormattedCopy content={body} className="text-sm text-slate-600" />
          <form className="mt-6 space-y-4">
            <div className="space-y-1 text-left">
              <label htmlFor="limited-email" className="block text-sm font-medium text-slate-700">
                {emailLabel}
              </label>
              <input
                id="limited-email"
                type="email"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
            <div className="space-y-1 text-left">
              <label htmlFor="limited-phone" className="block text-sm font-medium text-slate-700">
                {phoneLabel}
              </label>
              <input
                id="limited-phone"
                type="tel"
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              {submitLabel}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
