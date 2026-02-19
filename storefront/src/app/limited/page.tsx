"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Product, PaginatedResponse } from "@/lib/api";
import { fetchLimitedDrops } from "@/lib/api";
import LimitedProductCard from "@/components/LimitedProductCard";
import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "@/app/shop/constants";

export default function LimitedDropsPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Limited Drops"
        subtitle="Exclusive small batch colors. Once they're gone, they're gone."
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
            </div>
          }
        >
          <LimitedContent />
        </Suspense>
      </Container>
    </div>
  );
}

function LimitedContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<(PaginatedResponse<Product> & { sort: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  const sort = searchParams.get("sort") || "newest";
  const page = searchParams.get("page") || "1";

  useEffect(() => {
    setLoading(true);
    fetchLimitedDrops({ sort, page })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sort, page]);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Limited Drops</h2>
          <p className="text-slate-500 text-sm mt-1">Exclusive releases, available while they last.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">Sort:</span>
          <Link
            href="/limited?sort=newest"
            className={sort === "newest" ? "text-slate-900 font-medium" : "text-slate-500 hover:text-slate-900"}
          >
            Newest
          </Link>
          <span className="text-slate-300">|</span>
          <Link
            href="/limited?sort=oldest"
            className={sort === "oldest" ? "text-slate-900 font-medium" : "text-slate-500 hover:text-slate-900"}
          >
            Oldest
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
        </div>
      ) : !data || data.results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <h2 className="text-2xl font-semibold text-slate-900">No Limited Drops Live</h2>
          <p className="text-slate-500 mt-2 max-w-md">
            Join the newsletter to be notified when the next drop goes live.
          </p>
          <Link
            href="/shop"
            className="mt-6 rounded-full border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Back to Shop
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {data.results.map((p) => (
              <LimitedProductCard key={p.id} product={p} />
            ))}
          </div>

          {data.num_pages > 1 && (
            <nav className="flex justify-center gap-2 mt-8" aria-label="Pagination">
              {data.has_previous && (
                <Link
                  href={`/limited?sort=${sort}&page=${data.page - 1}`}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Previous
                </Link>
              )}
              <span className="text-slate-500 flex items-center px-4 py-2 text-sm">
                Page {data.page} of {data.num_pages}
              </span>
              {data.has_next && (
                <Link
                  href={`/limited?sort=${sort}&page=${data.page + 1}`}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
