/**
 * Resolve canonical nav copy keys from legacy BO overrides without overwriting
 * explicit customizations on the new keys.
 */
export function applyNavCopyAliases(
  merged: Record<string, string>,
  overrideKeys: Set<string>
): void {
  if (!overrideKeys.has("nav.about") && overrideKeys.has("nav.story")) {
    merged["nav.about"] = merged["nav.story"] ?? merged["nav.about"];
  }
  if (!overrideKeys.has("nav.about_url") && overrideKeys.has("nav.story_url")) {
    merged["nav.about_url"] = merged["nav.story_url"] ?? merged["nav.about_url"];
  }
  if (!overrideKeys.has("nav.about") && overrideKeys.has("nav.about_us")) {
    merged["nav.about"] = merged["nav.about_us"] ?? merged["nav.about"];
  }
  if (!overrideKeys.has("nav.stories") && overrideKeys.has("nav.field_notes")) {
    merged["nav.stories"] = merged["nav.field_notes"] ?? merged["nav.stories"];
  }
  if (!overrideKeys.has("nav.stories_url") && overrideKeys.has("nav.field_notes_url")) {
    merged["nav.stories_url"] = merged["nav.field_notes_url"] ?? merged["nav.stories_url"];
  }
}
