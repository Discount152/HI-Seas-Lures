"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import type { Product } from "@/lib/api";
import { fetchSearch, fetchHome } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";

export default function SearchPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Search"
        subtitle="Find your next bait"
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
  const [suggestions, setSuggestions] = useState<Product[]>([]);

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

  useEffect(() => {
    if (query.trim() && results.length === 0 && !loading) {
      fetchHome()
        .then((home) => setSuggestions(home.highlights_best_sellers?.slice(0, 4) ?? []))
        .catch(() => setSuggestions([]));
    } else {
      setSuggestions([]);
    }
  }, [query, results.length, loading]);

  return (
    <>
      <h2 className="text-xl font-semibold text-slate-900 mb-2">Search</h2>
      {query && (
        <p className="text-slate-600 text-sm mb-6">
          Showing results for &ldquo;{query}&rdquo;
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      ) : !query ? (
        <p className="text-slate-600 text-center py-20">Enter a search term to find products.</p>
      ) : results.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 md:p-12 shadow-[var(--shadow-soft)] text-center">
          <p className="text-slate-700 mb-6">No products found for &ldquo;{query}&rdquo;.</p>
          <p className="text-slate-600 text-sm mb-6">Try browsing by category or check out popular items below.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/shop" className={buttonClasses({ variant: "primary", size: "md" })}>
              Browse shop
            </Link>
            <Link href="/category" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Categories
            </Link>
          </div>
          {suggestions.length > 0 && (
            <div className="mt-12 pt-8 border-t border-slate-200/70">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Popular products</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {suggestions.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}
