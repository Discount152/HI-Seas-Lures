"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { mediaUrl } from "@/lib/urls";

type ProductImageProps = {
  src: string | null | undefined;
  alt: string;
  fill?: boolean;
  className?: string;
  sizes?: string;
  /** Use for non-fill layouts (e.g. width/height) */
  width?: number;
  height?: number;
};

/**
 * Product image with fallback when media fails to load.
 * Use when src comes from API (may point to R2 or external URLs).
 */
export function ProductImage({
  src,
  alt,
  fill = true,
  className = "object-cover",
  sizes,
  width,
  height,
}: ProductImageProps) {
  const [errored, setErrored] = useState(false);
  const resolvedSrc = src ? mediaUrl(src) : "";

  if (!resolvedSrc || errored) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 ${fill ? "absolute inset-0" : ""}`}
        style={!fill && width && height ? { width, height } : undefined}
      >
        <ImageIcon size={32} className="text-slate-400" strokeWidth={1} />
      </div>
    );
  }

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      className={className}
      sizes={sizes}
      unoptimized
      onError={() => setErrored(true)}
    />
  );
}
