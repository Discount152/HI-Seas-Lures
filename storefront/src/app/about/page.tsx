import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto text-center py-20">
      <h1 className="text-3xl font-semibold mb-4">About Us</h1>
      <p className="muted text-lg mb-6">Coming soon</p>
      <p className="muted text-sm mb-8">
        We design soft plastic baits for Benelux waters—perch, zander, pike. Premium colors, fast shipping, no fuss.
      </p>
      <Link href="/" className="px-6 py-3 border border-white/20 rounded font-medium hover:bg-white/10">
        Back to Home
      </Link>
    </div>
  );
}
