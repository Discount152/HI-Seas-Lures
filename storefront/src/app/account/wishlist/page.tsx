"use client";

import Link from "next/link";
import { useWishlistContext } from "@/contexts/WishlistContext";
import ProductCard from "@/components/ProductCard";
import AccountShell from "@/components/account/AccountShell";
import AccountPanel from "@/components/account/AccountPanel";
import { useAccountGate } from "@/components/account/useAccountGate";
import { useAccountProfile } from "@/components/account/useAccountProfile";
import { buttonClasses } from "@/components/ui";
import { Heart } from "lucide-react";

export default function WishlistPage() {
  const { isAuthenticated, authLoading, user } = useAccountGate();
  const profile = useAccountProfile(isAuthenticated);
  const wishlist = useWishlistContext();

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center surface-wash">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
      </div>
    );
  }

  const products = wishlist?.products ?? [];
  const loading = wishlist?.loading ?? true;

  return (
    <AccountShell
      active="wishlist"
      profile={profile}
      email={user?.email}
      loading={loading}
      counts={{ wishlist: products.length }}
      blockTitle="Wishlist"
      blockSubtitle="Products you saved for later."
    >
      {products.length === 0 ? (
        <AccountPanel title="Your wishlist">
          <div className="py-6 text-center">
            <Heart size={48} className="mx-auto mb-4 text-slate-300" />
            <p className="mb-2 text-lg font-semibold text-slate-900">Your wishlist is empty</p>
            <p className="mb-6 text-sm text-slate-600">
              Save products you like by clicking the heart on any product.
            </p>
            <Link href="/shop" className={buttonClasses({ variant: "primary", size: "md" })}>
              Browse shop
            </Link>
          </div>
        </AccountPanel>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {products.length} item{products.length !== 1 ? "s" : ""} saved
          </p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </AccountShell>
  );
}
