"use client";

import { Instagram, Facebook } from "lucide-react";
import Container from "@/components/ui/Container";
import { useCopy } from "@/hooks/useCopy";

const year = new Date().getFullYear();

export default function Footer() {
  const tagline = useCopy(
    "footer.tagline",
    "Premium soft plastics for cold-water predators. Hawaiʻi-developed, Netherlands-proven."
  );
  const shopTitle = useCopy("footer.shop_title", "Shop");
  const shopAllLures = useCopy("footer.shop_all_lures", "All Lures");
  const shopCategories = useCopy("footer.shop_categories", "Categories");
  const shopLimited = useCopy("footer.shop_limited", "Limited Drops");
  const shopBundles = useCopy("footer.shop_bundles", "Bundles");
  const companyTitle = useCopy("footer.company_title", "Company");
  const companyAbout = useCopy("footer.company_about", "About");
  const companyStories = useCopy("footer.company_stories", "Stories");
  const companyContact = useCopy("footer.company_contact", "Contact");
  const supportTitle = useCopy("footer.support_title", "Support");
  const supportShipping = useCopy("footer.support_shipping", "Shipping");
  const supportReturns = useCopy("footer.support_returns", "Returns");
  const supportFaq = useCopy("footer.support_faq", "FAQ");
  const copyrightTemplate = useCopy(
    "footer.copyright",
    "© {year} HI Seas Lures. Built with Django & Next.js."
  );
  const copyright = copyrightTemplate.replace("{year}", String(year));
  const privacy = useCopy("footer.privacy", "Privacy");
  const terms = useCopy("footer.terms", "Terms");
  const support = useCopy("footer.support", "Support");

  const sections = [
    {
      title: shopTitle,
      links: [
        { label: shopAllLures, href: "/shop" },
        { label: shopCategories, href: "/category" },
        { label: shopLimited, href: "/limited" },
        { label: shopBundles, href: "/bundles" },
      ],
    },
    {
      title: companyTitle,
      links: [
        { label: companyAbout, href: "/about" },
        { label: companyStories, href: "/stories" },
        { label: "Blog", href: "/blog" },
        { label: companyContact, href: "/contact" },
      ],
    },
    {
      title: supportTitle,
      links: [
        { label: supportShipping, href: "/support/shipping" },
        { label: supportReturns, href: "/support/returns" },
        { label: supportFaq, href: "/support/faq" },
      ],
    },
  ];

  return (
    <footer className="mt-24 bg-slate-950 text-white">
      <Container className="py-16 grid gap-12 md:grid-cols-[2fr_3fr]">
        <div className="space-y-5">
          <h2 className="text-2xl font-semibold">HI Seas Lures</h2>
          <p className="text-sm text-white/65 leading-relaxed max-w-sm">
            {tagline}
          </p>
          <div className="flex gap-4 text-white/70">
            <a
              href="https://instagram.com"
              aria-label="Instagram"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center transition hover:text-white"
            >
              <Instagram size={22} strokeWidth={1.5} />
            </a>
            <a
              href="https://facebook.com"
              aria-label="Facebook"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center transition hover:text-white"
            >
              <Facebook size={22} strokeWidth={1.5} />
            </a>
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {sections.map((section) => (
            <div key={section.title} className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-white/70">
                {section.title}
              </h3>
              <ul className="space-y-2 text-sm text-white/60">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="min-h-[44px] flex items-center transition hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-xs text-white/50">
            {copyright}
          </span>
          <div className="flex gap-4 text-xs text-white/50">
            <a href="/privacy" className="hover:text-white min-h-[44px] flex items-center">
              {privacy}
            </a>
            <a href="/terms" className="hover:text-white min-h-[44px] flex items-center">
              {terms}
            </a>
            <a href="/support" className="hover:text-white min-h-[44px] flex items-center">
              {support}
            </a>
          </div>
        </Container>
      </div>
    </footer>
  );
}
