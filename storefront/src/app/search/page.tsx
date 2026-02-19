"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import type { Product } from "@/lib/api";
import { fetchSearch } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "@/app/shop/constants";

export default function SearchPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Search"
        subtitle="Find your next lure"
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
          <SearchContent />
        </Suspense>
      </Container>
    </div>
  );
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    fetchSearch(query)
      .then((data) => {
        if (data.exact_match && data.redirect_slug && data.results.length === 1) {
          router.push(`/products/${data.redirect_slug}`);
          return;
        }
        setResults(data.results);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [query, router]);

  return (
    <>
      {query && (
        <p className="text-slate-500 text-sm mb-6">
          Showing results for &ldquo;{query}&rdquo;
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
        </div>
      ) : !query ? (
        <p className="text-slate-500 text-center py-20">Enter a search term to find products.</p>
      ) : results.length === 0 ? (
        <p className="text-slate-500 text-center py-20">No products found for &ldquo;{query}&rdquo;.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}
