"use client";

import Link from "next/link";
import { useCopy } from "@/hooks/useCopy";
import { FooterBrandMark } from "@/components/brand/FooterBrandMark";

function renderMultiline(text: string) {
  const parts = text.split("\n");
  return parts.map((line, i) => (
    <span key={i}>
      {line}
      {i < parts.length - 1 ? <br /> : null}
    </span>
  ));
}

/**
 * Canonical storefront footer — single source of truth used on every route
 * (homepage + non-home). Editorial visual direction: deep ink/navy ground,
 * warm muted typography, configurable logo, structured link columns, a
 * hairline divider above a restrained legal row. No newsletter, no image
 * background, no hardcoded logo.
 */
export default function StorefrontFooter() {
  const year = new Date().getFullYear();

  const origin = useCopy("footer.origin", "Made on Oahu.\nFinished at the bench.");
  const tagline = useCopy(
    "footer.tagline",
    "Small-run lures shaped by hand, checked at the bench, and tested on the water."
  );

  const shopTitle = useCopy("footer.shop_title", "Shop");
  const shopAll = useCopy("footer.shop_all_lures", "All Lures");
  const shopAllUrl = useCopy("footer.shop_all_lures_url", "/shop");
  const shopLatest = useCopy("footer.shop_new_drops", "Latest Pour");
  const shopLatestUrl = useCopy("footer.shop_new_drops_url", "/shop/new");
  const shopLimited = useCopy("footer.shop_limited", "Limited Drops");
  const shopLimitedUrl = useCopy("footer.shop_limited_url", "/limited");
  const shopBundles = useCopy("footer.shop_bundles", "Bundles");
  const shopBundlesUrl = useCopy("footer.shop_bundles_url", "/bundles");
  const shopLureFinder = useCopy("footer.shop_lure_finder", "Lure Finder");
  const shopLureFinderUrl = useCopy("footer.shop_lure_finder_url", "/lure-finder");

  const brandTitle = useCopy("footer.company_title", "The Brand");
  const brandAbout = useCopy("footer.company_about", "About");
  const brandAboutUrl = useCopy("footer.company_about_url", "/about");
  const brandStories = useCopy("footer.company_stories", "Stories");
  const brandStoriesUrl = useCopy("footer.company_stories_url", "/stories");

  const supportTitle = useCopy("footer.support_title", "Support");
  const supportShipping = useCopy("footer.support_shipping", "Shipping");
  const supportShippingUrl = useCopy("footer.support_shipping_url", "/support#shipping");
  const supportReturns = useCopy("footer.support_returns", "Returns");
  const supportReturnsUrl = useCopy("footer.support_returns_url", "/support#returns");
  const supportFaq = useCopy("footer.support_faq", "FAQ");
  const supportFaqUrl = useCopy("footer.support_faq_url", "/support#faq");
  const supportContact = useCopy("footer.support_contact", "Contact");
  const supportContactUrl = useCopy("footer.support_contact_url", "/contact");

  const copyrightTemplate = useCopy("footer.copyright", "\u00a9 {year} HI Seas Lures");
  const copyright = copyrightTemplate.replace("{year}", String(year));
  const madeNote = useCopy("footer.made_note", "Made on Oahu");
  const privacy = useCopy("footer.privacy", "Privacy");
  const privacyUrl = useCopy("footer.privacy_url", "/privacy");
  const terms = useCopy("footer.terms", "Terms");
  const termsUrl = useCopy("footer.terms_url", "/terms");

  const columns = [
    {
      title: shopTitle,
      links: [
        { label: shopAll, href: shopAllUrl },
        { label: shopLatest, href: shopLatestUrl },
        { label: shopLimited, href: shopLimitedUrl },
        { label: shopBundles, href: shopBundlesUrl },
        { label: shopLureFinder, href: shopLureFinderUrl },
      ],
    },
    {
      title: brandTitle,
      links: [
        { label: brandAbout, href: brandAboutUrl },
        { label: brandStories, href: brandStoriesUrl },
      ],
    },
    {
      title: supportTitle,
      links: [
        { label: supportShipping, href: supportShippingUrl },
        { label: supportReturns, href: supportReturnsUrl },
        { label: supportFaq, href: supportFaqUrl },
        { label: supportContact, href: supportContactUrl },
      ],
    },
  ];

  return (
    <footer className="border-t border-[#f3ede2]/10 bg-[var(--sea-950)] text-[#f3ede2]/[0.72]">
      <div className="mx-auto max-w-7xl px-6 pb-[clamp(28px,2vw,36px)] pt-[clamp(56px,3.5vw,84px)] lg:px-8">
        <div className="grid gap-x-[clamp(36px,3vw,56px)] gap-y-10 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="sm:col-span-2 md:col-span-1">
            <FooterBrandMark variant="global" />
            <div className="mt-5 font-semibold leading-snug text-white">{renderMultiline(origin)}</div>
            <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-[#f3ede2]/[0.55]">{tagline}</p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h5 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#f3ede2]/50">{col.title}</h5>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={`${col.title}-${link.label}`}>
                    <Link
                      className="text-sm text-[#f3ede2]/[0.72] transition-colors hover:text-white"
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-[clamp(36px,4vw,56px)] flex flex-col gap-3 border-t border-[#f3ede2]/10 pt-6 text-xs text-[#f3ede2]/[0.5] sm:flex-row sm:items-center sm:justify-between">
          <span>
            {copyright} <span aria-hidden>&middot;</span> {madeNote}
          </span>
          <span className="flex gap-4">
            <Link className="transition-colors hover:text-white" href={privacyUrl}>
              {privacy}
            </Link>
            <Link className="transition-colors hover:text-white" href={termsUrl}>
              {terms}
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
