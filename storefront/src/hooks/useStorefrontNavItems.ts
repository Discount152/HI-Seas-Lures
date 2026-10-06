"use client";

import { useCopy } from "@/hooks/useCopy";

export type StorefrontNavItem = {
  label: string;
  href: string;
};

/**
 * Canonical storefront primary nav — shared by editorial homepage header
 * and global navbar. Order: Shop, Latest Pour, Limited Drops, About,
 * Stories, Support.
 */
export function useStorefrontNavItems(): StorefrontNavItem[] {
  const navShop = useCopy("nav.shop", "Shop");
  const navShopUrl = useCopy("nav.shop_url", "/shop");
  const navLatest = useCopy("nav.latest_pour", "Latest Pour");
  const navLatestUrl = useCopy("nav.latest_pour_url", "/shop/new");
  const navLimited = useCopy("nav.limited_drops", "Limited Drops");
  const navLimitedUrl = useCopy("nav.limited_url", "/limited");
  const navAbout = useCopy("nav.about", "About");
  const navAboutUrl = useCopy("nav.about_url", "/about");
  const navStories = useCopy("nav.stories", "Stories");
  const navStoriesUrl = useCopy("nav.stories_url", "/stories");
  const navSupport = useCopy("nav.help", "Support");
  const navSupportUrl = useCopy("nav.help_url", "/support");

  return [
    { label: navShop, href: navShopUrl },
    { label: navLatest, href: navLatestUrl },
    { label: navLimited, href: navLimitedUrl },
    { label: navAbout, href: navAboutUrl },
    { label: navStories, href: navStoriesUrl },
    { label: navSupport, href: navSupportUrl },
  ];
}
