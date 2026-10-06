"use client";

import type { HomeData } from "@/lib/api";
import { Bebas_Neue, Inter } from "next/font/google";
import EditorialHeader from "@/features/home/editorial/EditorialHeader";
import EditorialFooter from "@/features/home/editorial/EditorialFooter";
import EditorialHome from "@/features/home/editorial/EditorialHome";
import "@/features/home/home-ref.css";
import "@/features/home/home-redesign.css";

const redesignDisplay = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-redesign-display",
  display: "swap",
});

const redesignSans = Inter({
  subsets: ["latin"],
  variable: "--font-redesign-sans",
  display: "swap",
});

type Props = {
  initialHomeData: HomeData;
};

/** Client shell for the editorial homepage. Home data is resolved on the server. */
export default function HomePageClient({ initialHomeData }: Props) {
  return (
    <div
      className={`storefront-home-ref hs-redesign ${redesignDisplay.variable} ${redesignSans.variable}`}
    >
      <EditorialHeader />
      <EditorialHome data={initialHomeData} />
      <EditorialFooter />
    </div>
  );
}
