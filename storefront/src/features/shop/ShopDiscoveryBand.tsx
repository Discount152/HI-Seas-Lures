"use client";

import Link from "next/link";
import { useCopy } from "@/hooks/useCopy";
import { Card } from "@/components/ui";

type DiscoveryTile = {
  label: string;
  body: string;
  href: string;
};

export default function ShopDiscoveryBand() {
  const lureFinderLabel = useCopy("shop.discovery.lure_finder_label", "Lure Finder");
  const lureFinderBody = useCopy(
    "shop.discovery.lure_finder_body",
    "Match baits to your target and conditions."
  );
  const lureFinderUrl = useCopy("shop.discovery.lure_finder_url", "/lure-finder");

  const categoriesLabel = useCopy("shop.discovery.categories_label", "Categories");
  const categoriesBody = useCopy(
    "shop.discovery.categories_body",
    "Browse by product category."
  );
  const categoriesUrl = useCopy("shop.discovery.categories_url", "/category");

  const bestSellersLabel = useCopy("shop.discovery.best_sellers_label", "Best Sellers");
  const bestSellersBody = useCopy(
    "shop.discovery.best_sellers_body",
    "Top performers from the last 14 days."
  );
  const bestSellersUrl = useCopy("shop.discovery.best_sellers_url", "/shop/best-sellers");

  const tiles: DiscoveryTile[] = [
    { label: lureFinderLabel, body: lureFinderBody, href: lureFinderUrl },
    { label: categoriesLabel, body: categoriesBody, href: categoriesUrl },
    { label: bestSellersLabel, body: bestSellersBody, href: bestSellersUrl },
  ];

  return (
    <section className="mb-10" aria-label="Shop discovery">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            href={tile.href}
            className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 rounded-[var(--radius-card)]"
          >
            <Card tone="light" shadow="soft" hoverLift className="h-full p-5">
              <div className="text-sm font-semibold text-slate-900">{tile.label}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{tile.body}</p>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
