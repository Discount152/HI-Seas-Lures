const items = [
  {
    title: "FREE SHIPPING OVER $50",
    description: "Complimentary shipping anywhere in the U.S. when your cart tops $50.",
    image: "/images/trustbar/free-shipping.png",
    alt: "Delivery truck icon",
  },
  {
    title: "SECURE CHECKOUT",
    description: "256-bit encryption and PCI compliant gateways keep every payment protected.",
    image: "/images/trustbar/secure-checkout.png",
    alt: "Secure checkout badge icon",
  },
  {
    title: "SATISFACTION GUARANTEED",
    description:
      "Soft plastics designed and tested in Hawaiian waters, and proven to perform for anglers at every level.",
    image: "/images/trustbar/satisfaction.png",
    alt: "Fishing hook icon",
  },
  {
    title: "30-DAY RETURNS",
    description:
      "Decided you want to try something different? Send it back within 30 days, no hassles.",
    image: "/images/trustbar/returns.png",
    alt: "Calendar icon",
  },
];

import { Section } from "@/components/ui";

export default function TrustBar() {
  return (
    <Section tone="darkAlt" size="compact" className="border-y border-slate-900/20">
      <div className="px-6">
        <div className="grid grid-cols-2 gap-8 text-center sm:grid-cols-4">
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
      </div>
    </Section>
  );
}
