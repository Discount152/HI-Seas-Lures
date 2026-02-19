"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Product, PaginatedResponse } from "@/lib/api";
import { fetchLimitedDrops } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";

export default function LimitedDropsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" /></div>}>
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
    <>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Limited Drops</h1>
          <p className="muted text-sm mt-1">Exclusive releases, available while they last.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="muted">Sort:</span>
          <Link
            href="/limited?sort=newest"
            className={sort === "newest" ? "text-white font-medium" : "muted hover:text-white"}
          >
            Newest
          </Link>
          <span className="muted">|</span>
          <Link
            href="/limited?sort=oldest"
            className={sort === "oldest" ? "text-white font-medium" : "muted hover:text-white"}
          >
            Oldest
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
        </div>
      ) : !data || data.results.length === 0 ? (
        <p className="muted text-center py-20">No limited drops available right now.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.results.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {/* Pagination */}
          {data.num_pages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {data.has_previous && (
                <Link
                  href={`/limited?sort=${sort}&page=${data.page - 1}`}
                  className="px-4 py-2 border border-white/20 rounded hover:bg-white/10"
                >
                  Previous
                </Link>
              )}
              <span className="px-4 py-2 muted">
                Page {data.page} of {data.num_pages}
              </span>
              {data.has_next && (
                <Link
                  href={`/limited?sort=${sort}&page=${data.page + 1}`}
                  className="px-4 py-2 border border-white/20 rounded hover:bg-white/10"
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
