"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/api";
import { fetchProducts } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Container from "@/components/ui/Container";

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
    <Container className="py-8">
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">All Products</h1>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
        </div>
      ) : products.length === 0 ? (
        <p className="text-slate-500 text-center py-20">No products available yet.</p>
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
