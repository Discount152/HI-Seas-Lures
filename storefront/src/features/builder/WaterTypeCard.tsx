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
};

export default function WaterTypeCard({ type, label, selected, onSelect }: Props) {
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
          {/* Image */}
          <div className="w-full h-56 md:h-64 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 flex items-center justify-center p-3">
            <img
              src={
                type === "fresh_water"
                  ? "/images/c__Users_brons_AppData_Roaming_Cursor_User_workspaceStorage_e79bf74964d1e71ecf2a0a6277d86974_images_ChatGPT_Image_Feb_12__2026__05_44_53_PM-40bf6825-1055-4a89-87c7-27ff5cd8a866.png"
                  : "/images/c__Users_brons_AppData_Roaming_Cursor_User_workspaceStorage_e79bf74964d1e71ecf2a0a6277d86974_images_ChatGPT_Image_Feb_12__2026__05_44_59_PM-1d085a86-1912-4769-a765-693113735f38.png"
              }
              alt={label}
              className="h-full w-full object-cover object-center rounded-lg"
            />
          </div>
          <h3 className="text-xl font-semibold">{label}</h3>
        </div>
      </div>
    </motion.button>
  );
}
