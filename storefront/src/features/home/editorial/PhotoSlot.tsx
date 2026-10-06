"use client";

import type { CSSProperties } from "react";

export function FishMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
      <path d="M2 12c3-4 7-6 11-6 3 0 6 1 9 3-3 2-6 3-9 3-4 0-8-2-11-3Z" />
    </svg>
  );
}

export function WaveMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
      <path d="M2 16c3-3 7-3 10 0s7 3 10 0M2 11c3-3 7-3 10 0" />
    </svg>
  );
}

export function BenchMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
      <path d="M12 2a3 3 0 0 0-3 3v6l-3 3v5h12v-5l-3-3V5a3 3 0 0 0-3-3Z" />
    </svg>
  );
}

type Tone = "ocean" | "warm" | "sand";

type PhotoSlotProps = {
  tone?: Tone;
  imageUrl?: string;
  objectPosition?: string;
  alt?: string;
  phototag?: string;
  /** aspect-ratio override, e.g. "4/5" */
  aspect?: string;
  className?: string;
  id?: string;
  mark?: "fish" | "wave" | "bench";
};

/**
 * Graded photo slot. When an editable image is present it renders a real
 * <img>; otherwise it shows the reference gradient placeholder + watermark
 * + "photo pending" tag (auto-cleared by CSS `:has(img)` once an image drops in).
 */
export default function PhotoSlot({
  tone = "warm",
  imageUrl,
  objectPosition,
  alt = "",
  phototag,
  aspect,
  className = "",
  id,
  mark = "fish",
}: PhotoSlotProps) {
  const style: CSSProperties = {};
  if (aspect) style.aspectRatio = aspect;

  const Mark = mark === "wave" ? WaveMark : mark === "bench" ? BenchMark : FishMark;

  return (
    <div className={`ph ${tone} ${className}`.trim()} id={id} style={style}>
      {imageUrl ? (
        <img src={imageUrl} alt={alt} style={objectPosition ? { objectPosition } : undefined} />
      ) : (
        <>
          <div className="wm">
            <Mark />
          </div>
          {phototag ? <span className="phototag">{phototag}</span> : null}
        </>
      )}
    </div>
  );
}
