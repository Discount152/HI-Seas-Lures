"use client";

import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import ShopPLP from "@/features/shop/ShopPLP";
import { SHOP_HERO_IMAGE } from "./constants";

export default function ShopPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="All Baits"
        subtitle="Soft plastics for every bite"
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <ShopPLP preset="default" />
      </Container>
    </div>
  );
}
