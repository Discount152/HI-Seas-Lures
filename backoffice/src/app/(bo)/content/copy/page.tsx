"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Upload, Trash2, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getStorefrontCopy, patchStorefrontCopy, getEasterCopy, patchEasterCopy, getEasterSplash, patchEasterSplash } from "@/lib/content";
import { getSiteImagesList, uploadSiteImage, deleteSiteImage, patchSiteImagePosition } from "@/lib/site-images";
import { storefrontBaseUrl } from "@/lib/urls";
import { usePermissions } from "@/hooks/usePermissions";

const EASTER_SPLASH_IMAGE_SLOT = "easter_splash";

const OBJECT_POSITION_PRESETS: { value: string; label: string }[] = [
  { value: "center 50%", label: "Center" },
  { value: "center 40%", label: "Center (slightly up)" },
  { value: "center 30%", label: "Upper third" },
  { value: "center top", label: "Top" },
  { value: "center bottom", label: "Bottom" },
  { value: "center 60%", label: "Center (slightly down)" },
  { value: "left center", label: "Left" },
  { value: "right center", label: "Right" },
  { value: "left top", label: "Top left" },
  { value: "right top", label: "Top right" },
  { value: "left bottom", label: "Bottom left" },
  { value: "right bottom", label: "Bottom right" },
  { value: "__custom__", label: "Custom…" },
];
const DEFAULT_OBJECT_POSITION = "center 50%";
function isPresetValue(value: string): boolean {
  return OBJECT_POSITION_PRESETS.some((p) => p.value !== "__custom__" && p.value === value);
}

type FieldDef = { key: string; label: string; multiline?: boolean; full?: boolean };
type SectionDef = {
  id: string;
  title: string;
  viewPath?: string;
  fields: FieldDef[];
  imageSlot?: string;
  imageSlots?: string[];
};

const AREAS = [
  { id: "home", label: "Home" },
  { id: "footer", label: "Footer & Nav" },
  { id: "shop", label: "Shop" },
  { id: "cart", label: "Cart & Checkout" },
  { id: "builder", label: "Lure Finder" },
  { id: "account", label: "Account" },
  { id: "global", label: "Global" },
  { id: "about", label: "About Us" },
  { id: "contact", label: "Contact" },
  { id: "support", label: "Support" },
  { id: "easter", label: "Easter" },
] as const;

const TRUST_BAR_SLOT_LABELS: Record<string, string> = {
  trustbar_free_shipping: "Free shipping",
  trustbar_secure_checkout: "Secure checkout",
  trustbar_satisfaction: "Satisfaction",
  trustbar_returns: "Returns",
};

const BUILDER_OPTION_SLOT_LABELS: Record<string, string> = {
  builder_water_fresh: "Fresh water",
  builder_water_salt: "Salt water",
  builder_species_pike: "Pike",
  builder_species_zander: "Zander",
  builder_species_perch: "Perch",
  builder_species_catfish: "Catfish",
  builder_species_carp: "Carp",
  builder_species_bream: "Bream",
  builder_species_rainbow_trout: "Rainbow Trout",
  builder_species_brown_trout: "Brown Trout",
  builder_species_seabass: "Seabass",
  builder_species_mackerel: "Mackerel",
  builder_species_cod: "Cod",
  builder_species_flatfish: "Flatfish",
  builder_species_mullet: "Mullet",
  builder_species_sea_trout: "Sea trout",
  builder_depth_shallow_slow: "Shallow/slow",
  builder_depth_mid_steady: "Mid/steady",
  builder_depth_deep_fast: "Deep/fast",
};

