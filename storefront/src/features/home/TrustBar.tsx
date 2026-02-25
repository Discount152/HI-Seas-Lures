"use client";

import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

export default function TrustBar() {
  const { getSiteImageUrl } = useSiteImages();
  const freeShippingTitle = useCopy("home.trust.free_shipping.title", "FREE SHIPPING OVER $50");
  const freeShippingDescription = useCopy("home.trust.free_shipping.description", "Complimentary shipping anywhere in the U.S. when your cart tops $50.");
  const freeShippingAlt = useCopy("home.trust.free_shipping.alt", "Delivery truck icon");
  const secureTitle = useCopy("home.trust.secure.title", "SECURE CHECKOUT");
  const secureDescription = useCopy("home.trust.secure.description", "256-bit encryption and PCI compliant gateways keep every payment protected.");
  const secureAlt = useCopy("home.trust.secure.alt", "Secure checkout badge icon");
  const satisfactionTitle = useCopy("home.trust.satisfaction.title", "SATISFACTION GUARANTEED");
  const satisfactionDescription = useCopy("home.trust.satisfaction.description", "Soft plastics designed and tested in Hawaiian waters, and proven to perform for anglers at every level.");
  const satisfactionAlt = useCopy("home.trust.satisfaction.alt", "Fishing hook icon");
  const returnsTitle = useCopy("home.trust.returns.title", "30-DAY RETURNS");
  const returnsDescription = useCopy("home.trust.returns.description", "Decided you want to try something different? Send it back within 30 days, no hassles.");
  const returnsAlt = useCopy("home.trust.returns.alt", "Calendar icon");

  const items = [
    { title: freeShippingTitle, description: freeShippingDescription, image: getSiteImageUrl("trustbar_free_shipping"), alt: freeShippingAlt },
    { title: secureTitle, description: secureDescription, image: getSiteImageUrl("trustbar_secure_checkout"), alt: secureAlt },
    { title: satisfactionTitle, description: satisfactionDescription, image: getSiteImageUrl("trustbar_satisfaction"), alt: satisfactionAlt },
    { title: returnsTitle, description: returnsDescription, image: getSiteImageUrl("trustbar_returns"), alt: returnsAlt },
  ];

  return (
    <section className="border-y border-slate-900/20 bg-slate-900 text-white">
      <div className="grid grid-cols-2 gap-8 px-6 py-10 text-center sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.title} className="flex flex-col items-center gap-4 text-slate-100">
            <img
              src={item.image}
              alt={item.alt}
              className="h-14 w-auto object-contain"
              loading="lazy"
            />
            <div className="space-y-2">
              <div className="text-sm font-semibold uppercase tracking-[0.2em] text-white">
                {item.title}
              </div>
              <p className="text-xs leading-relaxed text-slate-200/80">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
