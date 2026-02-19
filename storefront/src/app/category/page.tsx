"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Category } from "@/lib/api";
import { fetchCategories } from "@/lib/api";

export default function CategoryIndexPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories()
      .then((data) => setCategories(data.categories))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold mb-6">Categories</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className="card rounded-2xl p-6 hover:translate-y-[-2px] transition block"
          >
            <h2 className="text-lg font-semibold">{cat.name}</h2>
            <p className="muted text-sm mt-1">Browse {cat.name.toLowerCase()} products</p>
          </Link>
        ))}
      </div>
    </>
  );
}
