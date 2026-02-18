"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import type { Product, Category } from "@/lib/api";
import { fetchCategory } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Container from "@/components/ui/Container";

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-semibold text-slate-900 mb-4">Category not found</h1>
        <Link href="/category" className="text-slate-500 hover:text-slate-900 underline">
          View all categories
        </Link>
      </div>
    );
  }

  return (
    <Container className="py-8">
      <nav className="text-sm text-slate-500 mb-6">
        <Link href="/" className="hover:text-slate-900">Home</Link>
        {" \u2192 "}
        <Link href="/category" className="hover:text-slate-900">Categories</Link>
        {" \u2192 "}
        <span className="text-slate-900">{category.name}</span>
      </nav>

      <h1 className="text-2xl font-semibold text-slate-900 mb-6">{category.name}</h1>

      {products.length === 0 ? (
        <p className="text-slate-500 text-center py-20">No products in this category yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </Container>
  );
}
