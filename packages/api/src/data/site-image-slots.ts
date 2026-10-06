/**
 * Site image slots — keys used in R2 and DB; labels for backoffice UI.
 * Add or remove slots here to control which site images can be managed.
 */
export const SITE_IMAGE_SLOTS = [
  { key: "hero_banner", label: "Home hero banner", description: "Homepage hero (hero-banner.png)" },
  { key: "shop_hero", label: "Shop hero", description: "Shop, category, search, blog, account pages" },
  { key: "categories_hero", label: "Categories hero", description: "Categories and category detail pages" },
  { key: "builder_hero", label: "Lure Finder hero", description: "Lure Finder page hero" },
  { key: "logo", label: "Site logo", description: "Header and footer logo (footer uses footer_logo when set)" },
  { key: "footer_logo", label: "Footer logo", description: "Optional footer-only logo; falls back to site logo" },
  { key: "og_image", label: "Social share image", description: "Default image for shared links" },
  { key: "contact_hero", label: "Contact hero", description: "Contact page hero" },
  { key: "help_hero", label: "Help hero", description: "Help and support page hero" },
  { key: "about_hero", label: "About hero", description: "About page hero" },
  { key: "value_section_banner", label: "Value section banner", description: "Homepage value section" },
  { key: "craft_story", label: "Home: craft story", description: "Homepage craft story image" },
  { key: "field_tested", label: "Home: field-tested", description: "Homepage field-tested image" },
  { key: "current_pour_feature", label: "Home: current pour feature", description: "Current Pour feature card fallback image" },
  { key: "current_pour_mini_1", label: "Home: current pour mini 1", description: "Current Pour mini card 1 fallback image" },
  { key: "current_pour_mini_2", label: "Home: current pour mini 2", description: "Current Pour mini card 2 fallback image" },
  { key: "latest_pour_1", label: "Home: latest pour 1", description: "Latest Pour rail card 1 fallback image" },
  { key: "latest_pour_2", label: "Home: latest pour 2", description: "Latest Pour rail card 2 fallback image" },
  { key: "latest_pour_3", label: "Home: latest pour 3", description: "Latest Pour rail card 3 fallback image" },
  { key: "latest_pour_4", label: "Home: latest pour 4", description: "Latest Pour rail card 4 fallback image" },
  { key: "trustbar_free_shipping", label: "Trust bar: Free shipping", description: "Trust bar icon" },
  { key: "trustbar_secure_checkout", label: "Trust bar: Secure checkout", description: "Trust bar icon" },
  { key: "trustbar_satisfaction", label: "Trust bar: Satisfaction", description: "Trust bar icon" },
  { key: "trustbar_returns", label: "Trust bar: Returns", description: "Trust bar icon" },
] as const;

export type SiteImageSlotKey = (typeof SITE_IMAGE_SLOTS)[number]["key"];

export const SITE_IMAGE_SLOT_KEYS: SiteImageSlotKey[] = SITE_IMAGE_SLOTS.map((s) => s.key);
