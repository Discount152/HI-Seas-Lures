"use client";

import { useId } from "react";
import { BoKpiCard, DeltaDown, DeltaUp } from "./BoKpiCard";
import { cn } from "@/bo/lib/cn";

export type SummaryKpiCardProps = {
  className?: string;
  title: string;
  subtitle?: string;
  value: React.ReactNode;
  delta?: string | null;
  deltaDirection?: "up" | "down" | "neutral";
  /** @deprecated use deltaDirection */
  deltaClassName?: string;
  compareLabel?: string;
  headerAction?: React.ReactNode;
  valueSuffix?: React.ReactNode;
  sparkline?: React.ReactNode;
  children?: React.ReactNode;
};

export function SummaryKpiCard({
  className,
  title,
  subtitle,
  value,
  delta,
  deltaDirection: deltaDirectionProp,
  deltaClassName,
  compareLabel = "vs previous period",
  headerAction,
  valueSuffix,
  sparkline,
  children,
}: SummaryKpiCardProps) {
  const deltaDirection =
    deltaDirectionProp ??
    (deltaClassName?.includes("green") || deltaClassName?.includes("emerald") || delta?.startsWith("+")
      ? "up"
      : deltaClassName?.includes("red") || delta?.startsWith("-")
        ? "down"
        : "neutral");

  const deltaNode =
    delta != null ? (
      deltaDirection === "up" ? (
        <DeltaUp>{delta.replace(/^\+/, "")}</DeltaUp>
      ) : deltaDirection === "down" ? (
        <DeltaDown>{delta.replace(/^-/, "")}</DeltaDown>
      ) : (
        <span className="delta">{delta}</span>
      )
    ) : null;

  return (
    <BoKpiCard className={className} title={title} subtitle={subtitle} chip={headerAction}>
      <div className="kpi-value">
        {value}
        {valueSuffix}
      </div>
      {deltaNode || compareLabel ? (
        <div className="kpi-row">
          {deltaNode}
          {compareLabel ? <span className="delta-note">{compareLabel}</span> : null}
        </div>
      ) : null}
      {children}
      {sparkline}
    </BoKpiCard>
  );
}

/** Minimal sparkline placeholder matching mock curve styling. */
export function SparkLine({ stroke = "#0d9488", fill = true }: { stroke?: string; fill?: boolean }) {
  const gradientId = useId();
  return (
    <svg className="spark" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden>
      {fill ? (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={stroke} stopOpacity=".18" />
              <stop offset="1" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0,30 L24,28 L48,31 L72,22 L96,25 L120,18 L144,20 L168,12 L192,15 L216,8 L240,6 L240,40 L0,40 Z" fill={`url(#${gradientId})`} />
        </>
      ) : null}
      <path
        d="M0,30 L24,28 L48,31 L72,22 L96,25 L120,18 L144,20 L168,12 L192,15 L216,8 L240,6"
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
