"use client";

import ShopPLP from "@/features/shop/ShopPLP";
import Container from "@/components/ui/Container";

export default function NewArrivalsPage() {
  return (
    <Container className="py-8">
      <ShopPLP preset="new_arrivals" />
    </Container>
  );
}
