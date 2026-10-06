"use client";

import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";

export default function ContactPage() {
  const heroTitle = useCopy("contact.hero.title", "Contact");
  const heroSubtitle = useCopy("contact.hero.subtitle", "Get in touch");
  const bodyHeading = useCopy("contact.body.heading", "Coming soon");
  const bodyBody = useCopy(
    "contact.body.body",
    "We're setting up a simple way to reach us. In the meantime, you can browse the shop or use the Lure Finder to find the right baits."
  );
  const bodyCta = useCopy("contact.body.cta", "Back to Home");

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={heroTitle}
        subtitle={heroSubtitle}
        slot="contact_hero"
        imageClassName="object-[center_62%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-float)] md:p-12">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">{bodyHeading}</h2>
          <p className="text-slate-600 mb-6">{bodyBody}</p>
          <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
            {bodyCta}
          </Link>
        </div>
      </Container>
    </div>
  );
}
