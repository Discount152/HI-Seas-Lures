"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Product, PaginatedResponse } from "@/lib/api";
import { fetchLimitedDrops } from "@/lib/api";
import LimitedProductCard from "@/components/LimitedProductCard";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";
import Link from "next/link";

export default function LimitedDropsPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Limited Drops"
        subtitle="Exclusive releases, available while they last"
        imageSrc="/images/shop-hero.png"
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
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
          <h2 className="text-xl font-semibold text-slate-900">Limited Drops</h2>
          <p className="text-slate-600 text-sm mt-1">Exclusive releases, available while they last.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">Sort:</span>
          <Link
            href="/limited?sort=newest"
            className={sort === "newest" ? "text-slate-900 font-medium" : "text-slate-600 hover:text-slate-900"}
          >
            Newest
          </Link>
          <span className="text-slate-400">|</span>
          <Link
            href="/limited?sort=oldest"
            className={sort === "oldest" ? "text-slate-900 font-medium" : "text-slate-600 hover:text-slate-900"}
          >
            Oldest
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      ) : !data || data.results.length === 0 ? (
        <p className="text-slate-600 text-center py-20">No limited drops available right now.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {data.results.map((p) => (
              <LimitedProductCard key={p.id} product={p} />
            ))}
          </div>

          {data.num_pages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {data.has_previous && (
                <Link
                  href={`/limited?sort=${sort}&page=${data.page - 1}`}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Previous
                </Link>
              )}
              <span className="flex items-center px-4 text-sm text-slate-600">
                Page {data.page} of {data.num_pages}
              </span>
              {data.has_next && (
                <Link
                  href={`/limited?sort=${sort}&page=${data.page + 1}`}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