const AREA_SECTIONS: Record<string, SectionDef[]> = {
  home: [
    {
      id: "hero",
      title: "Hero",
      viewPath: "/",
      fields: [
        { key: "home.hero.eyebrow", label: "Eyebrow" },
        { key: "home.hero.headline", label: "Main headline", full: true },
        { key: "home.hero.subhead", label: "Subhead", multiline: true },
        { key: "home.hero.primary_cta", label: "Primary button text" },
        { key: "home.hero.primary_cta_url", label: "Primary button URL" },
        { key: "home.hero.secondary_cta", label: "Secondary text link" },
        { key: "home.hero.secondary_cta_url", label: "Secondary link URL" },
      ],
      imageSlot: "hero_banner",
    },
    {
      id: "current_pour",
      title: "Current Pour",
      viewPath: "/",
      fields: [
        { key: "home.current_pour.eyebrow", label: "Eyebrow" },
        { key: "home.current_pour.heading", label: "Heading", multiline: true },
        { key: "home.current_pour.shop_link", label: "Shop link text" },
        { key: "home.current_pour.shop_link_url", label: "Shop link URL" },
        { key: "home.current_pour.item_1_name", label: "Featured card — name" },
        { key: "home.current_pour.item_1_desc", label: "Featured card — description" },
        { key: "home.current_pour.item_1_price", label: "Featured card — price/status" },
        { key: "home.current_pour.item_1_badge", label: "Featured card — badge" },
        { key: "home.current_pour.item_1_url", label: "Featured card — URL" },
        { key: "home.current_pour.item_2_name", label: "Mini card 1 — name" },
        { key: "home.current_pour.item_2_desc", label: "Mini card 1 — description" },
        { key: "home.current_pour.item_2_price", label: "Mini card 1 — price/status" },
        { key: "home.current_pour.item_2_url", label: "Mini card 1 — URL" },
        { key: "home.current_pour.item_3_name", label: "Mini card 2 — name" },
        { key: "home.current_pour.item_3_desc", label: "Mini card 2 — description" },
        { key: "home.current_pour.item_3_price", label: "Mini card 2 — price/status" },
        { key: "home.current_pour.item_3_badge", label: "Mini card 2 — badge" },
        { key: "home.current_pour.item_3_url", label: "Mini card 2 — URL" },
      ],
    },
    {
      id: "craft_story",
      title: "Craft Story",
      viewPath: "/",
      fields: [
        { key: "home.craft_story.eyebrow", label: "Eyebrow" },
        { key: "home.craft_story.heading", label: "Heading", multiline: true },
        { key: "home.craft_story.body_1", label: "Body paragraph 1", multiline: true },
        { key: "home.craft_story.body_2", label: "Body paragraph 2", multiline: true },
        { key: "home.craft_story.link", label: "Link text" },
        { key: "home.craft_story.link_url", label: "Link URL" },
      ],
      imageSlot: "craft_story",
    },
    {
      id: "field_tested",
      title: "Field-Tested",
      viewPath: "/",
      fields: [
        { key: "home.field_tested.eyebrow", label: "Eyebrow" },
        { key: "home.field_tested.heading", label: "Heading" },
        { key: "home.field_tested.body", label: "Body", multiline: true },
        { key: "home.field_tested.cta", label: "CTA button text" },
        { key: "home.field_tested.cta_url", label: "CTA URL" },
        { key: "home.field_tested.proof_1_label", label: "Proof 1 — label" },
        { key: "home.field_tested.proof_1_line", label: "Proof 1 — line" },
        { key: "home.field_tested.proof_2_label", label: "Proof 2 — label" },
        { key: "home.field_tested.proof_2_line", label: "Proof 2 — line" },
        { key: "home.field_tested.proof_3_label", label: "Proof 3 — label" },
        { key: "home.field_tested.proof_3_line", label: "Proof 3 — line" },
      ],
      imageSlot: "field_tested",
    },
    {
      id: "latest_pour",
      title: "Latest Pour",
      viewPath: "/",
      fields: [
        { key: "home.latest_pour.eyebrow", label: "Eyebrow" },
        { key: "home.latest_pour.heading", label: "Heading", multiline: true },
        { key: "home.latest_pour.item_1_name", label: "Rail card 1 — name" },
        { key: "home.latest_pour.item_1_desc", label: "Rail card 1 — description" },
        { key: "home.latest_pour.item_1_price", label: "Rail card 1 — price/status" },
        { key: "home.latest_pour.item_1_badge", label: "Rail card 1 — badge" },
        { key: "home.latest_pour.item_1_url", label: "Rail card 1 — URL" },
        { key: "home.latest_pour.item_2_name", label: "Rail card 2 — name" },
        { key: "home.latest_pour.item_2_desc", label: "Rail card 2 — description" },
        { key: "home.latest_pour.item_2_price", label: "Rail card 2 — price/status" },
        { key: "home.latest_pour.item_2_url", label: "Rail card 2 — URL" },
        { key: "home.latest_pour.item_3_name", label: "Rail card 3 — name" },
        { key: "home.latest_pour.item_3_desc", label: "Rail card 3 — description" },
        { key: "home.latest_pour.item_3_price", label: "Rail card 3 — price/status" },
        { key: "home.latest_pour.item_3_badge", label: "Rail card 3 — badge" },
        { key: "home.latest_pour.item_3_url", label: "Rail card 3 — URL" },
        { key: "home.latest_pour.item_4_name", label: "Rail card 4 — name" },
        { key: "home.latest_pour.item_4_desc", label: "Rail card 4 — description" },
        { key: "home.latest_pour.item_4_price", label: "Rail card 4 — price/status" },
        { key: "home.latest_pour.item_4_badge", label: "Rail card 4 — badge" },
        { key: "home.latest_pour.item_4_url", label: "Rail card 4 — URL" },
      ],
    },
    {
      id: "stories_gateway",
      title: "Stories Bridge",
      viewPath: "/",
      fields: [
        { key: "home.stories_gateway.eyebrow", label: "Eyebrow" },
        { key: "home.stories_gateway.heading", label: "Headline" },
        { key: "home.stories_gateway.body", label: "Supporting line" },
        { key: "home.stories_gateway.link", label: "Link text" },
        { key: "home.stories_gateway.link_url", label: "Link URL" },
      ],
    },
    {
      id: "product_cards",
      title: "Product badges & prices",
      viewPath: "/",
      fields: [
        { key: "home.product.badge_limited", label: "Badge — Limited run" },
        { key: "home.product.badge_sold", label: "Badge — Sold out" },
        { key: "home.product.badge_coming", label: "Badge — Coming soon" },
        { key: "home.product.badge_pending", label: "Badge — Price pending" },
        { key: "home.product.badge_new", label: "Badge — New pour" },
        { key: "home.product.price_sold", label: "Price — Sold out" },
        { key: "home.product.price_pending", label: "Price — Price pending" },
        { key: "home.product.price_coming", label: "Price — Batch pricing TBD" },
      ],
    },
    {
      id: "home_errors",
      title: "Home page messages",
      viewPath: "/",
      fields: [
        { key: "home.error.featured_load", label: "Featured products load error" },
        { key: "home.error.no_products", label: "No products message" },
      ],
    },
    {
      id: "newsletter",
      title: "Newsletter",
      viewPath: "/",
      fields: [
        { key: "home.newsletter.eyebrow", label: "Eyebrow" },
        { key: "home.newsletter.heading", label: "Heading" },
        { key: "home.newsletter.body", label: "Body", multiline: true },
        { key: "home.newsletter.placeholder", label: "Email input placeholder" },
        { key: "home.newsletter.button", label: "Button text" },
        { key: "home.newsletter.success_message", label: "Success message" },
        { key: "home.newsletter.error_message", label: "Error message" },
      ],
    },
  ],
  footer: [
    {
      id: "nav",
      title: "Header navigation",
      viewPath: "/",
      fields: [
        { key: "nav.brand_top", label: "Brand name — top line" },
        { key: "nav.brand_bottom", label: "Brand name — bottom line" },
        { key: "nav.shop", label: "Nav — Shop" },
        { key: "nav.shop_url", label: "Nav — Shop URL" },
        { key: "nav.latest_pour", label: "Nav — Latest Pour" },
        { key: "nav.latest_pour_url", label: "Nav — Latest Pour URL" },
        { key: "nav.about", label: "Nav — About" },
        { key: "nav.about_url", label: "Nav — About URL" },
        { key: "nav.stories", label: "Nav — Stories" },
        { key: "nav.stories_url", label: "Nav — Stories URL" },
        { key: "nav.limited_drops", label: "Nav — Limited Drops" },
        { key: "nav.limited_url", label: "Nav — Limited Drops URL" },
        { key: "nav.story", label: "Nav — Story (legacy)" },
        { key: "nav.story_url", label: "Nav — Story URL (legacy)" },
        { key: "nav.home", label: "Home (other pages)" },
        { key: "nav.limited", label: "Limited (legacy label)" },
        { key: "nav.help", label: "Support (nav label)" },
        { key: "nav.help_url", label: "Support URL" },
        { key: "nav.contact", label: "Contact" },
        { key: "nav.about_us", label: "About us (legacy)" },
        { key: "nav.my_profile", label: "My Profile" },
        { key: "nav.log_out", label: "Log out" },
        { key: "nav.signed_in_as", label: "Signed in as" },
        { key: "nav.create_account", label: "Create account" },
        { key: "nav.forgot_password", label: "Forgot password?" },
        { key: "nav.logging_in", label: "Logging in…" },
        { key: "nav.log_in", label: "Log in" },
        { key: "nav.search_placeholder", label: "Search placeholder" },
        { key: "nav.cart", label: "Cart (aria-label)" },
        { key: "nav.open_menu", label: "Open menu (aria-label)" },
      ],
      imageSlot: "logo",
    },
    {
      id: "footer_main",
      title: "Footer",
      viewPath: "/",
      fields: [
        { key: "footer.origin", label: "Origin note", multiline: true },
        { key: "footer.tagline", label: "Brand note", multiline: true },
        { key: "footer.shop_title", label: "Shop section title" },
        { key: "footer.shop_all_lures", label: "Shop — All lures" },
        { key: "footer.shop_all_lures_url", label: "Shop — All lures URL" },
        { key: "footer.shop_new_drops", label: "Shop — New drops" },
        { key: "footer.shop_new_drops_url", label: "Shop — New drops URL" },
        { key: "footer.shop_limited", label: "Shop — Limited Drops" },
        { key: "footer.shop_limited_url", label: "Shop — Limited Drops URL" },
        { key: "footer.shop_bundles", label: "Shop — Bundles" },
        { key: "footer.shop_bundles_url", label: "Shop — Bundles URL" },
        { key: "footer.shop_lure_finder", label: "Shop — Lure Finder" },
        { key: "footer.shop_lure_finder_url", label: "Shop — Lure Finder URL" },
        { key: "footer.company_title", label: "Brand section title" },
        { key: "footer.company_about", label: "Brand — About" },
        { key: "footer.company_about_url", label: "Brand — About URL" },
        { key: "footer.company_stories", label: "Brand — Stories" },
        { key: "footer.company_stories_url", label: "Brand — Stories URL" },
        { key: "footer.support_title", label: "Support section title" },
        { key: "footer.support_shipping", label: "Support — Shipping" },
        { key: "footer.support_shipping_url", label: "Support — Shipping URL" },
        { key: "footer.support_returns", label: "Support — Returns" },
        { key: "footer.support_returns_url", label: "Support — Returns URL" },
        { key: "footer.support_faq", label: "Support — FAQ" },
        { key: "footer.support_faq_url", label: "Support — FAQ URL" },
        { key: "footer.support_contact", label: "Support — Contact" },
        { key: "footer.support_contact_url", label: "Support — Contact URL" },
        { key: "footer.made_note", label: "Made note (legal row)" },
        { key: "footer.copyright", label: "Copyright (use {year} for year)" },
        { key: "footer.privacy", label: "Privacy link" },
        { key: "footer.privacy_url", label: "Privacy URL" },
        { key: "footer.terms", label: "Terms link" },
        { key: "footer.terms_url", label: "Terms URL" },
      ],
      imageSlots: ["footer_logo", "logo"],
    },
  ],
  contact: [
    {
      id: "hero",
      title: "Hero",
      viewPath: "/contact",
      fields: [
        { key: "contact.hero.title", label: "Title" },
        { key: "contact.hero.subtitle", label: "Subtitle" },
      ],
      imageSlot: "contact_hero",
    },
    {
      id: "body",
      title: "Main content",
      viewPath: "/contact",
      fields: [
        { key: "contact.body.heading", label: "Heading" },
        { key: "contact.body.body", label: "Body", multiline: true },
        { key: "contact.body.cta", label: "Button / link text" },
      ],
    },
  ],
  support: [
    {
      id: "hero",
      title: "Hero",
      viewPath: "/support",
      fields: [
        { key: "support.hero.title", label: "Title" },
        { key: "support.hero.subtitle", label: "Subtitle" },
      ],
      imageSlot: "help_hero",
    },
    {
      id: "shipping",
      title: "Shipping section",
      viewPath: "/support#shipping",
      fields: [
        { key: "support.shipping.title", label: "Title" },
        { key: "support.shipping.body", label: "Body", multiline: true },
      ],
    },
    {
      id: "returns",
      title: "Returns section",
      viewPath: "/support#returns",
      fields: [
        { key: "support.returns.title", label: "Title" },
        { key: "support.returns.body", label: "Body", multiline: true },
        { key: "support.returns.cta", label: "Start a return CTA" },
        { key: "support.returns.cta_url", label: "Start a return URL" },
      ],
    },
    {
      id: "faq",
      title: "FAQ section",
      viewPath: "/support#faq",
      fields: [
        { key: "support.faq.title", label: "Title" },
        { key: "support.faq.intro", label: "Intro", multiline: true },
        { key: "support.faq.q1", label: "Question 1" },
        { key: "support.faq.a1", label: "Answer 1", multiline: true },
        { key: "support.faq.q2", label: "Question 2" },
        { key: "support.faq.a2", label: "Answer 2", multiline: true },
        { key: "support.faq.q3", label: "Question 3" },
        { key: "support.faq.a3", label: "Answer 3", multiline: true },
      ],
    },
    {
      id: "contact",
      title: "Need more help",
      viewPath: "/support",
      fields: [
        { key: "support.contact.title", label: "Title" },
        { key: "support.contact.body", label: "Body", multiline: true },
        { key: "support.contact.cta", label: "Contact CTA" },
        { key: "support.contact.cta_url", label: "Contact URL" },
      ],
    },
  ],
  shop: [
    { id: "shop_general", title: "Shop hero", viewPath: "/shop", fields: [], imageSlot: "shop_hero" },
    {
      id: "shop_discovery",
      title: "Shop discovery band",
      viewPath: "/shop",
      fields: [
        { key: "shop.discovery.lure_finder_label", label: "Lure Finder — label" },
        { key: "shop.discovery.lure_finder_body", label: "Lure Finder — body", multiline: true },
        { key: "shop.discovery.lure_finder_url", label: "Lure Finder — URL" },
        { key: "shop.discovery.categories_label", label: "Categories — label" },
        { key: "shop.discovery.categories_body", label: "Categories — body", multiline: true },
        { key: "shop.discovery.categories_url", label: "Categories — URL" },
        { key: "shop.discovery.best_sellers_label", label: "Best Sellers — label" },
        { key: "shop.discovery.best_sellers_body", label: "Best Sellers — body", multiline: true },
        { key: "shop.discovery.best_sellers_url", label: "Best Sellers — URL" },
      ],
    },
    {
      id: "shop_empty",
      title: "Shop empty states",
      viewPath: "/shop",
      fields: [
        { key: "shop.empty.title", label: "Empty — title" },
        { key: "shop.empty.body", label: "Empty — body", multiline: true },
        { key: "shop.empty.filtered_title", label: "Filtered empty — title" },
        { key: "shop.empty.filtered_body", label: "Filtered empty — body", multiline: true },
        { key: "shop.empty.lure_finder_prompt", label: "Lure Finder recovery — prompt" },
        { key: "shop.empty.lure_finder_body", label: "Lure Finder recovery — body", multiline: true },
        { key: "shop.empty.lure_finder_cta", label: "Lure Finder recovery — CTA" },
        { key: "shop.empty.lure_finder_url", label: "Lure Finder recovery — URL" },
        { key: "shop.new.empty.title", label: "New arrivals empty — title" },
        { key: "shop.new.empty.body", label: "New arrivals empty — body", multiline: true },
      ],
    },
    { id: "categories_hero", title: "Categories hero", viewPath: "/category", fields: [], imageSlot: "categories_hero" },
  ],
  cart: [{ id: "cart_checkout", title: "Cart & Checkout", viewPath: "/cart", fields: [] }],
  builder: [
    {
      id: "hero",
      title: "Hero",
      viewPath: "/lure-finder",
      fields: [
        { key: "builder.hero.eyebrow", label: "Eyebrow" },
        { key: "builder.hero.title", label: "Title" },
        { key: "builder.hero.subtitle", label: "Subtitle" },
      ],
      imageSlot: "builder_hero",
    },
    {
      id: "step_indicator",
      title: "Step indicator",
      viewPath: "/lure-finder",
      fields: [{ key: "builder.step_indicator", label: "Step label (use {step} for step number)", multiline: false }],
    },
    {
      id: "step1",
      title: "Step 1 — Water type",
      viewPath: "/lure-finder",
      fields: [
        { key: "builder.step1.heading", label: "Heading" },
        { key: "builder.step.water", label: "Step chip label" },
        { key: "builder.water.fresh", label: "Fresh water option" },
        { key: "builder.water.salt", label: "Salt water option" },
      ],
      imageSlots: ["builder_water_fresh", "builder_water_salt"],
    },
    {
      id: "step2",
      title: "Step 2 — Species",
      viewPath: "/lure-finder",
      fields: [
        { key: "builder.step2.heading", label: "Heading" },
        { key: "builder.step.species", label: "Step chip label" },
        { key: "builder.step2.continue", label: "Continue button" },
        { key: "builder.species.pike", label: "Pike" },
        { key: "builder.species.zander", label: "Zander" },
        { key: "builder.species.perch", label: "Perch" },
        { key: "builder.species.catfish", label: "Catfish" },
        { key: "builder.species.carp", label: "Carp" },
        { key: "builder.species.bream", label: "Bream" },
        { key: "builder.species.rainbow_trout", label: "Rainbow Trout" },
        { key: "builder.species.brown_trout", label: "Brown Trout" },
        { key: "builder.species.seabass", label: "Seabass" },
        { key: "builder.species.mackerel", label: "Mackerel" },
        { key: "builder.species.cod", label: "Cod" },
        { key: "builder.species.flatfish", label: "Flatfish" },
        { key: "builder.species.mullet", label: "Mullet" },
        { key: "builder.species.sea_trout", label: "Sea trout" },
      ],
      imageSlots: [
        "builder_species_pike",
        "builder_species_zander",
        "builder_species_perch",
        "builder_species_catfish",
        "builder_species_carp",
        "builder_species_bream",
        "builder_species_rainbow_trout",
        "builder_species_brown_trout",
        "builder_species_seabass",
        "builder_species_mackerel",
        "builder_species_cod",
        "builder_species_flatfish",
        "builder_species_mullet",
        "builder_species_sea_trout",
      ],
    },
    {
      id: "step3",
      title: "Step 3 — Depth & Current",
      viewPath: "/lure-finder",
      fields: [
        { key: "builder.step3.heading", label: "Heading" },
        { key: "builder.step.depth", label: "Step chip label" },
        { key: "builder.step3.continue", label: "Continue button" },
        { key: "builder.depth.shallow_slow", label: "Shallow/slow" },
        { key: "builder.depth.mid_steady", label: "Mid/steady" },
        { key: "builder.depth.deep_fast", label: "Deep/fast" },
      ],
      imageSlots: ["builder_depth_shallow_slow", "builder_depth_mid_steady", "builder_depth_deep_fast"],
    },
    {
      id: "cta",
      title: "Final CTA",
      viewPath: "/lure-finder",
      fields: [{ key: "builder.cta.button", label: "Button text" }],
    },
  ],
  account: [{ id: "account_general", title: "Account", viewPath: "/account/profile", fields: [] }],
  global: [
    {
      id: "site_preview",
      title: "Site preview (link card)",
      viewPath: "/",
      fields: [
        { key: "global.meta.site_title", label: "Site name" },
        {
          key: "global.meta.site_description",
          label: "Subhead / description (shown when the link is shared)",
          multiline: true,
        },
      ],
      imageSlot: "og_image",
    },
    { id: "logo", title: "Site logo", viewPath: "/", fields: [], imageSlot: "logo" },
  ],
  about: [
    {
      id: "hero",
      title: "Hero",
      viewPath: "/about",
      fields: [
        { key: "about.hero.title", label: "Title" },
        { key: "about.hero.subtitle", label: "Subtitle", multiline: true },
      ],
      imageSlot: "about_hero",
    },
    {
      id: "content_1",
      title: "Content block 1",
      viewPath: "/about",
      fields: [
        { key: "about.section_1.title", label: "Title" },
        { key: "about.section_1.body", label: "Body", multiline: true },
      ],
      imageSlot: "about_content_1",
    },
    {
      id: "content_2",
      title: "Content block 2",
      viewPath: "/about",
      fields: [
        { key: "about.section_2.title", label: "Title" },
        { key: "about.section_2.body", label: "Body", multiline: true },
      ],
      imageSlot: "about_content_2",
    },
    {
      id: "content_3",
      title: "Content block 3",
      viewPath: "/about",
      fields: [
        { key: "about.section_3.title", label: "Title" },
        { key: "about.section_3.body", label: "Body", multiline: true },
      ],
      imageSlot: "about_content_3",
    },
  ],
  easter: [
    { id: "splash", title: "Splash", viewPath: "/easter-splash", fields: [] },
    {
      id: "nav",
      title: "Nav links",
      viewPath: "/",
      fields: [
        { key: "nav.home", label: "Home" },
        { key: "nav.limited", label: "Limited" },
        { key: "nav.help", label: "Support (nav label)" },
        { key: "nav.contact", label: "Contact" },
        { key: "nav.stories", label: "Stories" },
        { key: "nav.about_us", label: "About us" },
        { key: "nav.all_baits", label: "All Baits" },
        { key: "nav.by_shape", label: "By Shape" },
        { key: "nav.limited_drops", label: "Limited Drops" },
        { key: "nav.my_profile", label: "My Profile" },
        { key: "nav.log_out", label: "Log out" },
        { key: "nav.signed_in_as", label: "Signed in as" },
        { key: "nav.create_account", label: "Create account" },
        { key: "nav.forgot_password", label: "Forgot password?" },
        { key: "nav.logging_in", label: "Logging in…" },
        { key: "nav.log_in", label: "Log in" },
        { key: "nav.search_placeholder", label: "Search placeholder" },
        { key: "nav.cart", label: "Cart" },
        { key: "nav.open_menu", label: "Open menu" },
      ],
    },
    {
      id: "hero",
      title: "Hero",
      viewPath: "/",
      fields: [
        { key: "home.hero.headline", label: "Main headline" },
        { key: "home.hero.subhead", label: "Subhead" },
        { key: "home.hero.primary_cta", label: "Primary button text" },
        { key: "home.hero.secondary_cta_builder", label: "Secondary button (Lure Finder)" },
        { key: "home.hero.secondary_cta_limited", label: "Secondary button (Limited Drops)" },
      ],
    },
    {
      id: "value_section",
      title: "Value section",
      viewPath: "/",
      fields: [
        { key: "home.value_section.eyebrow", label: "Eyebrow" },
        { key: "home.value_section.heading", label: "Heading" },
        { key: "home.value_section.body", label: "Body" },
        { key: "home.value_section.bullets", label: "Bullets (one per line)", multiline: true },
        { key: "home.value_section.cta", label: "CTA button text" },
      ],
    },
    {
      id: "newsletter",
      title: "Newsletter",
      viewPath: "/",
      fields: [
        { key: "home.newsletter.eyebrow", label: "Eyebrow" },
        { key: "home.newsletter.heading", label: "Heading" },
        { key: "home.newsletter.body", label: "Body" },
        { key: "home.newsletter.placeholder", label: "Email placeholder" },
        { key: "home.newsletter.button", label: "Button text" },
        { key: "home.newsletter.disclaimer", label: "Disclaimer" },
        { key: "home.newsletter.success_message", label: "Success message" },
        { key: "home.newsletter.error_message", label: "Error message" },
      ],
    },
    {
      id: "top_sellers",
      title: "Top sellers",
      viewPath: "/",
      fields: [
        { key: "home.top_sellers.eyebrow", label: "Eyebrow" },
        { key: "home.top_sellers.heading", label: "Heading" },
        { key: "home.top_sellers.body", label: "Body" },
        { key: "home.top_sellers.cta", label: "CTA button text" },
      ],
    },
    {
      id: "highlights",
      title: "Highlights",
      viewPath: "/",
      fields: [
        { key: "home.highlights.new_arrivals.title", label: "New Arrivals — title" },
        { key: "home.highlights.new_arrivals.description", label: "New Arrivals — description" },
        { key: "home.highlights.new_arrivals.button", label: "New Arrivals — button" },
        { key: "home.highlights.limited_drops.title", label: "Limited Drops — title" },
        { key: "home.highlights.limited_drops.description", label: "Limited Drops — description" },
        { key: "home.highlights.limited_drops.button", label: "Limited Drops — button" },
        { key: "home.highlights.best_sellers.title", label: "Best Sellers — title" },
        { key: "home.highlights.best_sellers.description", label: "Best Sellers — description" },
        { key: "home.highlights.best_sellers.button", label: "Best Sellers — button" },
      ],
    },
    {
      id: "highlights_modal",
      title: "Highlights modal",
      viewPath: "/",
      fields: [
        { key: "home.highlights.modal.title", label: "Modal title" },
        { key: "home.highlights.modal.body", label: "Modal body" },
        { key: "home.highlights.modal.email_label", label: "Email label" },
        { key: "home.highlights.modal.phone_label", label: "Phone label" },
        { key: "home.highlights.modal.submit", label: "Submit button" },
        { key: "home.highlights.modal.close", label: "Close button" },
      ],
    },
    {
      id: "trust_bar",
      title: "Trust bar",
      viewPath: "/",
      fields: [
        { key: "home.trust.free_shipping.title", label: "Free shipping — title" },
        { key: "home.trust.free_shipping.description", label: "Free shipping — description" },
        { key: "home.trust.secure.title", label: "Secure checkout — title" },
        { key: "home.trust.secure.description", label: "Secure checkout — description" },
        { key: "home.trust.satisfaction.title", label: "Satisfaction — title" },
        { key: "home.trust.satisfaction.description", label: "Satisfaction — description" },
        { key: "home.trust.returns.title", label: "Returns — title" },
        { key: "home.trust.returns.description", label: "Returns — description" },
      ],
    },
    {
      id: "product_cards",
      title: "Product cards",
      viewPath: "/",
      fields: [
        { key: "home.product.fallback_description", label: "Fallback description" },
        { key: "home.product.limited_badge", label: "Limited badge" },
        { key: "home.product.view", label: "View button" },
        { key: "home.product.add", label: "Add button" },
        { key: "home.product.adding", label: "Adding button" },
        { key: "home.product.out_of_stock", label: "Out of stock" },
        { key: "home.error.featured_load", label: "Featured load error" },
        { key: "home.error.no_products", label: "No products message" },
      ],
    },
    {
      id: "personalization",
      title: "Personalization",
      viewPath: "/",
      fields: [
        { key: "personalization.you_may_like.heading", label: "Heading" },
        { key: "personalization.you_may_like.subheading", label: "Subheading" },
      ],
    },
    {
      id: "footer",
      title: "Footer",
      viewPath: "/",
      fields: [
        { key: "footer.shop_all_lures", label: "Shop — All Lures" },
        { key: "footer.shop_all_lures_url", label: "Shop — All Lures URL" },
        { key: "footer.shop_new_drops", label: "Shop — Latest Pour" },
        { key: "footer.shop_new_drops_url", label: "Shop — Latest Pour URL" },
        { key: "footer.shop_limited", label: "Shop — Limited Drops" },
        { key: "footer.shop_limited_url", label: "Shop — Limited Drops URL" },
        { key: "footer.shop_bundles", label: "Shop — Bundles" },
        { key: "footer.shop_bundles_url", label: "Shop — Bundles URL" },
        { key: "footer.shop_lure_finder", label: "Shop — Lure Finder" },
        { key: "footer.shop_lure_finder_url", label: "Shop — Lure Finder URL" },
        { key: "footer.company_title", label: "Brand section title" },
        { key: "footer.company_about", label: "Brand — About" },
        { key: "footer.company_about_url", label: "Brand — About URL" },
        { key: "footer.company_stories", label: "Brand — Stories" },
        { key: "footer.company_stories_url", label: "Brand — Stories URL" },
        { key: "footer.support_title", label: "Support section title" },
        { key: "footer.support_shipping", label: "Support — Shipping" },
        { key: "footer.support_shipping_url", label: "Support — Shipping URL" },
        { key: "footer.support_returns", label: "Support — Returns" },
        { key: "footer.support_returns_url", label: "Support — Returns URL" },
        { key: "footer.support_faq", label: "Support — FAQ" },
        { key: "footer.support_faq_url", label: "Support — FAQ URL" },
        { key: "footer.support_contact", label: "Support — Contact" },
        { key: "footer.support_contact_url", label: "Support — Contact URL" },
        { key: "footer.copyright", label: "Copyright (use {year})" },
        { key: "footer.privacy", label: "Privacy" },
        { key: "footer.privacy_url", label: "Privacy URL" },
        { key: "footer.terms", label: "Terms" },
        { key: "footer.terms_url", label: "Terms URL" },
      ],
    },
    {
      id: "global_meta",
      title: "Global / Meta",
      viewPath: "/",
      fields: [
        { key: "global.meta.site_title", label: "Site name" },
        { key: "global.meta.site_description", label: "Site description", multiline: true },
      ],
    },
  ],
};

