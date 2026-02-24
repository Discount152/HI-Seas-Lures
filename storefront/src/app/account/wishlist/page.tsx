"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useWishlistContext } from "@/contexts/WishlistContext";
import ProductCard from "@/components/ProductCard";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { buttonClasses, Container } from "@/components/ui";
import { Heart } from "lucide-react";

const WISHLIST_HERO_IMAGE = "/images/shop-hero.png";

export default function WishlistPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const wishlist = useWishlistContext();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push("/account/login");
      return;
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading) {
    return (
      <PageStateWithHero title="Wishlist" subtitle="Loading…">
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  const products = wishlist?.products ?? [];
  const loading = wishlist?.loading ?? true;

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Wishlist"
        subtitle="Products you saved for later"
        imageSrc={WISHLIST_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <nav className="mb-6">
          <Link href="/account/profile" className="text-slate-600 hover:text-slate-900 transition-colors">
            ← Back to profile
          </Link>
        </nav>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-12 shadow-[var(--shadow-soft)] text-center">
            <Heart size={48} className="mx-auto text-slate-300 mb-4" />
            <h2 className="text-xl font-semibold text-slate-900 mb-2">Your wishlist is empty</h2>
            <p className="text-slate-600 mb-6">Save products you like by clicking the heart on any product.</p>
            <Link href="/shop" className={buttonClasses({ variant: "primary", size: "md" })}>
              Browse shop
            </Link>
          </div>
        ) : (
          <>
            <p className="text-slate-600 mb-6">{products.length} item{products.length !== 1 ? "s" : ""} saved</p>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        )}
      </Container>
    </div>
  );
}
