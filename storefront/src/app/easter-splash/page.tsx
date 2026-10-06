"use client";

import { useEffect, useState } from "react";
import { fetchEasterSplash } from "@/lib/api";

const FALLBACK_DURATION = 6;

export default function EasterSplashPage() {
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(FALLBACK_DURATION);

  useEffect(() => {
    fetchEasterSplash().then((config) => {
      setMessage(config.message);
      setImageUrl(config.imageUrl);
      setDurationSeconds(config.durationSeconds);
    });
  }, []);

  useEffect(() => {
    if (durationSeconds <= 0) return;
    const t = setTimeout(() => {
      window.location.href = "/";
    }, durationSeconds * 1000);
    return () => clearTimeout(t);
  }, [durationSeconds]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-8">
      <div className="max-w-lg w-full text-center space-y-6">
        {message && (
          <p className="text-lg md:text-xl text-white/90">
            {message}
          </p>
        )}
        {imageUrl && (
          <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt=""
              className="w-full h-full object-contain"
            />
          </div>
        )}
        {!message && !imageUrl && (
          <p className="text-white/60">Loading…</p>
        )}
        <p className="text-sm text-white/50">
          Redirecting in {durationSeconds}s…
        </p>
      </div>
    </div>
  );
}
