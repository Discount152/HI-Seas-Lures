import Link from "next/link";
import { buttonClasses, Container } from "@/components/ui";

export default function ColorsPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-semibold text-slate-900 mb-4">Color Library</h1>
          <p className="text-slate-600 mb-6">Coming soon. Color choice is available on product pages.</p>
          <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
            Back to Home
          </Link>
        </div>
      </Container>
    </div>
  );
}
