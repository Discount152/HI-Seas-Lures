import Link from "next/link";
import { buttonClasses } from "@/components/ui";

export default function ColorsPage() {
  return (
    <div className="max-w-2xl mx-auto text-center py-20 px-4">
      <h1 className="text-3xl font-semibold text-slate-900 mb-4">Color Library</h1>
      <p className="text-lg text-slate-500 mb-6">Coming soon</p>
      <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
        Back to Home
      </Link>
    </div>
  );
}
