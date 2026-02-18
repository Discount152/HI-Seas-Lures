import Link from "next/link";
import { buttonClasses } from "@/components/ui";

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto text-center py-20 px-4">
      <h1 className="text-3xl font-semibold text-slate-900 mb-4">About Us</h1>
      <p className="text-lg text-slate-500 mb-6">Coming soon</p>
      <p className="text-sm text-slate-500 mb-8">
        We design soft plastic baits for Benelux waters—perch, zander, pike. Premium colors, fast shipping, no fuss.
      </p>
      <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
        Back to Home
      </Link>
    </div>
  );
}