function matchesSearch(section: SectionDef, copy: Record<string, string>, q: string): boolean {
  if (!q.trim()) return true;
  const lower = q.toLowerCase();
  if (section.title.toLowerCase().includes(lower)) return true;
  for (const f of section.fields) {
    if (f.label.toLowerCase().includes(lower)) return true;
    const val = copy[f.key] ?? "";
    if (val.toLowerCase().includes(lower)) return true;
  }
  return false;
}

function collectSlotKeys(area: string): string[] {
  const sections = AREA_SECTIONS[area] ?? [];
  const keys: string[] = [];
  for (const sec of sections) {
    if (sec.imageSlot) keys.push(sec.imageSlot);
    if (sec.imageSlots) keys.push(...sec.imageSlots);
  }
  return keys;
}

export default function CopyPage() {
  const { isSuperuser } = usePermissions();
  const [area, setArea] = useState("home");
  const [copy, setCopy] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [search, setSearch] = useState("");
  const [allSlots, setAllSlots] = useState<Record<string, { url: string | null; object_position: string }>>({});
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState<string | null>(null);
  const [imageDeleting, setImageDeleting] = useState<string | null>(null);
  const [positionPatching, setPositionPatching] = useState<string | null>(null);
  const [customPosition, setCustomPosition] = useState<Record<string, string>>({});
  const [splashMessage, setSplashMessage] = useState("");
  const [splashDuration, setSplashDuration] = useState(6);
  const [splashImageUrl, setSplashImageUrl] = useState<string | null>(null);
  const [splashImageUploading, setSplashImageUploading] = useState(false);
  const [splashImageDeleting, setSplashImageDeleting] = useState(false);
  const [easterOpenSections, setEasterOpenSections] = useState<Set<string>>(new Set(["splash", "nav"]));

  const visibleAreas = useMemo(() => AREAS.filter((a) => a.id !== "easter" || isSuperuser), [isSuperuser]);
  const sections = AREA_SECTIONS[area] ?? [];
  const filteredSections = useMemo(() => {
    return sections.filter((sec) => matchesSearch(sec, copy, search));
  }, [sections, copy, search]);

  const toggleEasterSection = useCallback((id: string) => {
    setEasterOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const fetchCopy = useCallback(async (areaId: string) => {
    setLoading(true);
    if (areaId === "easter") {
      const [copyRes, splashRes] = await Promise.all([getEasterCopy(), getEasterSplash()]);
      if (copyRes.status === 200 && copyRes.data) setCopy(copyRes.data);
      if (splashRes.status === 200 && splashRes.data) {
        setSplashMessage(splashRes.data.message ?? "");
        setSplashDuration(splashRes.data.duration_seconds ?? 6);
        setSplashImageUrl(splashRes.data.imageUrl ?? null);
      }
    } else {
      const areaParam = areaId === "footer" ? undefined : areaId;
      const { status, data } = await getStorefrontCopy(areaParam != null ? { area: areaParam } : undefined);
      if (status === 200 && data) setCopy(data);
    }
    setLoading(false);
  }, []);

  const fetchSlots = useCallback(async (areaId: string) => {
    const keys = collectSlotKeys(areaId);
    if (keys.length === 0) {
      setAllSlots({});
      return;
    }
    setSlotsLoading(true);
    const { status, data } = await getSiteImagesList();
    if (status === 200 && data?.slots) {
      const record: Record<string, { url: string | null; object_position: string }> = {};
      for (const key of keys) {
        const slot = data.slots.find((s) => s.key === key);
        record[key] = {
          url: slot?.url ?? null,
          object_position: slot?.object_position ?? DEFAULT_OBJECT_POSITION,
        };
      }
      setAllSlots(record);
    }
    setSlotsLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchCopy(area));
  }, [area, fetchCopy]);

  useEffect(() => {
    if (area !== "easter") fetchSlots(area);
  }, [area, fetchSlots]);

  async function handleSplashImageUpload(file: File) {
    setSplashImageUploading(true);
    setMessage(null);
    const { status, data } = await uploadSiteImage(EASTER_SPLASH_IMAGE_SLOT, file);
    if (status === 201 && data && "url" in data) setSplashImageUrl(data.url as string);
    else setMessage({ type: "error", text: (data && "detail" in data ? String(data.detail) : "Upload failed.") });
    setSplashImageUploading(false);
  }

  async function handleSplashImageRemove() {
    setSplashImageDeleting(true);
    setMessage(null);
    const { status } = await deleteSiteImage(EASTER_SPLASH_IMAGE_SLOT);
    if (status === 200) setSplashImageUrl(null);
    else setMessage({ type: "error", text: "Failed to remove image." });
    setSplashImageDeleting(false);
  }

  const setValue = (key: string, value: string) => {
    setCopy((prev) => ({ ...prev, [key]: value }));
  };

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>, fieldKey: string) {
    if (e.ctrlKey && e.key === "]") {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const value = copy[fieldKey] ?? "";
      const newValue = value.slice(0, start) + "\t" + value.slice(end);
      setValue(fieldKey, newValue);
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + 1;
        ta.focus();
      }, 0);
    }
  }

  async function handleImageUpload(slotKey: string, file: File) {
    setImageUploading(slotKey);
    setMessage(null);
    const { status, data } = await uploadSiteImage(slotKey, file);
    if (status === 201 && data && "url" in data) {
      setAllSlots((prev) => ({
        ...prev,
        [slotKey]: { ...(prev[slotKey] ?? { url: null, object_position: DEFAULT_OBJECT_POSITION }), url: data.url },
      }));
    } else {
      setMessage({ type: "error", text: (data && "detail" in data ? String(data.detail) : "Upload failed.") });
    }
    setImageUploading(null);
  }

  async function handleImageRemove(slotKey: string) {
    setImageDeleting(slotKey);
    setMessage(null);
    const { status } = await deleteSiteImage(slotKey);
    if (status === 200) {
      setAllSlots((prev) => ({
        ...prev,
        [slotKey]: { ...(prev[slotKey] ?? { url: null, object_position: DEFAULT_OBJECT_POSITION }), url: null },
      }));
    } else {
      setMessage({ type: "error", text: "Failed to remove image." });
    }
    setImageDeleting(null);
  }

  async function handlePositionChange(slotKey: string, object_position: string) {
    setPositionPatching(slotKey);
    setMessage(null);
    const { status, data } = await patchSiteImagePosition(slotKey, object_position);
    if (status === 200 && data && "object_position" in data) {
      setAllSlots((prev) => ({
        ...prev,
        [slotKey]: { ...(prev[slotKey] ?? { url: null, object_position: DEFAULT_OBJECT_POSITION }), object_position: data.object_position },
      }));
    } else {
      setMessage({ type: "error", text: "Failed to update crop position." });
    }
    setPositionPatching(null);
  }

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    if (area === "easter") {
      const updates: Record<string, string> = {};
      sections.forEach((sec) => {
        if (sec.id === "splash") return;
        sec.fields.forEach((f) => {
          if (copy[f.key] !== undefined) updates[f.key] = String(copy[f.key] ?? "");
        });
      });
      const { status: copyStatus, data: copyData } = await patchEasterCopy({ updates });
      const { status: splashStatus, data: splashData } = await patchEasterSplash({
        message: splashMessage,
        duration_seconds: splashDuration,
      });
      setSaving(false);
      if (copyStatus >= 200 && copyStatus < 300 && splashStatus >= 200 && splashStatus < 300) {
        setMessage({ type: "success", text: "Easter copy and splash saved." });
      } else {
        const errMsg =
          (copyData && typeof copyData === "object" && "detail" in copyData && String((copyData as { detail?: unknown }).detail)) ||
          (copyData && typeof copyData === "object" && "error" in copyData && String((copyData as { error?: unknown }).error)) ||
          (splashData && typeof splashData === "object" && "detail" in splashData && String((splashData as { detail?: unknown }).detail)) ||
          "Failed to save.";
        setMessage({ type: "error", text: errMsg });
      }
      return;
    }
    const updates: Record<string, string> = {};
    sections.forEach((sec) => {
      sec.fields.forEach((f) => {
        if (copy[f.key] !== undefined) updates[f.key] = String(copy[f.key] ?? "");
      });
    });
    if (Object.keys(updates).length === 0) {
      setSaving(false);
      setMessage({
        type: "error",
        text: "No copy loaded for this area. Try refreshing the page, or switch to another tab and back.",
      });
      return;
    }
    const { status, data } = await patchStorefrontCopy({ updates });
    setSaving(false);
    if (status >= 200 && status < 300) {
      setMessage({ type: "success", text: "Copy saved." });
    } else {
      const errMsg =
        (data && typeof data === "object" && "detail" in data && String((data as { detail?: unknown }).detail)) ||
        (data && typeof data === "object" && "error" in data && String((data as { error?: unknown }).error)) ||
        "Failed to save.";
      setMessage({ type: "error", text: errMsg });
    }
  };

  const storefrontUrl = storefrontBaseUrl();

  function renderImageSlot(
    slotKey: string,
    label?: string,
    aspectClass = "aspect-video",
    isOgImage = false
  ) {
    const slot = allSlots[slotKey];
    if (slot == null && !slotsLoading) return null;
    const displayLabel = label ?? slotKey;
    if (slotsLoading && slot == null) {
      return (
        <div className="flex items-center gap-2 text-gray-500 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading…
        </div>
      );
    }
    const slotData = slot ?? { url: null, object_position: DEFAULT_OBJECT_POSITION };
    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{displayLabel}</label>
        {isOgImage && (
          <p className="text-xs text-gray-500 mb-2">Recommended: 1200×630 px. Used for Open Graph and Twitter cards.</p>
        )}
        {!isOgImage && slotData.url && (
          <p className="text-xs text-gray-500 mb-2">Crop / position controls how the image is positioned when displayed on the storefront.</p>
        )}
        <div className="flex flex-wrap items-start gap-3">
          <div
            className={`${aspectClass} w-full max-w-[200px] bg-gray-100 rounded-md overflow-hidden flex items-center justify-center min-h-[80px]`}
          >
            {slotData.url ? (
              <img src={slotData.url} alt="" className={`w-full h-full ${isOgImage ? "object-cover" : "object-contain"}`} />
            ) : (
              <span className="text-gray-400 text-sm">No image</span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
                <Upload className="h-4 w-4" />
                {imageUploading === slotKey ? "Uploading…" : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={imageUploading != null}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(slotKey, f);
                    e.target.value = "";
                  }}
                />
              </label>
              {slotData.url && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleImageRemove(slotKey)}
                  disabled={imageDeleting != null}
                >
                  {imageDeleting === slotKey ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </>
                  )}
                </Button>
              )}
            </div>
            {slotData.url && !isOgImage && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-600">Object position</label>
                <select
                  value={
                    isPresetValue(slotData.object_position) ? slotData.object_position : "__custom__"
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v !== "__custom__") {
                      handlePositionChange(slotKey, v);
                    } else {
                      setCustomPosition((prev) => ({ ...prev, [slotKey]: slotData.object_position }));
                    }
                  }}
                  disabled={positionPatching != null}
                  className="w-full max-w-xs rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  {OBJECT_POSITION_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                {(!isPresetValue(slotData.object_position) || customPosition[slotKey]) && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customPosition[slotKey] ?? slotData.object_position}
                      onChange={(e) => setCustomPosition((prev) => ({ ...prev, [slotKey]: e.target.value }))}
                      onBlur={() => {
                        const raw = customPosition[slotKey] ?? slotData.object_position;
                        const value = (raw?.trim() || DEFAULT_OBJECT_POSITION).slice(0, 80);
                        if (value && value !== slotData.object_position) {
                          handlePositionChange(slotKey, value);
                        }
                        setCustomPosition((prev) => {
                          const next = { ...prev };
                          delete next[slotKey];
                          return next;
                        });
                      }}
                      placeholder="e.g. center 40%"
                      className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm max-w-[180px]"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const raw = customPosition[slotKey] ?? slotData.object_position;
                        const value = (raw?.trim() || DEFAULT_OBJECT_POSITION).slice(0, 80);
                        if (value) handlePositionChange(slotKey, value);
                      }}
                      disabled={positionPatching != null}
                    >
                      Apply
                    </Button>
                  </div>
                )}
                {positionPatching === slotKey && (
                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <Loader2 className="h-3 w-3 animate-spin" /> Saving…
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <input
          type="search"
          placeholder="Search by label or value…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 max-w-xs border border-gray-300 rounded-md px-3 py-2 text-sm"
        />
      </div>
      {message && (
        <p className={`text-sm ${message.type === "success" ? "text-green-600" : "text-red-600"}`}>{message.text}</p>
      )}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-4">
        {visibleAreas.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setArea(a.id)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${
              area === a.id ? "bg-indigo-100 text-indigo-800" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {!loading && (
        <>
          {filteredSections.length === 0 ? (
            <p className="text-sm text-gray-500">No sections match your search, or this area has no fields yet.</p>
          ) : area === "easter" ? (
            filteredSections.map((section) => {
              const isOpen = easterOpenSections.has(section.id);
              return (
                <Card key={section.id}>
                  <CardHeader
                    className="flex flex-row items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/50"
                    onClick={() => toggleEasterSection(section.id)}
                  >
                    <div className="flex items-center gap-2">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-500" />
                      )}
                      <CardTitle className="text-sm">{section.title}</CardTitle>
                    </div>
                    {section.viewPath != null && (
                      <a
                        href={`${storefrontUrl}${section.viewPath}${area === "easter" ? "?easter=1" : ""}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                        onClick={(e) => e.stopPropagation()}
                      >
                        View on site <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </CardHeader>
                  {isOpen && (
                    <CardContent className="space-y-4">
                      {section.id === "splash" ? (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                            <textarea
                              value={splashMessage}
                              onChange={(e) => setSplashMessage(e.target.value)}
                              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm min-h-[80px]"
                              rows={3}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Duration (seconds)</label>
                            <input
                              type="number"
                              min={1}
                              max={60}
                              value={splashDuration}
                              onChange={(e) =>
                                setSplashDuration(Math.max(1, Math.min(60, Number(e.target.value) || 6)))
                              }
                              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm max-w-[120px]"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Splash image</label>
                            <div className="flex flex-wrap items-start gap-3">
                              <div className="aspect-video w-full max-w-[200px] bg-gray-100 rounded-md overflow-hidden flex items-center justify-center min-h-[80px]">
                                {splashImageUrl ? (
                                  <img src={splashImageUrl} alt="" className="w-full h-full object-contain" />
                                ) : (
                                  <span className="text-gray-400 text-sm">No image</span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <label className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
                                  <Upload className="h-4 w-4" />
                                  {splashImageUploading ? "Uploading…" : "Upload"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    disabled={splashImageUploading || splashImageDeleting}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleSplashImageUpload(f);
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                                {splashImageUrl && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleSplashImageRemove}
                                    disabled={splashImageUploading || splashImageDeleting}
                                  >
                                    {splashImageDeleting ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <>
                                        <Trash2 className="h-4 w-4" /> Remove
                                      </>
                                    )}
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </>
                      ) : (
                        section.fields.map((field) => (
                          <div key={field.key}>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                            {field.multiline ? (
                              <textarea
                                value={copy[field.key] ?? ""}
                                onChange={(e) => setValue(field.key, e.target.value)}
                                onKeyDown={(e) => handleTextareaKeyDown(e, field.key)}
                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm min-h-[80px]"
                                rows={4}
                              />
                            ) : (
                              <input
                                type="text"
                                value={copy[field.key] ?? ""}
                                onChange={(e) => setValue(field.key, e.target.value)}
                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                              />
                            )}
                          </div>
                        ))
                      )}
                    </CardContent>
                  )}
                </Card>
              );
            })
          ) : (
            filteredSections.map((section) => (
              <Card key={section.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <CardTitle className="text-sm">{section.title}</CardTitle>
                  {section.viewPath != null && (
                    <a
                      href={`${storefrontUrl}${section.viewPath}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                    >
                      View on site <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {section.fields.length === 0 && !section.imageSlot && !section.imageSlots ? (
                    <p className="text-sm text-gray-500">No editable fields in this section yet.</p>
                  ) : (
                    section.fields.map((field) => (
                      <div key={field.key}>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                        {field.multiline ? (
                          <textarea
                            value={copy[field.key] ?? ""}
                            onChange={(e) => setValue(field.key, e.target.value)}
                            onKeyDown={(e) => handleTextareaKeyDown(e, field.key)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm min-h-[80px]"
                            rows={4}
                          />
                        ) : (
                          <input
                            type="text"
                            value={copy[field.key] ?? ""}
                            onChange={(e) => setValue(field.key, e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                          />
                        )}
                      </div>
                    ))
                  )}
                  {section.imageSlot &&
                    renderImageSlot(
                      section.imageSlot,
                      section.id === "site_preview" ? "Preview image (shown when the link is shared)" : "Image",
                      section.imageSlot === "og_image" ? "aspect-[1200/630]" : "aspect-video",
                      section.imageSlot === "og_image"
                    )}
                  {section.imageSlots && (
                    <div className="space-y-4">
                      <label className="block text-sm font-medium text-gray-700">
                        {section.id === "trust_bar" ? "Trust bar icons" : "Option images"}
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {section.imageSlots.map((slotKey) => (
                          <div key={slotKey}>
                            {renderImageSlot(
                              slotKey,
                              TRUST_BAR_SLOT_LABELS[slotKey] ?? BUILDER_OPTION_SLOT_LABELS[slotKey] ?? slotKey,
                              "aspect-square"
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </>
      )}
    </div>
  );
}
