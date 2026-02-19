import { djangoMediaUrl } from "@/lib/django";

const highlights = [
  "Ultra-responsive tail action that stays lively in cold water",
  "Reinforced plastic formula built for repeated strikes",
  "Proven colorways tuned for Benelux predators",
];

export default function ValueSection() {
  return (
    <section className="bg-slate-950">
      <div className="grid gap-12 px-6 py-20 md:grid-cols-2 md:py-28 items-center text-white">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-[0_40px_80px_-40px_rgba(14,23,43,0.8)]">
          <img
            src={djangoMediaUrl("/static/store/images/banner-image.png")}
            alt="Underwater perspective of bait approaching predator fish"
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/60 via-slate-900/10 to-transparent" />
        </div>

        <div className="space-y-6">
          <p className="text-xs uppercase tracking-[0.35em] text-white/60">
            Developed off the Kona coast
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold leading-tight">
            Designed to trigger decisive strikes.
          </h2>
          <p className="text-slate-300 text-sm sm:text-base">
            Every HI Seas lure is tank-tested, scent-loaded, and field-proven
            before it ships. From resin colorways to hook channels, we obsess
            over details that convert curious follows into committed takes.
          </p>
          <ul className="space-y-3 text-sm text-slate-200">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <a
            href="/about"
            className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
          >
            Explore our process
          </a>
        </div>
      </div>
    </section>
  );
}
