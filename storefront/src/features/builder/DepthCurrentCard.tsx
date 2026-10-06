"use client";

import { motion } from "framer-motion";
import { OPTION_CARD_BASE, OPTION_CARD_SELECTED_SOFT, OPTION_CARD_HOVER_SOFT } from "./constants";
import { cn } from "@/lib/cn";

type Props = {
  id: string;
  name: string;
  selected: boolean;
  onToggle: () => void;
  imageUrl?: string | null;
};

export default function DepthCurrentCard({ id, name, selected, onToggle, imageUrl }: Props) {
  return (
    <motion.button
      onClick={onToggle}
      className={cn("focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50")}
      whileHover={!selected ? { scale: 1.02 } : {}}
      whileTap={!selected ? { scale: 0.98 } : {}}
      transition={{ duration: 0.3, ease: "easeOut" }}
      aria-label={`${selected ? "Deselect" : "Select"} ${name}`}
      aria-selected={selected}
    >
      <div
        className={cn(
          OPTION_CARD_BASE,
          "p-5",
          selected ? OPTION_CARD_SELECTED_SOFT : OPTION_CARD_HOVER_SOFT
        )}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-20 h-20 rounded-lg bg-slate-100 border border-slate-200/70 flex items-center justify-center overflow-hidden">
            {imageUrl ? (
              <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
            ) : (
              <svg className="w-10 h-10 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
              </svg>
            )}
          </div>
          <span className="text-base font-medium text-center">{name}</span>
        </div>
      </div>
    </motion.button>
  );
}
