"use client";

import { useEffect, useState } from "react";
import type { HomeData } from "@/lib/api";
import { fetchHome } from "@/lib/api";
import {
  FeaturedProducts,
  Hero,
  HighlightsRow,
  Newsletter,
  TrustBar,
  ValueSection,
  YouMayLike,
} from "@/features/home";

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHome()
      .then((home) => {
        setData(home);
        setError(null);
      })
      .catch((err) => {
        console.error(err);
        setError("We couldn’t load featured products. Please try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <Hero />
      <HighlightsRow
        newArrivals={data?.highlights_new ?? []}
        limitedDrops={data?.highlights_limited ?? []}
        bestSellers={data?.highlights_best_sellers ?? []}
      />
      <TrustBar />
      {loading ? (
        <section className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-3xl bg-slate-200/60 animate-pulse"
              />
            ))}
          </div>
        </section>
      ) : data ? (
        data && <FeaturedProducts products={data.featured} />
      ) : (
        <section className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600 shadow-sm">
            {error ??
              "No products are available at the moment. Please check back soon."}
          </div>
        </section>
      )}
      <YouMayLike />
      <ValueSection />
      <Newsletter />
    </div>
  );
}
