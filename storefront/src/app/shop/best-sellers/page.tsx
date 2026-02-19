export const dynamic = "force-dynamic";

export default function BestSellersPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 px-6 py-16 space-y-6">
      <h1 className="text-3xl font-semibold">Best Sellers</h1>
      <p className="text-slate-600">
        This view will list the top ten selling products from the past fourteen
        days, including their best-performing color variants.
      </p>
    </div>
  );
}
