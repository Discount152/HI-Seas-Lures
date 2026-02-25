/**
 * Site image slots — keys used in R2 and DB; labels for backoffice UI.
 * Add or remove slots here to control which site images can be managed.
 */
export const SITE_IMAGE_SLOTS = [
  { key: "hero_banner", label: "Home hero banner", description: "Homepage hero (hero-banner.png)" },
  { key: "shop_hero", label: "Shop hero", description: "Shop, category, search, blog, account pages" },
  { key: "builder_hero", label: "Builder hero", description: "Bait Builder page hero" },
  { key: "logo", label: "Site logo", description: "Navbar logo" },
  { key: "contact_hero", label: "Contact hero", description: "Contact page hero" },
  { key: "about_hero", label: "About hero", description: "About page hero" },
  { key: "value_section_banner", label: "Value section banner", description: "Homepage value section" },
  { key: "trustbar_free_shipping", label: "Trust bar: Free shipping", description: "Trust bar icon" },
  { key: "trustbar_secure_checkout", label: "Trust bar: Secure checkout", description: "Trust bar icon" },
  { key: "trustbar_satisfaction", label: "Trust bar: Satisfaction", description: "Trust bar icon" },
  { key: "trustbar_returns", label: "Trust bar: Returns", description: "Trust bar icon" },
] as const;

export type SiteImageSlotKey = (typeof SITE_IMAGE_SLOTS)[number]["key"];

export const SITE_IMAGE_SLOT_KEYS: SiteImageSlotKey[] = SITE_IMAGE_SLOTS.map((s) => s.key);
