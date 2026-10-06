import { orderStatusClasses, orderStatusLabel } from "@/components/account/utils";
import type { OrderSummary } from "@/lib/api";

type Props = {
  order: OrderSummary;
  first?: boolean;
};

export default function OrderRow({ order, first }: Props) {
  const itemSummary = order.items.map((item) => `${item.quantity}× ${item.product_name}`).join(" · ");

  return (
    <div
      className={`flex items-center gap-4 py-4 ${first ? "pt-0" : "border-t border-slate-200/70"}`}
    >
      <div className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-slate-200 to-slate-100 text-slate-400">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[26px] w-[26px]">
          <path d="M2 12c3-4 7-6 11-6 3 0 6 1 9 3-3 2-6 3-9 3-4 0-8-2-11-3Z" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="7" cy="11" r="1" />
          <path d="M20 9c1 1 1 5 0 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[14.5px] font-semibold text-slate-900">
          Order #{order.id}
          <span className="ml-2 text-[13px] font-normal text-slate-500">
            {new Date(order.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
        <div className="mt-0.5 truncate text-[13px] text-slate-500">{itemSummary}</div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${orderStatusClasses(order.status)}`}>
          {orderStatusLabel(order.status)}
        </span>
        <span className="text-[14.5px] font-bold text-slate-900">{order.total_formatted}</span>
      </div>
    </div>
  );
}
