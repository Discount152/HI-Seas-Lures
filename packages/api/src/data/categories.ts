/**
 * Static categories (from store/categories.py)
 */
export const CATEGORIES = [
  { slug: "grubs", name: "Grubs", keywords: ["grub"] },
  { slug: "silverfish", name: "Silverfish", keywords: ["silverfish"] },
  { slug: "bloodworms", name: "Bloodworms", keywords: ["bloodworm"] },
] as const;

export const CATEGORY_BY_SLUG = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
) as Record<string, (typeof CATEGORIES)[number]>;
