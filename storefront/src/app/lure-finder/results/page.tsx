"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BundleResultsPage from "@/features/builder/results/BundleResultsPage";
import { fetchBuilderResults } from "@/lib/api";
import type { Product, PaginatedResponse } from "@/lib/api";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";

const LURE_FINDER_HOME = "/lure-finder";

function BundleResultsContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const eyebrow = useCopy("builder.hero.eyebrow", "Lure Finder");
  const loadingTitle = useCopy("builder.results.loading_title", "Loading your results");
  const loadingSubtitle = useCopy("builder.results.loading_subtitle", "Finding the best baits for you");
  const errorTitle = useCopy("builder.results.error_title", "Something went wrong");
  const emptyTitle = useCopy("builder.results.empty_title", "No products match your selections");
  const emptyBody = useCopy(
    "builder.results.empty_body",
    "Try adjusting your criteria to see more products."
  );
  const backCta = useCopy("builder.results.back_cta", "Back to Lure Finder");

  useEffect(() => {
    const waterType = searchParams.get("water_type");
    const species = searchParams.get("species")?.split(",").filter(Boolean) || [];
    const depthCurrent =
      searchParams.get("depth_current")?.split(",").filter(Boolean) || [];

    if (!waterType) {
      setError("Missing water_type parameter");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    fetchBuilderResults({
      water_type: waterType,
      species,
      depth_current: depthCurrent,
    })
      .then(setData)
      .catch((err) => {
        console.error(err);
        setError("Failed to load products. Please try again.");
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  if (loading) {
    return (
      <PageStateWithHero eyebrow={eyebrow} title={loadingTitle} subtitle={loadingSubtitle}>
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  if (error) {
    return (
      <PageStateWithHero eyebrow={eyebrow} title="Results">
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">{errorTitle}</h2>
          <p className="text-slate-600 mb-6 max-w-md">{error}</p>
          <Link href={LURE_FINDER_HOME} className={buttonClasses({ variant: "secondary", size: "md" })}>
            {backCta}
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  if (!data || data.results.length === 0) {
    return (
      <PageStateWithHero eyebrow={eyebrow} title={emptyTitle}>
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <p className="text-slate-600 mb-6 max-w-md">{emptyBody}</p>
          <Link href={LURE_FINDER_HOME} className={buttonClasses({ variant: "secondary", size: "md" })}>
            {backCta}
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  return <BundleResultsPage products={data.results} />;
}

export default function LureFinderResultsRoute() {
  const eyebrow = useCopy("builder.hero.eyebrow", "Lure Finder");
  const loadingTitle = useCopy("builder.results.loading_title", "Loading your results");
  const loadingSubtitle = useCopy("builder.results.loading_subtitle", "Finding the best baits for you");

  return (
    <Suspense
      fallback={
        <PageStateWithHero eyebrow={eyebrow} title={loadingTitle} subtitle={loadingSubtitle}>
          <div className="flex min-h-[60vh] flex-col items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        </PageStateWithHero>
      }
    >
      <BundleResultsContent />
    </Suspense>
  );
}
