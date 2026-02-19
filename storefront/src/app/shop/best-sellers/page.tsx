"use client";

import ShopPLP from "@/features/shop/ShopPLP";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "../constants";

export default function BestSellersPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Best Sellers"
        subtitle="Top performers"
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <ShopPLP preset="best_sellers_14d" />
      </Container>
    </div>
  );
}
