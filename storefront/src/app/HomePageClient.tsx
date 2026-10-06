"use client";

import type { HomeData } from "@/lib/api";
import EditorialHeader from "@/features/home/editorial/EditorialHeader";
import EditorialFooter from "@/features/home/editorial/EditorialFooter";
import EditorialHome from "@/features/home/editorial/EditorialHome";
import "@/features/home/home-ref.css";

type Props = {
  initialHomeData: HomeData;
};

/** Client shell for the editorial homepage. Home data is resolved on the server. */
export default function HomePageClient({ initialHomeData }: Props) {
  return (
    <div className="storefront-home-ref">
      <EditorialHeader />
      <EditorialHome data={initialHomeData} />
      <EditorialFooter />
    </div>
  );
}
