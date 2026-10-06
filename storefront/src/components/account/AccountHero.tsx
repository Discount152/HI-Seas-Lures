"use client";

import PageHeroBand from "@/components/layout/PageHeroBand";
import type { ProfileData } from "@/lib/api";

type Props = {
  profile: ProfileData | null;
};

export default function AccountHero({ profile }: Props) {
  const name = profile?.shipping_name?.trim();
  const title = name || "Your account";

  return (
    <PageHeroBand
      eyebrow="Your account"
      title={title}
      subtitle="Your orders, saved rigs, and details — all in one place."
      slot="shop_hero"
      imageClassName="object-[center_45%]"
    />
  );
}
