import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";

export default function BundlesPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Bundles"
        subtitle="Curated sets for every trip"
        imageSrc="/images/shop-hero.png"
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-float)] text-center md:p-12">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Coming soon</h2>
          <p className="text-slate-600 mb-6">Bundles are on the way. Use the Bait Builder to build your own in the meantime.</p>
          <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
            Back to Home
          </Link>
        </div>
      </Container>
    </div>
  );
}
