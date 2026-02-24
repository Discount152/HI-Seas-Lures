import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { buttonClasses } from "@/components/ui";

export default function HelpPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Help"
        subtitle="FAQs and support"
        imageSrc="/images/shop-hero.png"
        imageClassName="object-center"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <div className="grid gap-8 md:grid-cols-2">
          <section className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Shipping</h2>
            <p className="text-slate-600 text-sm mb-4">
              We ship with PostNL in the Netherlands and offer international delivery. Free shipping over €50.
            </p>
            <Link href="/contact" className="text-sm font-medium text-slate-700 hover:text-slate-900 underline">
              Contact us about shipping
            </Link>
          </section>
          <section className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Returns</h2>
            <p className="text-slate-600 text-sm mb-4">
              Need to return an item? Request a return from your account orders.
            </p>
            <Link href="/account/returns" className="text-sm font-medium text-slate-700 hover:text-slate-900 underline">
              Request a return
            </Link>
          </section>
        </div>
        <div className="mt-8 rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">FAQ</h2>
          <p className="text-slate-600 text-sm mb-4">
            Common questions about orders, shipping, and products. For more, get in touch.
          </p>
          <Link href="/contact" className={buttonClasses({ variant: "secondary", size: "sm" })}>
            Contact us
          </Link>
        </div>
      </Container>
    </div>
  );
}
