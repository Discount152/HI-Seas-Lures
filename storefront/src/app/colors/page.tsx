import Link from "next/link";
import { buttonClasses, Container } from "@/components/ui";

/** Color Library — out of scope for layout rollout; page to be removed. Exception layout for consistency until then. */
export default function ColorsPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <div className="max-w-md mx-auto text-center">
          <h1 className="text-2xl font-semibold text-slate-900 mb-4">Color Library</h1>
          <p className="text-slate-500 mb-6">Coming soon. Color choice is on each product.</p>
          <Link href="/shop" className={buttonClasses({ variant: "secondary", size: "md" })}>
            Back to Shop
          </Link>
        </div>
      </Container>
    </div>
  );
}
