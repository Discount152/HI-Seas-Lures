"use client";

import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";

const SECTION_SCROLL = "scroll-mt-28";

export default function SupportPage() {
  const heroTitle = useCopy("support.hero.title", "Support");
  const heroSubtitle = useCopy(
    "support.hero.subtitle",
    "Shipping, returns, and answers to common questions."
  );

  const shippingTitle = useCopy("support.shipping.title", "Shipping");
  const shippingBody = useCopy(
    "support.shipping.body",
    "We ship worldwide from Hawai'i. Orders are packed and dispatched within 1–2 business days, and you'll get tracking as soon as it's on the way."
  );

  const returnsTitle = useCopy("support.returns.title", "Returns");
  const returnsBody = useCopy(
    "support.returns.body",
    "Unused items can be returned within 30 days of delivery. Start a return from your account and we'll email you the next steps."
  );
  const returnsCta = useCopy("support.returns.cta", "Start a return");
  const returnsCtaUrl = useCopy("support.returns.cta_url", "/account/returns");

  const faqTitle = useCopy("support.faq.title", "FAQ");
  const faqIntro = useCopy("support.faq.intro", "Quick answers to the questions we hear most often.");
  const faqItems = [
    { q: useCopy("support.faq.q1", "How long does shipping take?"), a: useCopy("support.faq.a1", "") },
    { q: useCopy("support.faq.q2", "Can I change or cancel my order?"), a: useCopy("support.faq.a2", "") },
    { q: useCopy("support.faq.q3", "Do you restock limited drops?"), a: useCopy("support.faq.a3", "") },
  ].filter((item) => item.q && item.a);

  const contactTitle = useCopy("support.contact.title", "Need more help?");
  const contactBody = useCopy(
    "support.contact.body",
    "Can't find what you're looking for? Send us a note and we'll get back to you."
  );
  const contactCta = useCopy("support.contact.cta", "Contact us");
  const contactCtaUrl = useCopy("support.contact.cta_url", "/contact");

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={heroTitle}
        subtitle={heroSubtitle}
        slot="help_hero"
        imageClassName="object-center"
      />
      <Container className="mt-8 space-y-10 pb-12 md:mt-12">
        <section
          id="shipping"
          className={`${SECTION_SCROLL} rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] md:p-8`}
        >
          <h2 className="mb-3 text-lg font-semibold text-slate-900">{shippingTitle}</h2>
          <p className="text-sm leading-relaxed text-slate-600">{shippingBody}</p>
        </section>

        <section
          id="returns"
          className={`${SECTION_SCROLL} rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] md:p-8`}
        >
          <h2 className="mb-3 text-lg font-semibold text-slate-900">{returnsTitle}</h2>
          <p className="mb-4 text-sm leading-relaxed text-slate-600">{returnsBody}</p>
          <Link href={returnsCtaUrl} className={buttonClasses({ variant: "secondary", size: "sm" })}>
            {returnsCta}
          </Link>
        </section>

        <section
          id="faq"
          className={`${SECTION_SCROLL} rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] md:p-8`}
        >
          <h2 className="mb-2 text-lg font-semibold text-slate-900">{faqTitle}</h2>
          <p className="mb-6 text-sm text-slate-600">{faqIntro}</p>
          <dl className="space-y-5">
            {faqItems.map((item) => (
              <div key={item.q}>
                <dt className="text-sm font-semibold text-slate-900">{item.q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-600">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          className={`${SECTION_SCROLL} rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)] md:p-8`}
        >
          <h2 className="mb-2 text-lg font-semibold text-slate-900">{contactTitle}</h2>
          <p className="mb-4 text-sm leading-relaxed text-slate-600">{contactBody}</p>
          <Link href={contactCtaUrl} className={buttonClasses({ variant: "secondary", size: "sm" })}>
            {contactCta}
          </Link>
        </section>
      </Container>
    </div>
  );
}
