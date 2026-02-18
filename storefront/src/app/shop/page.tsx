"use client";

import ShopPLP from "@/features/shop/ShopPLP";
import Container from "@/components/ui/Container";

export default function ShopPage() {
  return (
    <Container className="py-8">
      <ShopPLP preset="default" />
    </Container>
  );
}
