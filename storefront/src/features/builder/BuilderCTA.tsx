"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import type { WaterType } from "./constants";
import { useCopy } from "@/hooks/useCopy";

type Props = {
  waterType: WaterType;
  species: string[];
  depthCurrent: string[];
};

/**
 * Primary builder CTA — uses brand gradient (indigo → teal) from design tokens
 * so the builder feels on-brand and consistent with the rest of the site.
 */
export default function BuilderCTA({
  waterType,
  species,
  depthCurrent,
}: Props) {
  const router = useRouter();
  const buttonLabel = useCopy("builder.cta.button", "Show me my bait");

  const handleClick = () => {
    const params = new URLSearchParams({
      water_type: waterType,
      species: species.join(","),
      depth_current: depthCurrent.join(","),
    });
    router.push(`/lure-finder/results?${params.toString()}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.3, ease: "easeOut" }}
      className="flex justify-center mt-8"
    >
      <motion.button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(79,70,229,0.22)] transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-indigo)] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        style={{
          background: "linear-gradient(90deg, var(--brand-indigo), var(--brand-teal))",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        aria-label={buttonLabel}
      >
        {buttonLabel}
      </motion.button>
    </motion.div>
  );
}
