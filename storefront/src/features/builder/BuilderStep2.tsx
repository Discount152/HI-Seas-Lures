"use client";

import { AnimatePresence, motion } from "framer-motion";
import SpeciesCard from "./SpeciesCard";
import {
  FRESH_WATER_SPECIES,
  SALT_WATER_SPECIES,
  WATER_TYPE_SLUGS,
  type WaterType,
} from "./constants";
import { buttonClasses } from "@/components/ui/Button";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";
import type { SpeciesOption } from "./constants";

function SpeciesCardWithCopy({
  spec,
  index,
  isSelected,
  onToggle,
  variant = "grid",
}: {
  spec: SpeciesOption;
  index: number;
  isSelected: boolean;
  onToggle: () => void;
  variant?: "grid" | "row";
}) {
  const displayName = useCopy(`builder.species.${spec.slug}`, spec.name);
  const imageUrl = useSiteImages().getSiteImageUrl(`builder_species_${spec.slug}`);
  return (
    <motion.div
      initial={variant === "row" ? { opacity: 0, scale: 0.8 } : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        variant === "row"
          ? { duration: 0.3, ease: "easeOut" }
          : { delay: 0.3 + index * 0.12, duration: 0.6, ease: "easeOut" }
      }
    >
      <SpeciesCard
        id={spec.id}
        name={displayName}
        selected={isSelected}
        onToggle={onToggle}
        imageUrl={imageUrl}
      />
    </motion.div>
  );
}

type Props = {
  waterType: WaterType;
  selectedSpecies: string[];
  confirmed: boolean;
  onToggle: (speciesSlug: string) => void;
  onContinue: () => void;
};

export default function BuilderStep2({
  waterType,
  selectedSpecies,
  confirmed,
  onToggle,
  onContinue,
}: Props) {
  const heading = useCopy("builder.step2.heading", "What are we fishing for?");
  const continueLabel = useCopy("builder.step2.continue", "Continue");

  const species =
    waterType === WATER_TYPE_SLUGS.FRESH_WATER
      ? FRESH_WATER_SPECIES
      : SALT_WATER_SPECIES;

  const hasSelections = selectedSpecies.length > 0;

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
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-w-5xl mx-auto justify-items-center"
          >
            {species.map((spec, index) => (
              <SpeciesCardWithCopy
                key={spec.id}
                spec={spec}
                index={index}
                isSelected={selectedSpecies.includes(spec.slug)}
                onToggle={() => onToggle(spec.slug)}
              />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="row"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex flex-wrap justify-center gap-4 max-w-5xl mx-auto"
          >
            {species.map((spec) => {
              const isSelected = selectedSpecies.includes(spec.slug);
              if (!isSelected) return null;
              return (
                <SpeciesCardWithCopy
                  key={spec.id}
                  spec={spec}
                  index={0}
                  isSelected={true}
                  onToggle={() => onToggle(spec.slug)}
                  variant="row"
                />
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
