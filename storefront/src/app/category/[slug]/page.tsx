"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import type { Product, Category } from "@/lib/api";
import { fetchCategory } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "@/app/shop/constants";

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

  const heroTitle = category?.name ?? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const heroSubtitle = category ? "Browse products" : loading ? "Loading…" : "Category";

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={heroTitle}
        subtitle={heroSubtitle}
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
          </div>
        ) : !category ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">Category not found</h2>
            <Link href="/category" className="text-slate-500 hover:text-slate-900 underline">
              View all categories
            </Link>
          </div>
        ) : (
          <>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Categories", href: "/category" },
                { label: category.name },
              ]}
            />

            <h2 className="text-2xl font-semibold text-slate-900 mb-6">{category.name}</h2>

            {products.length === 0 ? (
              <p className="text-slate-500 text-center py-20">No products in this category yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
