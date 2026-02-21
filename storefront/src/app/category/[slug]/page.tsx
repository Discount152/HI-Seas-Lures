"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import type { Product, Category } from "@/lib/api";
import { fetchCategory } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";

export default function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchCategory(slug)
      .then((data) => {
        setCategory(data.category);
        setProducts(data.products);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug]);

  // Loading: standard error/loading layout
  if (loading) {
    return (
      <PageStateWithHero title="Categories" subtitle="Loading…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  // Not found: standard error layout
  if (!category) {
    return (
      <PageStateWithHero title="Categories">
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Category not found</h2>
          <p className="text-slate-600 mb-6 max-w-md">
            This category may have been removed or the link is incorrect.
          </p>
          <Link href="/category" className={buttonClasses({ variant: "secondary", size: "md" })}>
            View all categories
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={category.name}
        subtitle={`Browse ${category.name.toLowerCase()} products`}
        imageSrc="/images/shop-hero.png"
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Categories", href: "/category" },
                { label: category.name },
              ]}
            />

            {products.length === 0 ? (
              <p className="text-slate-600 text-center py-20">No products in this category yet.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </>
      </Container>
    </div>
  );
}
