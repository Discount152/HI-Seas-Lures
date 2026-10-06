"use client";

import { AnimatePresence, motion } from "framer-motion";
import DepthCurrentCard from "./DepthCurrentCard";
import { DEPTH_CURRENT_OPTIONS } from "./constants";
import { buttonClasses } from "@/components/ui/Button";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

type Props = {
  selectedDepthCurrent: string[];
  confirmed: boolean;
  onToggle: (depthCurrentSlug: string) => void;
  onContinue: () => void;
};

export default function BuilderStep3({
  selectedDepthCurrent,
  confirmed,
  onToggle,
  onContinue,
}: Props) {
  const heading = useCopy("builder.step3.heading", "Depth & Current");
  const continueLabel = useCopy("builder.step3.continue", "Continue");
  const { getSiteImageUrl } = useSiteImages();
  const depthLabels: Record<string, string> = {
    shallow_slow: useCopy("builder.depth.shallow_slow", "Shallow/slow"),
    mid_steady: useCopy("builder.depth.mid_steady", "Mid/steady"),
    deep_fast: useCopy("builder.depth.deep_fast", "Deep/fast"),
  };
  const hasSelections = selectedDepthCurrent.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
      className="mb-12"
    >
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
        className="text-2xl font-semibold text-center mb-6 text-slate-900"
      >
        {heading}
      </motion.h2>

      {/* Cards - Replace grid view with row view when confirmed */}
      <AnimatePresence mode="wait">
        {!confirmed ? (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 0.3, 
              ease: "easeOut",
              exit: { duration: 0.3, ease: "easeOut" }
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto justify-items-center"
          >
            {DEPTH_CURRENT_OPTIONS.map((option, index) => {
              const isSelected = selectedDepthCurrent.includes(option.slug);
              const displayName = depthLabels[option.slug] ?? option.name;
              const imageUrl = getSiteImageUrl(`builder_depth_${option.slug}`);
              return (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.3 + index * 0.15,
                    duration: 0.6,
                    ease: "easeOut",
                  }}
                >
                  <DepthCurrentCard
                    id={option.id}
                    name={displayName}
                    selected={isSelected}
                    onToggle={() => onToggle(option.slug)}
                    imageUrl={imageUrl}
                  />
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="row"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex flex-wrap justify-center gap-4 max-w-4xl mx-auto"
          >
            {DEPTH_CURRENT_OPTIONS.map((option) => {
              const isSelected = selectedDepthCurrent.includes(option.slug);
              if (!isSelected) return null;
              const displayName = depthLabels[option.slug] ?? option.name;
              const imageUrl = getSiteImageUrl(`builder_depth_${option.slug}`);
              return (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  <DepthCurrentCard
                    id={option.id}
                    name={displayName}
                    selected={true}
                    onToggle={() => onToggle(option.slug)}
                    imageUrl={imageUrl}
                  />
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Continue Button */}
      {!confirmed && hasSelections && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ 
            delay: 0.5, 
            duration: 0.6, 
            ease: "easeOut",
            exit: { duration: 0.6, ease: "easeOut" }
          }}
          className="flex justify-center mt-8"
        >
          <motion.button
            onClick={onContinue}
            className={buttonClasses({ variant: "secondary", size: "md" })}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {continueLabel}
          </motion.button>
        </motion.div>
      )}
    </motion.div>
  );
}
