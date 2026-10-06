"use client";

import { motion } from "framer-motion";
import type { WaterType } from "./constants";
import { OPTION_CARD_BASE, OPTION_CARD_SELECTED, OPTION_CARD_HOVER } from "./constants";
import { cn } from "@/lib/cn";

type Props = {
  type: WaterType;
  label: string;
  selected: boolean;
  onSelect: () => void;
  imageUrl?: string | null;
};

export default function WaterTypeCard({ type, label, selected, onSelect, imageUrl }: Props) {
  return (
    <motion.button
      onClick={onSelect}
      className={cn(
        "w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50"
      )}
      whileHover={!selected ? { scale: 1.02 } : {}}
      whileTap={!selected ? { scale: 0.98 } : {}}
      transition={{ duration: 0.3, ease: "easeOut" }}
      aria-label={`Select ${label}`}
      aria-selected={selected}
    >
      <div
        className={cn(
          OPTION_CARD_BASE,
          "p-6 md:p-8",
          selected ? OPTION_CARD_SELECTED : OPTION_CARD_HOVER
        )}
      >
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="w-full h-56 md:h-64 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 flex items-center justify-center p-3">
            {imageUrl ? (
              <img src={imageUrl} alt={label} className="h-full w-full object-cover object-center rounded-lg" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                <svg className="w-16 h-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                </svg>
              </div>
            )}
          </div>
          <h3 className="text-xl font-semibold">{label}</h3>
        </div>
      </div>
    </motion.button>
  );
}
