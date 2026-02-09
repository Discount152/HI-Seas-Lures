"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { HomeData } from "@/lib/api";
import { fetchHome } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import ProductCard from "@/components/ProductCard";

const BUILDER_MAPPING: Record<string, Record<string, string>> = {
  freshwater: {
    perch: "curly_tail_grub",
    zander: "paddletail",
    pike: "paddletail",
    allround: "curly_tail_grub",
  },
  saltwater: {
    perch: "shrimp",
    zander: "shrimp",
    pike: "paddletail",
    allround: "shrimp",
  },
};

const SHAPE_NAMES: Record<string, string> = {
  curly_tail_grub: "Curly Tail Grub",
  bloodworm: "Bloodworm",
  silverfish: "Silverfish",
  shrimp: "Shrimp",
  paddletail: "Paddletail",
  crab: "Crab",
};

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [water, setWater] = useState<string | null>(null);
  const [species, setSpecies] = useState<string | null>(null);

  useEffect(() => {
    fetchHome().then(setData).catch(console.error);
  }, []);

  const recommendedSlug =
    water && species
      ? BUILDER_MAPPING[water]?.[species] ?? "curly_tail_grub"
      : null;

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
      </div>
    );
  }

  return (
    <>
      {/* HERO BAND */}
      <section className="w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] bg-black py-10 md:py-12">
        <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Hero panel */}
            <div className="lg:col-span-8">
              <div className="relative rounded-2xl overflow-hidden h-72 md:h-80 lg:h-[22rem] bg-black">
                <img
                  src={djangoMediaUrl("/static/store/images/banner-image.png")}
                  alt="Fishing lures banner"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/45 flex flex-col justify-center items-center text-center p-7 md:p-10">
                  <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl leading-[1.05] tracking-tight font-semibold">
                    Find your perfect bait.
                  </h1>
                  <p className="muted text-sm sm:text-base md:text-lg mt-3">
                    Hawaiian design, global success.
                  </p>
                  <div className="flex flex-wrap gap-3 mt-5 justify-center">
                    <a href="#builder" className="px-5 py-2.5 rounded font-medium transition-colors btn-grad">
                      Start the Builder
                    </a>
                  </div>
                </div>
              </div>

              {/* Builder */}
              <section id="builder" className="mt-4 scroll-mt-24">
                <div className="card rounded-2xl p-7 md:p-8 max-w-3xl">
                  <h2 className="text-xl font-semibold tracking-tight mb-3 uppercase tracking-wide muted">
                    Where do you fish?
                  </h2>
                  <p className="muted text-sm md:text-base mb-5">
                    Answer a few questions and we&apos;ll recommend a bait shape.
                  </p>
                  <div className="space-y-6">
                    {/* Water type */}
                    <div>
                      <label className="text-xs uppercase tracking-wide muted block mb-3">
                        Where do you fish?
                      </label>
                      <div className="grid grid-cols-2 gap-4">
                        {["freshwater", "saltwater"].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setWater(w)}
                            className={`flex flex-col rounded-lg border overflow-hidden hover:bg-white/10 transition-colors text-left ${
                              water === w
                                ? "ring-2 ring-white/40 border-white/20"
                                : "border-white/20"
                            }`}
                          >
                            <div className="h-24 bg-white/5 flex items-center justify-center">
                              <svg className="w-12 h-12 muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
                                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                                <path d="M2 17l10 5 10-5" />
                              </svg>
                            </div>
                            <span className="py-2.5 px-3 font-medium text-sm capitalize">{w}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Species */}
                    <div>
                      <label className="text-xs uppercase tracking-wide muted block mb-3">Target species?</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {["perch", "zander", "pike", "allround"].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSpecies(s)}
                            className={`flex flex-col rounded-lg border overflow-hidden hover:bg-white/10 transition-colors text-left ${
                              species === s
                                ? "ring-2 ring-white/40 border-white/20"
                                : "border-white/20"
                            }`}
                          >
                            <div className="h-20 bg-white/5 flex items-center justify-center">
                              <svg className="w-10 h-10 muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
                                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                              </svg>
                            </div>
                            <span className="py-2.5 px-2 font-medium text-xs capitalize">{s === "allround" ? "All-round" : s}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Builder result */}
                  {recommendedSlug && (
                    <div className="mt-6 pt-4 border-t border-white/10">
                      <p className="muted text-sm">Recommended shape:</p>
                      <p className="font-semibold mt-1">
                        {SHAPE_NAMES[recommendedSlug] ?? recommendedSlug}
                      </p>
                      <Link
                        href={`/shop?shape=${recommendedSlug}#shape-${recommendedSlug}`}
                        className="inline-block mt-4 px-6 py-3 rounded-lg font-semibold btn-grad"
                      >
                        VIEW RECOMMENDED BAITS
                      </Link>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT: Sidebar */}
            <div className="lg:col-span-4 flex flex-col space-y-4">
              <div className="card rounded-2xl p-5 md:p-6">
                <h3 className="text-lg font-semibold tracking-tight text-center">Limited Drop</h3>
                {data.limited_drop_product ? (
                  <>
                    <p className="muted text-xs mt-2 uppercase tracking-widest text-center font-bold">LIVE NOW!</p>
                    <div className="mt-3 mb-3 w-full rounded-lg bg-white/10 border border-white/10 overflow-hidden">
                      <Link href={`/products/${data.limited_drop_product.slug}`}>
                        <img
                          src={djangoMediaUrl(data.limited_drop_product.image_url || "/static/store/images/banner-image.png")}
                          alt={data.limited_drop_product.name}
                          className="block w-full h-auto object-contain opacity-80"
                        />
                      </Link>
                    </div>
                    <div className="mt-2 text-sm muted text-center">{data.limited_drop_product.name}</div>
                    <Link href="/limited" className="inline-block w-full text-center px-5 py-2.5 rounded-lg font-semibold transition-opacity btn-grad">
                      SHOP LIMITED DROP
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="muted text-sm mt-1">No drop live right now.</p>
                    <div className="mt-3 mb-3 w-full rounded-lg bg-white/10 border border-white/10 overflow-hidden">
                      <img
                        src={djangoMediaUrl("/static/store/images/limited-drop-placeholder.png")}
                        alt="Coming soon"
                        className="block w-full h-auto object-contain"
                      />
                    </div>
                    <Link href="/limited" className="inline-block w-full text-center px-5 py-2.5 rounded font-medium transition-colors btn-grad">
                      View limited
                    </Link>
                  </>
                )}
              </div>
              <div className="card rounded-2xl p-5 md:p-6">
                <p className="text-sm font-medium text-center">
                  Free shipping over {data.free_shipping_threshold_formatted ?? "€50.00"}
                </p>
                <div className="mt-3 mb-4 w-full rounded-lg bg-white/10 border border-white/10 overflow-hidden">
                  <img
                    src={djangoMediaUrl("/static/store/images/banner-image.png")}
                    alt=""
                    className="block w-full h-auto object-contain opacity-80"
                  />
                </div>
                <Link href="/bundles" className="inline-block w-full text-center px-5 py-2.5 rounded font-medium transition-colors btn-grad">
                  SHOP BUNDLES
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SHOP BY SHAPE */}
      <section className="mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold uppercase tracking-wide">Shop by Shape</h2>
            <p className="muted text-sm mt-1">Choose a shape, then pick your color.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {data.shapes.map((s) => (
            <Link
              key={s.slug}
              href={`/shop?shape=${s.slug}`}
              className="card rounded-2xl p-4 hover:translate-y-[-2px] transition block"
            >
              <div className="rounded-xl h-28 bg-white/5 border border-white/10 flex items-center justify-center">
                <svg className="w-12 h-12 muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                </svg>
              </div>
              <div className="mt-3">
                <div className="font-medium">{s.name}</div>
                <div className="muted text-xs mt-1">{s.tagline}</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {s.tags.map((tag) => (
                    <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 muted">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* BESTSELLERS */}
      <section id="bestsellers" className="mt-12 scroll-mt-24">
        <div className="flex items-end gap-4">
          <div>
            <h3 className="text-xl font-semibold">Top Selling</h3>
            <p className="muted text-sm mt-1">Customer favorites, updated regularly.</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.featured.length > 0 ? (
            data.featured.map((p) => <ProductCard key={p.id} product={p} />)
          ) : (
            <div className="muted text-sm col-span-full">No products yet.</div>
          )}
        </div>
      </section>

      {/* STORIES TEASER */}
      <section className="mt-12">
        <div className="flex items-end gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold">Stories from the Water</h2>
            <p className="muted text-sm mt-1">See how others fish our baits.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-square rounded-xl bg-white/10 border border-white/10 flex items-center justify-center muted text-sm">
              Story
            </div>
          ))}
        </div>
        <div className="mt-4 text-center">
          <Link href="/stories" className="inline-block px-5 py-2.5 border border-white/30 rounded font-medium hover:bg-white/10 transition-colors">
            See all stories
          </Link>
        </div>
      </section>

      {/* ABOUT PREVIEW */}
      <section className="mt-12 pt-8 border-t" style={{ borderColor: "var(--border)" }}>
        <p className="muted text-sm max-w-xl">
          We design soft plastic baits for Benelux waters—perch, zander, pike. Premium colors, fast shipping, no fuss.
        </p>
        <Link href="/about" className="inline-block mt-3 text-sm font-medium border-b border-white/30 hover:border-white/60 transition-colors">
          Learn more
        </Link>
      </section>
    </>
  );
}
