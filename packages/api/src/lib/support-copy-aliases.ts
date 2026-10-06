/**
 * Resolve canonical support copy from legacy help.* BO overrides.
 */
export function applySupportCopyAliases(
  merged: Record<string, string>,
  overrideKeys: Set<string>
): void {
  const pairs: [string, string][] = [
    ["support.hero.title", "help.hero.title"],
    ["support.hero.subtitle", "help.hero.subtitle"],
    ["support.shipping.title", "help.shipping.title"],
    ["support.shipping.body", "help.shipping.body"],
    ["support.returns.title", "help.returns.title"],
    ["support.returns.body", "help.returns.body"],
    ["support.returns.cta", "help.returns.link"],
    ["support.faq.title", "help.faq.title"],
    ["support.faq.intro", "help.faq.body"],
    ["support.contact.cta", "help.faq.cta"],
  ];

  for (const [canonical, legacy] of pairs) {
    if (!overrideKeys.has(canonical) && overrideKeys.has(legacy)) {
      merged[canonical] = merged[legacy] ?? merged[canonical];
    }
  }

  if (!overrideKeys.has("nav.help_url") && overrideKeys.has("nav.help")) {
    const helpUrl = merged["nav.help_url"];
    if (helpUrl === "/help") {
      merged["nav.help_url"] = "/support";
    }
  }

  const lureFinderUrlKeys = [
    "footer.shop_lure_finder_url",
    "shop.empty.lure_finder_url",
    "shop.discovery.lure_finder_url",
    "home.hero.secondary_cta_url",
  ];
  for (const key of lureFinderUrlKeys) {
    const value = merged[key];
    if (typeof value === "string" && /^\/builder(\/|$)/i.test(value)) {
      merged[key] = value.replace(/^\/builder/i, "/lure-finder");
    }
  }

  applyNavCopyCoercion(merged);
}

/** Coerce stale public nav labels/URLs without requiring a BO re-save. */
function applyNavCopyCoercion(merged: Record<string, string>): void {
  if (merged["nav.help"]?.trim().toLowerCase() === "help") {
    merged["nav.help"] = "Support";
  }
  if (merged["nav.help_url"] === "/help") {
    merged["nav.help_url"] = "/support";
  }
  if (merged["nav.about"]?.trim().toLowerCase() === "about us") {
    merged["nav.about"] = "About";
  }
  if (merged["nav.stories"]?.trim().toLowerCase() === "field notes") {
    merged["nav.stories"] = "Stories";
  }
  if (merged["nav.story"]?.trim().toLowerCase() === "story") {
    merged["nav.story"] = "About";
  }
  if (merged["nav.story_url"] === "/stories") {
    merged["nav.story_url"] = "/about";
  }
  if (merged["nav.field_notes_url"] && !merged["nav.stories_url"]) {
    merged["nav.stories_url"] = merged["nav.field_notes_url"];
  }
}
