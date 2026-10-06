import Link from "next/link";

export default function BoNotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <h2 className="text-xl font-semibold text-gray-900">Page not found</h2>
      <p className="text-gray-500 text-sm">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link href="/bo/dashboard" className="btn btn-primary">
        Back to dashboard
      </Link>
    </div>
  );
}
