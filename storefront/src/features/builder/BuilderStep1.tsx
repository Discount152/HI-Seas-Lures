"use client";

import { AnimatePresence, motion } from "framer-motion";
import WaterTypeCard from "./WaterTypeCard";
import { WATER_TYPE_SLUGS, type WaterType } from "./constants";

type Props = {
  selectedWaterType: WaterType | null;
  onSelect: (waterType: WaterType) => void;
};

export default function BuilderStep1({ selectedWaterType, onSelect }: Props) {
  return (
    <div className="mb-12">
      <AnimatePresence mode="wait">
        {!selectedWaterType ? (
          <motion.div
            key="both-cards"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 0.3, 
              ease: "easeOut",
              exit: { duration: 0.3, ease: "easeOut" }
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
          >
            <WaterTypeCard
              type={WATER_TYPE_SLUGS.FRESH_WATER}
              label="Fresh water"
              selected={false}
              onSelect={() => onSelect(WATER_TYPE_SLUGS.FRESH_WATER)}
            />
            <WaterTypeCard
              type={WATER_TYPE_SLUGS.SALT_WATER}
              label="Salt water"
              selected={false}
              onSelect={() => onSelect(WATER_TYPE_SLUGS.SALT_WATER)}
            />
          </motion.div>
        ) : (
          <motion.div
            key="selected-card"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.3,
              ease: "easeOut",
            }}
            className="flex justify-center max-w-4xl mx-auto"
          >
            <div className="w-full md:w-1/2 md:max-w-none">
              <WaterTypeCard
                type={selectedWaterType}
                label={selectedWaterType === WATER_TYPE_SLUGS.FRESH_WATER ? "Fresh water" : "Salt water"}
                selected={true}
                onSelect={() => {}}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
