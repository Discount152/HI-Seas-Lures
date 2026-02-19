"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import BundleResultsPage from "@/features/builder/results/BundleResultsPage";
import { fetchBuilderResults } from "@/lib/api";
import type { Product, PaginatedResponse } from "@/lib/api";
import { buttonClasses, Container } from "@/components/ui";

function BundleResultsContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-20">
          <div className="flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        </Container>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-12 pb-12">
          <div className="text-center">
            <h1 className="text-2xl font-semibold mb-4 text-slate-900">Error</h1>
            <p className="text-slate-600 mb-6">{error}</p>
            <a href="/builder" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Back to Builder
            </a>
          </div>
        </Container>
      </div>
    );
  }

  if (!data || data.results.length === 0) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-12 pb-12">
          <div className="text-center">
            <h1 className="text-2xl font-semibold mb-4 text-slate-900">
              No products match your selections
            </h1>
            <p className="text-slate-600 mb-6">
              Try adjusting your criteria to see more products.
            </p>
            <a
              href="/builder"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              Back to Builder
            </a>
          </div>
        </Container>
      </div>
    );
  }

  return <BundleResultsPage products={data.results} />;
}

export default function BuilderResultsRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen surface-wash text-slate-900">
          <Container className="py-20">
            <div className="flex items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
            </div>
          </Container>
        </div>
      }
    >
      <BundleResultsContent />
    </Suspense>
  );
}
