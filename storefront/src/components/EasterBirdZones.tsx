"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MynaBird } from "./MynaBird";

const STRIP_HEIGHT = 28;

function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    setDesktop(mq.matches);
    const fn = () => setDesktop(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return desktop;
}

export function EasterBirdTopStrip() {
  const pathname = usePathname();
  const desktop = useIsDesktop();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    setWidth(document.documentElement.clientWidth);
    const onResize = () => setWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (pathname !== "/" || !desktop || width <= 0) return null;

  return (
    <div
      className="relative w-full bg-slate-900/30 border-b border-slate-700/30"
      style={{ height: STRIP_HEIGHT }}
      aria-hidden
    >
      <MynaBird zone="top" stripWidth={width} stripHeight={STRIP_HEIGHT} />
    </div>
  );
}

export function EasterBirdFooterStrip() {
  const pathname = usePathname();
  const desktop = useIsDesktop();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    setWidth(document.documentElement.clientWidth);
    const onResize = () => setWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (pathname !== "/" || !desktop || width <= 0) return null;

  return (
    <div
      className="relative w-full min-h-[28px] border-t border-white/10"
      style={{ height: STRIP_HEIGHT, width: "100%" }}
      aria-hidden
    >
      <MynaBird zone="footer" stripWidth={width} stripHeight={STRIP_HEIGHT} />
    </div>
  );
}
