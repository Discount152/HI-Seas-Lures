"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export type SummaryKpiCardProps = {
  title: string;
  subtitle?: string;
  value: React.ReactNode;
  delta?: string | null;
  deltaClassName?: string;
  compareLabel?: string;
  headerAction?: React.ReactNode;
  valueSuffix?: React.ReactNode;
  children?: React.ReactNode;
};

export function SummaryKpiCard({
  title,
  subtitle,
  value,
  delta,
  deltaClassName,
  compareLabel = "vs previous period",
  headerAction,
  valueSuffix,
  children,
}: SummaryKpiCardProps) {
  const deltaUp = deltaClassName?.includes("green") || deltaClassName?.includes("emerald") || delta?.startsWith("+");
  const deltaDown = deltaClassName?.includes("red") || delta?.startsWith("-");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{title}</CardTitle>
            {subtitle != null ? <CardDescription>{subtitle}</CardDescription> : null}
          </div>
          {headerAction}
        </div>
      </CardHeader>
      <CardContent>
        <div className="kpi-value flex items-baseline gap-1">
          {value}
          {valueSuffix}
        </div>
        {delta != null ? (
          <div className="kpi-row">
            <span className={`delta ${deltaUp ? "up" : deltaDown ? "down" : ""}`}>{delta}</span>
            <span className="delta-note">{compareLabel}</span>
          </div>
        ) : null}
        {children != null ? <div className="mt-4">{children}</div> : null}
      </CardContent>
    </Card>
  );
}
