"""
Default storefront copy. Keys: {area}.{section}.{field}.
API merges these with DB overrides; only overrides are stored in DB.
"""

# Home — Hero, Value section, Newsletter (P0)
DEFAULT_STOREFRONT_COPY = {
    # Hero
    "home.hero.headline": "Command the depths with relentless action.",
    "home.hero.subhead": "Tournament-grade soft plastics engineered to trigger strikes in pressured water. Designed in Hawaiʻi.",
    "home.hero.primary_cta": "Shop Lures",
    "home.hero.secondary_cta_builder": "Start the Builder",
    "home.hero.secondary_cta_limited": "Explore Limited Drops",
    # Value section
    "home.value_section.eyebrow": "Developed off the Kona coast",
    "home.value_section.heading": "Designed to trigger decisive strikes.",
    "home.value_section.body": "Every HI Seas lure is tank-tested, scent-loaded, and field-proven before it ships. From resin colorways to hook channels, we obsess over details that convert curious follows into committed takes.",
    "home.value_section.bullets": "Ultra-responsive tail action that stays lively in cold water\nReinforced plastic formula built for repeated strikes\nProven colorways tuned for Benelux predators",
    "home.value_section.cta": "Explore our process",
    # Newsletter
    "home.newsletter.eyebrow": "Drop alerts",
    "home.newsletter.heading": "Be first in line when colors drop.",
    "home.newsletter.body": "Limited runs disappear fast. Join the crew for early access, restock alerts, and behind-the-scenes testing sessions.",
    "home.newsletter.placeholder": "Enter your email",
    "home.newsletter.button": "Subscribe",
    "home.newsletter.disclaimer": "No Spam, except in our musubis.",
    # Top Sellers (home)
    "home.top_sellers.eyebrow": "Top sellers",
    "home.top_sellers.heading": "Proven fish-catchers for northern waters",
    "home.top_sellers.body": "These patterns lead the pack for perch, zander, and pike. Each bait ships tuned, scented, and ready to hunt.",
    "home.top_sellers.cta": "View full catalog",
}

# Footer & Nav (P1) — used by storefront Footer
FOOTER_DEFAULTS = {
    "footer.tagline": "Premium soft plastics for cold-water predators. Hawaiʻi-developed, Netherlands-proven.",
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
    "footer.copyright": "© {year} HI Seas Lures. Built with Django & Next.js.",
    "footer.privacy": "Privacy",
    "footer.terms": "Terms",
    "footer.support": "Support",
}

# Merge all defaults into one map for API
def get_all_defaults():
    from django.conf import settings
    out = dict(DEFAULT_STOREFRONT_COPY)
    out.update(FOOTER_DEFAULTS)
    return out
