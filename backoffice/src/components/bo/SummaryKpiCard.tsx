"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export type SummaryKpiCardProps = {
  title: string;
  subtitle?: string;
  value: React.ReactNode;
  delta?: string | null;
  deltaClassName?: string;
  compareLabel?: string;
  headerAction?: React.ReactNode;
  valueSuffix?: React.ReactNode;
  /** Optional content below the delta line (e.g. breakdown bars) */
  children?: React.ReactNode;
};

export function SummaryKpiCard({
  title,
  subtitle,
  value,
  delta,
  deltaClassName = "text-gray-500",
  compareLabel = "vs previous period",
  headerAction,
  valueSuffix,
  children,
}: SummaryKpiCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            {subtitle != null && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          {headerAction != null && <div className="flex items-center">{headerAction}</div>}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900 flex items-baseline gap-1">
          {value}
          {valueSuffix}
        </div>
        {delta != null && (
          <div className="mt-2 flex items-center gap-1 text-sm">
            <span className={deltaClassName}>{delta}</span>
            <span className="text-gray-500">{compareLabel}</span>
          </div>
        )}
        {children != null && <div className="mt-4">{children}</div>}
      </CardContent>
    </Card>
  );
}
