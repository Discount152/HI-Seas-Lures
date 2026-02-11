const year = new Date().getFullYear();

const sections = [
  {
    title: "Shop",
    links: [
      { label: "All Lures", href: "/shop" },
      { label: "Limited Drops", href: "/limited" },
      { label: "Bundles", href: "/bundles" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Stories", href: "/stories" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Shipping", href: "/support/shipping" },
      { label: "Returns", href: "/support/returns" },
      { label: "FAQ", href: "/support/faq" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 bg-slate-950 text-white">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 py-16 grid gap-12 md:grid-cols-[2fr_3fr]">
        <div className="space-y-5">
          <h2 className="text-2xl font-semibold">HI Seas Lures</h2>
          <p className="text-sm text-white/65 leading-relaxed max-w-sm">
            Premium soft plastics engineered for cold-water predators. Designed
            in Hawai&apos;i, tuned for Benelux anglers, trusted by crews that fish
            hard and demand more.
          </p>
          <div className="flex gap-4 text-white/70">
            <a href="https://instagram.com" aria-label="Instagram">
              IG
            </a>
            <a href="https://youtube.com" aria-label="YouTube">
              YT
            </a>
            <a href="https://tiktok.com" aria-label="TikTok">
              TT
            </a>
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {sections.map((section) => (
            <div key={section.title} className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-white/70">
                {section.title}
              </h3>
              <ul className="space-y-2 text-sm text-white/60">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="transition hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-xs text-white/50">
            &copy; {year} HI Seas Lures. Built with Django &amp; Next.js.
          </span>
          <div className="flex gap-4 text-xs text-white/50">
            <a href="/privacy" className="hover:text-white">
              Privacy
            </a>
            <a href="/terms" className="hover:text-white">
              Terms
            </a>
            <a href="/support" className="hover:text-white">
              Support
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
