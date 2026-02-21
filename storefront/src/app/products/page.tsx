"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/api";
import { fetchProducts } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";

export default function ProductListPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts()
      .then((data) => setProducts(data.results))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="All Products"
        subtitle="Soft plastics for every bite"
        imageSrc="/images/shop-hero.png"
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <h2 className="text-xl font-semibold text-slate-900 mb-6">All Products</h2>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        ) : products.length === 0 ? (
          <p className="text-slate-600 text-center py-20">No products available yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
