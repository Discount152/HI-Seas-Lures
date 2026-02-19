import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";

export default function ContactPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Contact"
        subtitle="Get in touch"
        imageSrc="/images/contact-hero.png"
        imageClassName="object-[center_62%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-float)] md:p-12">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Coming soon</h2>
          <p className="text-slate-600 mb-6">
            We’re setting up a simple way to reach us. In the meantime, you can
            browse the shop or use the Bait Builder to find the right baits.
          </p>
          <Link
            href="/"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            Back to Home
          </Link>
        </div>
      </Container>
    </div>
  );
}
