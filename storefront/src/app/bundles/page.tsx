import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { buttonClasses } from "@/components/ui";
import { SHOP_HERO_IMAGE } from "@/app/shop/constants";

export default function BundlesPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Bundles"
        subtitle="Curated sets for your next session"
        imageSrc={SHOP_HERO_IMAGE}
        imageClassName="object-[center_45%]"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-float)] md:p-12">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Coming soon</h2>
          <p className="text-slate-600 mb-6">
            We’re putting together bundle options so you can grab a ready-made set
            and go. Check back soon.
          </p>
          <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
            Back to Home
          </Link>
        </div>
      </Container>
    </div>
  );
}
