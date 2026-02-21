import { Instagram, Facebook } from "lucide-react";
import Container from "@/components/ui/Container";

const year = new Date().getFullYear();

const sections = [
  {
    title: "Shop",
    links: [
      { label: "All Lures", href: "/shop" },
      { label: "Categories", href: "/category" },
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
      <Container className="py-16 grid gap-12 md:grid-cols-[2fr_3fr]">
        <div className="space-y-5">
          <h2 className="text-2xl font-semibold">HI Seas Lures</h2>
          <p className="text-sm text-white/65 leading-relaxed max-w-sm">
            Premium soft plastics for cold-water predators. Hawaiʻi-developed,
            Netherlands-proven.
          </p>
          <div className="flex gap-4 text-white/70">
            <a
              href="https://instagram.com"
              aria-label="Instagram"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center transition hover:text-white"
            >
              <Instagram size={22} strokeWidth={1.5} />
            </a>
            <a
              href="https://facebook.com"
              aria-label="Facebook"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center transition hover:text-white"
            >
              <Facebook size={22} strokeWidth={1.5} />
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
                      className="min-h-[44px] flex items-center transition hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-xs text-white/50">
            &copy; {year} HI Seas Lures. Built with Django &amp; Next.js.
          </span>
          <div className="flex gap-4 text-xs text-white/50">
            <a href="/privacy" className="hover:text-white min-h-[44px] flex items-center">
              Privacy
            </a>
            <a href="/terms" className="hover:text-white min-h-[44px] flex items-center">
              Terms
            </a>
            <a href="/support" className="hover:text-white min-h-[44px] flex items-center">
              Support
            </a>
          </div>
        </Container>
      </div>
    </footer>
  );
}
