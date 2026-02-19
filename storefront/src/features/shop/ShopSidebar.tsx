"use client";

import Link from "next/link";
import type { TagsByCategory } from "@/lib/api";

const SHAPES = [
  { slug: "curly_tail_grub", name: "Curly Tail Grub" },
  { slug: "bloodworm", name: "Bloodworm" },
  { slug: "silverfish", name: "Silverfish" },
  { slug: "shrimp", name: "Shrimp" },
  { slug: "paddletail", name: "Paddletail" },
  { slug: "crab", name: "Crab" },
];

type FilterParams = {
  shape: string;
  water_type: string;
  species: string[];
  depth_current: string[];
};

function buildFilterUrl(
  base: FilterParams,
  updates: Partial<{
    shape: string;
    water_type: string;
    species: string[];
    depth_current: string[];
  }>
): string {
  const params = new URLSearchParams();
  const shape = updates.shape !== undefined ? updates.shape : base.shape;
  const water_type = updates.water_type !== undefined ? updates.water_type : base.water_type;
  const species = updates.species !== undefined ? updates.species : base.species;
  const depth_current = updates.depth_current !== undefined ? updates.depth_current : base.depth_current;

  if (shape) params.set("shape", shape);
  if (water_type) params.set("water_type", water_type);
  if (species.length) params.set("species", species.join(","));
  if (depth_current.length) params.set("depth_current", depth_current.join(","));
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

function toggleInList(current: string[], slug: string): string[] {
  if (current.includes(slug)) return current.filter((s) => s !== slug);
  return [...current, slug];
}

type Props = {
  tags: TagsByCategory | null;
  filterParams: FilterParams;
  onClose?: () => void;
};

export default function ShopSidebar({ tags, filterParams, onClose }: Props) {
  const waterTypes = tags?.water_type ?? [];
  const speciesList = tags?.species ?? [];
  const environments = tags?.depth_current ?? [];

  const linkClass =
    "block py-1.5 px-2 rounded text-sm transition-colors hover:bg-slate-100 text-slate-700 hover:text-slate-900";
  const activeClass = "font-medium text-slate-900 bg-slate-100";

  return (
    <aside className="flex flex-col gap-6" onClick={onClose}>
      {/* Water Type - always show section */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Water Type
        </h3>
        {waterTypes.length > 0 ? (
          <ul className="space-y-0.5">
            {waterTypes.map((t) => (
              <li key={t.slug}>
                <Link
                  href={buildFilterUrl(filterParams, { water_type: filterParams.water_type === t.slug ? "" : t.slug })}
                  className={`${linkClass} ${filterParams.water_type === t.slug ? activeClass : ""}`}
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400 py-1">No options yet</p>
        )}
      </div>

      {/* Shape */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Shape
        </h3>
        <ul className="space-y-0.5">
          {SHAPES.map((s) => (
            <li key={s.slug}>
              <Link
                href={buildFilterUrl(filterParams, { shape: filterParams.shape === s.slug ? "" : s.slug })}
                className={`${linkClass} ${filterParams.shape === s.slug ? activeClass : ""}`}
              >
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Species - always show section */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Species
        </h3>
        {speciesList.length > 0 ? (
          <ul className="space-y-0.5">
            {speciesList.map((t) => {
              const active = filterParams.species.includes(t.slug);
              const newSpecies = toggleInList(filterParams.species, t.slug);
              return (
                <li key={t.slug}>
                  <Link
                    href={buildFilterUrl(filterParams, { species: newSpecies })}
                    className={`${linkClass} ${active ? activeClass : ""}`}
                  >
                    {t.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-400 py-1">No options yet</p>
        )}
      </div>

      {/* Environment (Depth & Current) - always show section */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Environment
        </h3>
        {environments.length > 0 ? (
          <ul className="space-y-0.5">
            {environments.map((t) => {
              const active = filterParams.depth_current.includes(t.slug);
              const newDepth = toggleInList(filterParams.depth_current, t.slug);
              return (
                <li key={t.slug}>
                  <Link
                    href={buildFilterUrl(filterParams, { depth_current: newDepth })}
                    className={`${linkClass} ${active ? activeClass : ""}`}
                  >
                    {t.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-400 py-1">No options yet</p>
        )}
      </div>

      <Link
        href="/shop"
        className="text-sm text-slate-500 hover:text-slate-900 underline mt-2"
      >
        Clear all filters
      </Link>
    </aside>
  );
}

export { buildFilterUrl, type FilterParams };
