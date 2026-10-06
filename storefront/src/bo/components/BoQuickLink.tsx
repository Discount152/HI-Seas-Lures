import Link from "next/link";
import { cn } from "@/bo/lib/cn";

type Props = {
  href: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  tint?: "teal" | "indigo" | "amber";
};

const tintClass = {
  teal: "act-up",
  indigo: "act-down",
  amber: "act-up",
} as const;

export default function BoQuickLink({ href, title, description, icon, tint = "teal" }: Props) {
  return (
    <Link href={href} className="card block h-full" style={{ textDecoration: "none" }}>
      <span className={cn("act-ic", tintClass[tint])}>{icon}</span>
      <div className="qname">{title}</div>
      <div className="qdesc">{description}</div>
    </Link>
  );
}
