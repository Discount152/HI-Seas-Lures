"use client";

import ShopPLP from "@/features/shop/ShopPLP";
import Container from "@/components/ui/Container";

export default function BestSellersPage() {
  return (
    <Container className="py-8">
      <ShopPLP preset="best_sellers_14d" />
    </Container>
  );
}
