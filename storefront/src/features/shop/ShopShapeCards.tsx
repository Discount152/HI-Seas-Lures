"use client";

import Link from "next/link";
import { Card } from "@/components/ui";

const SHAPES = [
  { slug: "curly_tail_grub", name: "Curly Tail Grub", tagline: "Classic tail action" },
  { slug: "bloodworm", name: "Bloodworm", tagline: "Natural worm profile" },
  { slug: "silverfish", name: "Silverfish", tagline: "Flash and finesse" },
  { slug: "shrimp", name: "Shrimp", tagline: "Coastal favorite" },
  { slug: "paddletail", name: "Paddletail", tagline: "Strong thump" },
  { slug: "crab", name: "Crab", tagline: "Structure specialist" },
];

type Props = {
  activeShape?: string;
};

export default function ShopShapeCards({ activeShape = "" }: Props) {
  return (
    <section className="mb-10">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">Browse by shape</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {SHAPES.map((shape) => {
          const active = activeShape === shape.slug;
          return (
            <Link
              key={shape.slug}
              href={active ? "/shop" : `/shop?shape=${shape.slug}`}
              id={`shape-${shape.slug}`}
              className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 rounded-[var(--radius-card)]"
            >
              <Card
                tone="light"
                shadow="soft"
                hoverLift
                className={`h-full p-4 text-center transition ${active ? "ring-2 ring-slate-900" : ""}`}
              >
                <div className="font-medium text-slate-900">{shape.name}</div>
                <div className="mt-1 text-xs text-slate-500">{shape.tagline}</div>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
