"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const EASTER_COOKIE_NAME = "hi-seas-easter";
const BUBBLE_DURATION_MS = 2000;
const FRAME_IDS = ["idle", "walk-a", "walk-b", "hop", "peck", "flap"] as const;
type FrameId = (typeof FRAME_IDS)[number];

const FRAME_SRC: Record<FrameId, string> = {
  idle: "/images/myna/idle.svg",
  "walk-a": "/images/myna/walk-a.svg",
  "walk-b": "/images/myna/walk-b.svg",
  hop: "/images/myna/hop.svg",
  peck: "/images/myna/peck.svg",
  flap: "/images/myna/flap.svg",
};

type Zone = "top" | "footer";

type MynaBirdProps = {
  zone: Zone;
  stripWidth: number;
  stripHeight: number;
};

export function MynaBird({ zone, stripWidth, stripHeight }: MynaBirdProps) {
  const [position, setPosition] = useState(0);
  const [frame, setFrame] = useState<FrameId>("idle");
  const [showBubble, setShowBubble] = useState(false);
  const velocityRef = useRef(0);
  const frameIndexRef = useRef(0);
  const lastTimeRef = useRef(0);
  const animRef = useRef<number>(0);
  const birdWidth = 32;
  const birdHeight = 30;

  const getCookie = useCallback(() => {
    if (typeof document === "undefined") return "0";
    const match = document.cookie.match(new RegExp(`(?:^|; )${EASTER_COOKIE_NAME}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : "0";
  }, []);

  const handleClick = useCallback(() => {
    setShowBubble(true);
    setTimeout(() => setShowBubble(false), BUBBLE_DURATION_MS);

    const current = getCookie();
    if (current === "1") {
      document.cookie = `${EASTER_COOKIE_NAME}=0; path=/; max-age=0`;
      setTimeout(() => { window.location.href = "/"; }, BUBBLE_DURATION_MS);
    } else {
      document.cookie = `${EASTER_COOKIE_NAME}=1; path=/; max-age=86400`;
      setTimeout(() => { window.location.href = "/easter-splash"; }, BUBBLE_DURATION_MS);
    }
  }, [getCookie]);

  useEffect(() => {
    const walking = true;
    const maxX = Math.max(0, stripWidth - birdWidth);
    const nudge = () => (Math.random() - 0.5) * 40;
    const pickFrame = (): FrameId => {
      const r = Math.random();
      if (r < 0.02) return "peck";
      if (r < 0.04) return "hop";
      if (r < 0.06) return "flap";
      if (walking) return frameIndexRef.current % 2 === 0 ? "walk-a" : "walk-b";
      return "idle";
    };

    const tick = (t: number) => {
      const dt = Math.min((t - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = t;

      let v = velocityRef.current;
      if (walking) {
        v += nudge() * dt;
        v *= 0.95;
        v = Math.max(-80, Math.min(80, v));
        if (position <= 0 && v < 0) v = 20;
        if (position >= maxX && v > 0) v = -20;
      }
      velocityRef.current = v;

      setPosition((prev) => Math.max(0, Math.min(maxX, prev + v * dt)));
      frameIndexRef.current += 1;
      if (frameIndexRef.current % 30 === 0) setFrame(pickFrame());
    };

    lastTimeRef.current = performance.now();
    const loop = () => {
      animRef.current = requestAnimationFrame((t) => {
        tick(t);
        loop();
      });
    };
    loop();
    return () => cancelAnimationFrame(animRef.current);
  }, [stripWidth]);

  return (
    <div
      className="absolute cursor-pointer select-none touch-none"
      style={{
        left: position,
        bottom: 0,
        width: birdWidth,
        height: birdHeight,
      }}
      onClick={handleClick}
      role="button"
      aria-label="Easter egg"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <Image
        src={FRAME_SRC[frame]}
        alt=""
        width={birdWidth}
        height={birdHeight}
        className="pointer-events-none block object-contain"
        unoptimized
      />
      {showBubble && (
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1 px-2 py-1 bg-white text-slate-800 text-xs font-medium rounded shadow-lg whitespace-nowrap z-10 animate-in fade-in duration-150"
          style={{ whiteSpace: "nowrap" }}
        >
          Eh, try wait
        </div>
      )}
    </div>
  );
}
