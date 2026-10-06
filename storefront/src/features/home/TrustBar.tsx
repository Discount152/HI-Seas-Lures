"use client";

import { Check, Lock, RotateCcw, Truck } from "lucide-react";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

const ICONS = [Truck, Lock, Check, RotateCcw];

export default function TrustBar() {
  const { getSiteImageUrl } = useSiteImages();
  const items = [
    {
      title: useCopy("home.trust.free_shipping.title", "Free shipping $75+"),
      description: useCopy("home.trust.free_shipping.description", "On all US orders"),
      image: getSiteImageUrl("trustbar_free_shipping"),
    },
    {
      title: useCopy("home.trust.secure.title", "Secure checkout"),
      description: useCopy("home.trust.secure.description", "256-bit encryption"),
      image: getSiteImageUrl("trustbar_secure_checkout"),
    },
    {
      title: useCopy("home.trust.satisfaction.title", "Satisfaction guarantee"),
      description: useCopy("home.trust.satisfaction.description", "Love it or return it"),
      image: getSiteImageUrl("trustbar_satisfaction"),
    },
    {
      title: useCopy("home.trust.returns.title", "30-day returns"),
      description: useCopy("home.trust.returns.description", "No-hassle"),
      image: getSiteImageUrl("trustbar_returns"),
    },
  ];

  return (
    <section className="border-b border-[var(--line)] bg-white">
      <div className="grid grid-cols-1 divide-y divide-[var(--line)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        {items.map((item, index) => {
          const Icon = ICONS[index];
          return (
            <div key={item.title} className="flex items-center justify-center gap-4 px-6 py-5 text-left">
              {item.image ? (
                <img src={item.image} alt="" className="h-6 w-6 object-contain" loading="lazy" />
              ) : (
                <Icon className="h-5 w-5 shrink-0 text-[var(--teal-ink)]" strokeWidth={1.8} />
              )}
              <div>
                <div className="text-sm font-bold text-[var(--ink)]">{item.title}</div>
                <div className="text-xs font-medium text-[var(--muted)]">{item.description}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
