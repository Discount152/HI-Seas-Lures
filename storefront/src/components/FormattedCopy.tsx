"use client";

import { cn } from "@/lib/cn";

export type FormattedCopyProps = {
  /** Plain text; line breaks and tabs preserved with white-space: pre-wrap. */
  content: string;
  className?: string;
};

/**
 * Renders copy with line breaks and indentation preserved (no markdown).
 * Use for body/description fields edited with Enter and Ctrl+] in the back office.
 */
export default function FormattedCopy({ content, className }: FormattedCopyProps) {
  const trimmed = content?.trim() ?? "";
  if (!trimmed) return null;

  return (
    <div className={cn("whitespace-pre-wrap", className)}>
      {trimmed}
    </div>
  );
}
