"use client";

import ShopPLP from "@/features/shop/ShopPLP";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "./constants";

export default function ShopPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="All Baits"
        subtitle="Shop the full range"
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <ShopPLP preset="default" />
      </Container>
    </div>
  );
}
