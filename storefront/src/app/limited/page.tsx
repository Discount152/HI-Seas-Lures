"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Product, PaginatedResponse } from "@/lib/api";
import { fetchLimitedDrops } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";
import Container from "@/components/ui/Container";

export default function LimitedDropsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
        </div>
      }
    >
      <LimitedContent />
    </Suspense>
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
    <Container className="py-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Limited Drops</h1>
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
        <p className="text-slate-500 text-center py-20">No limited drops available right now.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.results.map((p) => (
              <ProductCard key={p.id} product={p} />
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
    </Container>
  );
}
