"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Category } from "@/lib/api";
import { fetchCategories } from "@/lib/api";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "@/app/shop/constants";

export default function CategoryIndexPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories()
      .then((data) => setCategories(data.categories))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Categories"
        subtitle="Browse by category"
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-semibold text-slate-900 mb-6">Categories</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="block rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-float)] hover:translate-y-[-2px] transition"
                >
                  <h3 className="text-lg font-semibold text-slate-900">{cat.name}</h3>
                  <p className="text-slate-500 text-sm mt-1">Browse {cat.name.toLowerCase()} products</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </Container>
    </div>
  );
}
