"use client";

import { useLanguage } from "@/contexts/LanguageContext";

const LABELS: Record<string, string> = { en: "EN", nl: "NL" };

export function LanguageSwitcher() {
  const { locale, setLocale, supportedLocales } = useLanguage();

  return (
    <div className="flex items-center gap-1 rounded-md border border-white/20 bg-white/5 p-0.5">
      {supportedLocales.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => setLocale(loc)}
          className={`min-h-[32px] min-w-[36px] rounded px-2 text-sm font-medium transition ${
            locale === loc ? "bg-white text-slate-900" : "text-white/80 hover:text-white"
          }`}
          aria-label={`Language: ${LABELS[loc] ?? loc}`}
        >
          {LABELS[loc] ?? loc}
        </button>
      ))}
    </div>
  );
}
