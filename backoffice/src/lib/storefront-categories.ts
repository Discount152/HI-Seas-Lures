/**
 * Storefront categories (must match packages/api/src/data/categories.ts).
 * Used for promotion scope when scope_type is "categories".
 */
export const STOREFRONT_CATEGORIES = [
  { slug: "grubs", name: "Grubs" },
  { slug: "silverfish", name: "Silverfish" },
  { slug: "bloodworms", name: "Bloodworms" },
] as const;
