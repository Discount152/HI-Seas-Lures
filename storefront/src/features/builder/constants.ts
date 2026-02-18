/**
 * Builder page constants — species, depth/current options, and shared styles.
 * All colors and surfaces use the site design tokens (see globals.css).
 */

export type SpeciesOption = {
  id: string;
  name: string;
  slug: string;
  image?: string;
};

export type DepthCurrentOption = {
  id: string;
  name: string;
  slug: string;
  image?: string;
};

export const FRESH_WATER_SPECIES: SpeciesOption[] = [
  { id: "pike", name: "Pike", slug: "pike" },
  { id: "zander", name: "Zander", slug: "zander" },
  { id: "perch", name: "Perch", slug: "perch" },
  { id: "catfish", name: "Catfish", slug: "catfish" },
  { id: "carp", name: "Carp", slug: "carp" },
  { id: "bream", name: "Bream", slug: "bream" },
  { id: "rainbow_trout", name: "Rainbow Trout", slug: "rainbow_trout" },
  { id: "brown_trout", name: "Brown Trout", slug: "brown_trout" },
];

export const SALT_WATER_SPECIES: SpeciesOption[] = [
  { id: "seabass", name: "Seabass", slug: "seabass" },
  { id: "mackerel", name: "Mackerel", slug: "mackerel" },
  { id: "cod", name: "Cod", slug: "cod" },
  { id: "flatfish", name: "Flatfish", slug: "flatfish" },
  { id: "mullet", name: "Mullet", slug: "mullet" },
  { id: "sea_trout", name: "Sea trout", slug: "sea_trout" },
];

export const DEPTH_CURRENT_OPTIONS: DepthCurrentOption[] = [
  { id: "shallow_slow", name: "Shallow/slow", slug: "shallow_slow" },
  { id: "mid_steady", name: "Mid/steady", slug: "mid_steady" },
  { id: "deep_fast", name: "Deep/fast", slug: "deep_fast" },
];

export const WATER_TYPE_SLUGS = {
  FRESH_WATER: "fresh_water",
  SALT_WATER: "salt_water",
} as const;

export type WaterType = (typeof WATER_TYPE_SLUGS)[keyof typeof WATER_TYPE_SLUGS];

// ── Surfaces (unified palette) ─────────────────────────────────
// Canvas  surface-wash (globals) or bg-slate-50
// Panel   bg-white + border-slate-200/70 + shadow-float
// Well    bg-slate-100/80 + ring-slate-200/70
// Cards   bg-white + ring; selected uses brand accent

/** Well: inset area behind card grids inside the panel */
export const WELL_CLASS =
  "mt-8 rounded-[var(--radius-card)] bg-slate-100/80 ring-1 ring-slate-200/70 p-8 sm:p-10";

/** Option card base (white on well) */
export const OPTION_CARD_BASE =
  "rounded-[var(--radius-card)] bg-white ring-1 ring-slate-200/70 text-slate-900";

/** Option card selected — brand accent ring (WaterTypeCard) */
export const OPTION_CARD_SELECTED =
  "ring-2 ring-[var(--brand-indigo)] bg-indigo-50/50 shadow-[var(--shadow-float)]";

/** Option card selected — softer for smaller cards (Species/Depth) */
export const OPTION_CARD_SELECTED_SOFT =
  "ring-2 ring-[var(--brand-indigo)] bg-indigo-50/50 shadow-[var(--shadow-soft)]";

/** Option card hover (WaterTypeCard) */
export const OPTION_CARD_HOVER =
  "transition-shadow duration-200 hover:shadow-[var(--shadow-soft)] hover:-translate-y-[2px] transition-transform hover:ring-slate-300";

/** Option card hover (Species/Depth) */
export const OPTION_CARD_HOVER_SOFT =
  "hover:bg-slate-50 transition-colors transition-shadow duration-200 hover:shadow-[var(--shadow-soft)]";
