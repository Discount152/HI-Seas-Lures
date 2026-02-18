import Link from "next/link";
import { buttonClasses, Container, Section } from "@/components/ui";

const highlights = [
  "Ultra-responsive tail action that stays lively in cold water",
  "Tough formula built for repeated strikes",
  "Colorways refined through real world testing",
];

export default function ValueSection() {
  return (
    <Section tone="dark" size="feature">
      <Container>
        <div className="grid items-center gap-12 px-6 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-[0_40px_80px_-40px_rgba(14,23,43,0.8)]">
          <img
            src="/images/value-section-banner.png"
            alt="Beach sunset with fishing rod and anglers on the shore"
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/60 via-slate-900/10 to-transparent" />
        </div>

        <div className="space-y-6">
          <p className="text-xs uppercase tracking-[0.35em] text-white/60">
            Born on the shores of Oahu
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold leading-tight">
            From the reef to the river, built to bite.
          </h2>
          <p className="text-slate-300 text-sm sm:text-base">
            Every HI Seas Lure is designed with success in mind. Clean swim,
            responsive tail action, and a profile predators commit to. Developed
            in Hawaii, refined in The Netherlands, and tested where it matters:
            on the water.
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

          <Link
            href="/about"
            className={buttonClasses({ variant: "primaryInvert", size: "md" })}
          >
            Explore our process
          </Link>
        </div>
        </div>
      </Container>
    </Section>
  );
}
