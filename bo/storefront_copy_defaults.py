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
    # Highlights row (New Arrivals, Limited Drops, Best Sellers)
    "home.highlights.new_arrivals.title": "New Arrivals",
    "home.highlights.new_arrivals.description": "Fresh pours from the last seven days.",
    "home.highlights.new_arrivals.button": "Shop Now",
    "home.highlights.limited_drops.title": "Limited Drops",
    "home.highlights.limited_drops.description": "One-off colorways and seasonal collabs.",
    "home.highlights.limited_drops.button": "Sign up for alerts",
    "home.highlights.best_sellers.title": "Best Sellers",
    "home.highlights.best_sellers.description": "Top performers from the past two weeks.",
    "home.highlights.best_sellers.button": "See Top 10",
    "home.highlights.modal.title": "Get limited drop alerts",
    "home.highlights.modal.body": "Leave your details and we'll notify you as soon as fresh colors go live.",
    "home.highlights.modal.email_label": "Email",
    "home.highlights.modal.phone_label": "Phone number",
    "home.highlights.modal.submit": "Save my spot",
    "home.highlights.modal.close": "Close",
    # Trust bar
    "home.trust.free_shipping.title": "FREE SHIPPING OVER $50",
    "home.trust.free_shipping.description": "Complimentary shipping anywhere in the U.S. when your cart tops $50.",
    "home.trust.free_shipping.alt": "Delivery truck icon",
    "home.trust.secure.title": "SECURE CHECKOUT",
    "home.trust.secure.description": "256-bit encryption and PCI compliant gateways keep every payment protected.",
    "home.trust.secure.alt": "Secure checkout badge icon",
    "home.trust.satisfaction.title": "SATISFACTION GUARANTEED",
    "home.trust.satisfaction.description": "Soft plastics designed and tested in Hawaiian waters, and proven to perform for anglers at every level.",
    "home.trust.satisfaction.alt": "Fishing hook icon",
    "home.trust.returns.title": "30-DAY RETURNS",
    "home.trust.returns.description": "Decided you want to try something different? Send it back within 30 days, no hassles.",
    "home.trust.returns.alt": "Calendar icon",
    # Product cards (Top sellers / highlights)
    "home.product.fallback_description": "High performance soft plastic bait.",
    "home.product.limited_badge": "Limited",
    "home.product.view": "View",
    "home.product.add": "Add",
    "home.product.adding": "Adding…",
    # Newsletter messages
    "home.newsletter.success_message": "You're on the list. We'll be in touch.",
    "home.newsletter.error_message": "Something went wrong. Try again.",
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

# Merge all defaults into one map for API. Phase 3: locale-aware (default "en"); add locale-specific dicts as needed.
def get_all_defaults(locale="en"):
    out = dict(DEFAULT_STOREFRONT_COPY)
    out.update(FOOTER_DEFAULTS)
    if locale != "en" and locale in LOCALE_DEFAULTS:
        out.update(LOCALE_DEFAULTS[locale])
    return out


