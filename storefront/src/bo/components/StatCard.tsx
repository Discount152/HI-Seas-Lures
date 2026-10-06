import { cn } from "@/bo/lib/cn";

export default function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className={cn("panel-glow rounded-2xl p-4")}>
      <div className="text-xs muted">{label}</div>
      <div className="mt-1 text-lg font-semibold text-white">{value}</div>
    </div>
  );
}

