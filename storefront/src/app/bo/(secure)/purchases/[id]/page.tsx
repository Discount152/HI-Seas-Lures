import { redirect } from "next/navigation";

export default async function PurchaseDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/bo/finance/purchases/${id}`);
}
