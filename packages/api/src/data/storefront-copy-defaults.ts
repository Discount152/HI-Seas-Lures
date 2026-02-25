/**
 * Default storefront copy. Keys: {area}.{section}.{field}.
 * Merged with DB overrides in API.
 */
const DEFAULT_STOREFRONT_COPY: Record<string, string> = {
  "home.hero.headline": "Command the depths with relentless action.",
  "home.hero.subhead":
    "Tournament-grade soft plastics engineered to trigger strikes in pressured water. Designed in Hawaiʻi.",
  "home.hero.primary_cta": "Shop Lures",
  "home.hero.secondary_cta_builder": "Start the Builder",
  "home.hero.secondary_cta_limited": "Explore Limited Drops",
  "home.value_section.eyebrow": "Developed off the Kona coast",
  "home.value_section.heading": "Designed to trigger decisive strikes.",
  "home.value_section.body":
    "Every HI Seas lure is tank-tested, scent-loaded, and field-proven before it ships. From resin colorways to hook channels, we obsess over details that convert curious follows into committed takes.",
  "home.value_section.bullets":
    "Ultra-responsive tail action that stays lively in cold water\nReinforced plastic formula built for repeated strikes\nProven colorways tuned for Benelux predators",
  "home.value_section.cta": "Explore our process",
  "home.newsletter.eyebrow": "Drop alerts",
  "home.newsletter.heading": "Be first in line when colors drop.",
  "home.newsletter.body":
    "Limited runs disappear fast. Join the crew for early access, restock alerts, and behind-the-scenes testing sessions.",
  "home.newsletter.placeholder": "Enter your email",
  "home.newsletter.button": "Subscribe",
  "home.newsletter.disclaimer": "No Spam, except in our musubis.",
  "home.top_sellers.eyebrow": "Top sellers",
  "home.top_sellers.heading": "Proven fish-catchers for northern waters",
  "home.top_sellers.body":
    "These patterns lead the pack for perch, zander, and pike. Each bait ships tuned, scented, and ready to hunt.",
  "home.top_sellers.cta": "View full catalog",
  "home.highlights.new_arrivals.title": "New Arrivals",
  "home.highlights.new_arrivals.description": "Fresh pours from the last seven days.",
  "home.highlights.new_arrivals.button": "Shop Now",
  "home.highlights.limited_drops.title": "Limited Drops",
  "home.highlights.limited_drops.description": "One-off colorways and seasonal collabs.",
  "home.highlights.limited_drops.button": "Sign up for alerts",
  "home.highlights.best_sellers.title": "Best Sellers",
  "home.highlights.best_sellers.description": "Top performers from the past two weeks.",
  "home.highlights.modal.title": "Get limited drop alerts",
  "home.highlights.modal.body":
    "Leave your details and we'll notify you as soon as fresh colors go live.",
  "home.highlights.modal.email_label": "Email",
  "home.highlights.modal.phone_label": "Phone number",
  "home.highlights.modal.submit": "Save my spot",
  "home.highlights.modal.close": "Close",
  "home.trust.free_shipping.title": "FREE SHIPPING OVER $50",
  "home.trust.free_shipping.description":
    "Complimentary shipping anywhere in the U.S. when your cart tops $50.",
  "home.trust.free_shipping.alt": "Delivery truck icon",
  "home.trust.secure.title": "SECURE CHECKOUT",
  "home.trust.secure.description":
    "256-bit encryption and PCI compliant gateways keep every payment protected.",
  "home.trust.secure.alt": "Secure checkout badge icon",
  "home.trust.satisfaction.title": "SATISFACTION GUARANTEED",
  "home.trust.satisfaction.description":
    "Soft plastics designed and tested in Hawaiian waters, and proven to perform for anglers at every level.",
  "home.trust.satisfaction.alt": "Fishing hook icon",
  "home.trust.returns.title": "30-DAY RETURNS",
  "home.trust.returns.description":
    "Decided you want to try something different? Send it back within 30 days, no hassles.",
  "home.trust.returns.alt": "Calendar icon",
  "home.product.fallback_description": "High performance soft plastic bait.",
  "home.product.limited_badge": "Limited",
  "home.product.view": "View",
  "home.product.add": "Add",
  "home.product.adding": "Adding…",
  "home.newsletter.success_message": "You're on the list. We'll be in touch.",
  "home.newsletter.error_message": "Something went wrong. Try again.",
};

const FOOTER_DEFAULTS: Record<string, string> = {
  "footer.tagline":
    "Premium soft plastics for cold-water predators. Hawaiʻi-developed, Netherlands-proven.",
  "footer.shop_title": "Shop",
  "footer.shop_all_lures": "All Lures",
  "footer.shop_categories": "Categories",
  "footer.shop_limited": "Limited Drops",
  "footer.shop_bundles": "Bundles",
  "footer.company_title": "Company",
  "footer.company_about": "About",
  "footer.company_stories": "Stories",
  "footer.company_contact": "Contact",
  "footer.support_title": "Support",
  "footer.support_shipping": "Shipping",
  "footer.support_returns": "Returns",
  "footer.support_faq": "FAQ",
  "footer.copyright": "© {year} HI Seas Lures.",
  "footer.privacy": "Privacy",
  "footer.terms": "Terms",
  "footer.support": "Support",
};

const LOCALE_NL: Record<string, string> = {
  "home.hero.headline": "Beheers de diepte met meedogenloze actie.",
  "home.hero.subhead":
    "Tournament-grade soft plastics ontworpen om aan te slaan in onder druk staand water. Ontworpen in Hawaiʻi.",
  "home.hero.primary_cta": "Shop Kunstaas",
  "home.hero.secondary_cta_builder": "Start de Builder",
  "home.hero.secondary_cta_limited": "Ontdek Limited Drops",
  "home.value_section.eyebrow": "Ontwikkeld aan de Kona-kust",
  "home.value_section.heading": "Ontworpen voor beslissende aanbeten.",
  "home.value_section.body":
    "Elke HI Seas lure wordt getanktest, geur-geladen en in het veld bewezen voordat hij verzonden wordt.",
  "home.top_sellers.eyebrow": "Bestverkocht",
  "home.top_sellers.heading": "Bewezen vangsten voor noordelijke wateren",
  "footer.tagline":
    "Premium soft plastics voor koudwater-roofvissen. Ontwikkeld in Hawaiʻi, bewezen in Nederland.",
  "home.product.view": "Bekijken",
  "home.product.add": "Toevoegen",
  "home.product.adding": "Toevoegen…",
};

export function getAllDefaults(locale = "en"): Record<string, string> {
  const out = { ...DEFAULT_STOREFRONT_COPY, ...FOOTER_DEFAULTS };
  if (locale === "nl") {
    Object.assign(out, LOCALE_NL);
  }
  return out;
}