# Optional locale overrides. When locale=nl, these override the English defaults so the language switcher changes visible text.
LOCALE_DEFAULTS = {
    "nl": {
        # Hero
        "home.hero.headline": "Beheers de diepte met meedogenloze actie.",
        "home.hero.subhead": "Tournament-grade soft plastics ontworpen om aan te slaan in onder druk staand water. Ontworpen in Hawaiʻi.",
        "home.hero.primary_cta": "Shop Kunstaas",
        "home.hero.secondary_cta_builder": "Start de Builder",
        "home.hero.secondary_cta_limited": "Ontdek Limited Drops",
        # Value section
        "home.value_section.eyebrow": "Ontwikkeld aan de Kona-kust",
        "home.value_section.heading": "Ontworpen voor beslissende aanbeten.",
        "home.value_section.body": "Elke HI Seas lure wordt getanktest, geur-geladen en in het veld bewezen voordat hij verzonden wordt. Van resin-kleuren tot haakkanalen: we zijn geobsedeerd door details die nieuwsgierige volgers in echte aanbeten veranderen.",
        "home.value_section.bullets": "Ultra-responsieve staartactie die levendig blijft in koud water\nVersterkte plasticformule voor herhaalde slagen\nBewezen kleuren afgestemd op Benelux-roofvissen",
        "home.value_section.cta": "Ontdek ons proces",
        # Newsletter
        "home.newsletter.eyebrow": "Drop-meldingen",
        "home.newsletter.heading": "Wees als eerste aan de beurt bij nieuwe kleuren.",
        "home.newsletter.body": "Limited runs zijn snel uitverkocht. Sluit je aan voor vroege toegang, restock-meldingen en behind-the-scenes testsessies.",
        "home.newsletter.placeholder": "Vul je e-mail in",
        "home.newsletter.button": "Inschrijven",
        "home.newsletter.disclaimer": "Geen spam, behalve in onze musubis.",
        # Top Sellers
        "home.top_sellers.eyebrow": "Bestverkocht",
        "home.top_sellers.heading": "Bewezen vangsten voor noordelijke wateren",
        "home.top_sellers.body": "Deze patronen leiden voor baars, snoekbaars en snoek. Elke bait wordt afgeleverd afgestemd, geur-geladen en klaar om te vissen.",
        "home.top_sellers.cta": "Bekijk volledige catalogus",
        # Footer
        "footer.tagline": "Premium soft plastics voor koudwater-roofvissen. Ontwikkeld in Hawaiʻi, bewezen in Nederland.",
        "footer.shop_title": "Shop",
        "footer.shop_all_lures": "Alle Kunstaas",
        "footer.shop_categories": "Categorieën",
        "footer.shop_limited": "Limited Drops",
        "footer.shop_bundles": "Bundels",
        "footer.company_title": "Bedrijf",
        "footer.company_about": "Over ons",
        "footer.company_stories": "Stories",
        "footer.company_contact": "Contact",
        "footer.support_title": "Support",
        "footer.support_shipping": "Verzending",
        "footer.support_returns": "Retourneren",
        "footer.support_faq": "FAQ",
        "footer.copyright": "© {year} HI Seas Lures. Gebouwd met Django & Next.js.",
        "footer.privacy": "Privacy",
        "footer.terms": "Algemene voorwaarden",
        "footer.support": "Support",
        # Personalization (You may like)
        "personalization.you_may_like.heading": "Misschien vind je dit ook leuk",
        "personalization.you_may_like.subheading": "Handgekozen voor jou",
        # Highlights row
        "home.highlights.new_arrivals.title": "Nieuw binnengekomen",
        "home.highlights.new_arrivals.description": "Verse gietingen van de afgelopen week.",
        "home.highlights.new_arrivals.button": "Shop nu",
        "home.highlights.limited_drops.title": "Limited Drops",
        "home.highlights.limited_drops.description": "Eenmalige kleuren en seizoenscollabs.",
        "home.highlights.limited_drops.button": "Meld je aan voor meldingen",
        "home.highlights.best_sellers.title": "Bestverkocht",
        "home.highlights.best_sellers.description": "Toppers van de afgelopen twee weken.",
        "home.highlights.best_sellers.button": "Bekijk top 10",
        "home.highlights.modal.title": "Ontvang limited drop-meldingen",
        "home.highlights.modal.body": "Laat je gegevens achter en we laten je weten zodra nieuwe kleuren live gaan.",
        "home.highlights.modal.email_label": "E-mail",
        "home.highlights.modal.phone_label": "Telefoonnummer",
        "home.highlights.modal.submit": "Reserveer mijn plek",
        "home.highlights.modal.close": "Sluiten",
        # Trust bar
        "home.trust.free_shipping.title": "GRATIS VERZENDING BOVEN €50",
        "home.trust.free_shipping.description": "Gratis verzending in de Benelux wanneer je bestelling boven €50 is.",
        "home.trust.free_shipping.alt": "Bestelwagen-icoon",
        "home.trust.secure.title": "VEILIG AFREKENEN",
        "home.trust.secure.description": "256-bits versleuteling en PCI-conforme betaaloplossingen beschermen elke betaling.",
        "home.trust.secure.alt": "Veilig betaal-icoon",
        "home.trust.satisfaction.title": "TEVREDENHEID GEGARANDEERD",
        "home.trust.satisfaction.description": "Soft plastics ontworpen en getest in Hawaïaanse wateren, bewezen voor vissers op elk niveau.",
        "home.trust.satisfaction.alt": "Vishaak-icoon",
        "home.trust.returns.title": "30 DAGEN RETOUR",
        "home.trust.returns.description": "Anders besloten? Stuur binnen 30 dagen retour, zonder gedoe.",
        "home.trust.returns.alt": "Kalender-icoon",
        # Product cards
        "home.product.fallback_description": "Krachtige soft plastic bait.",
        "home.product.limited_badge": "Limited",
        "home.product.view": "Bekijken",
        "home.product.add": "Toevoegen",
        "home.product.adding": "Toevoegen…",
        # Newsletter messages
        "home.newsletter.success_message": "Je staat op de lijst. We nemen contact op.",
        "home.newsletter.error_message": "Er ging iets mis. Probeer het opnieuw.",
    },
}
