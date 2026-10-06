"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import ShopPLP from "@/features/shop/ShopPLP";
import ShopShapeCards from "@/features/shop/ShopShapeCards";
import FeaturedBaitsRow from "@/features/shop/FeaturedBaitsRow";
import ShopDiscoveryBand from "@/features/shop/ShopDiscoveryBand";

function ShopLandingContent() {
  const searchParams = useSearchParams();
  const shape = searchParams.get("shape")?.trim() || "";
  const showDiscovery =
    !searchParams.get("water_type") &&
    !searchParams.get("species") &&
    !searchParams.get("depth_current") &&
    !searchParams.get("page");
  const showFeatured = showDiscovery;

  return (
    <>
      {showDiscovery && <ShopDiscoveryBand />}
      <ShopShapeCards activeShape={shape} />
      {showFeatured && <FeaturedBaitsRow />}
      <ShopPLP preset="default" />
    </>
  );
}

export default function ShopPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="All Baits"
        subtitle="Soft plastics for every bite"
        slot="shop_hero"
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
          <ShopLandingContent />
        </Suspense>
      </Container>
    </div>
  );
}
