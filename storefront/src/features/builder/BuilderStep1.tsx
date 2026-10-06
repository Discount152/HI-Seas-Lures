"use client";

import { AnimatePresence, motion } from "framer-motion";
import WaterTypeCard from "./WaterTypeCard";
import { WATER_TYPE_SLUGS, type WaterType } from "./constants";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

type Props = {
  selectedWaterType: WaterType | null;
  onSelect: (waterType: WaterType) => void;
};

export default function BuilderStep1({ selectedWaterType, onSelect }: Props) {
  const freshLabel = useCopy("builder.water.fresh", "Fresh water");
  const saltLabel = useCopy("builder.water.salt", "Salt water");
  const { getSiteImageUrl } = useSiteImages();
  const freshImageUrl = getSiteImageUrl("builder_water_fresh");
  const saltImageUrl = getSiteImageUrl("builder_water_salt");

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
              exit: { duration: 0.3, ease: "easeOut" },
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
          >
            <WaterTypeCard
              type={WATER_TYPE_SLUGS.FRESH_WATER}
              label={freshLabel}
              selected={false}
              onSelect={() => onSelect(WATER_TYPE_SLUGS.FRESH_WATER)}
              imageUrl={freshImageUrl}
            />
            <WaterTypeCard
              type={WATER_TYPE_SLUGS.SALT_WATER}
              label={saltLabel}
              selected={false}
              onSelect={() => onSelect(WATER_TYPE_SLUGS.SALT_WATER)}
              imageUrl={saltImageUrl}
            />
          </motion.div>
        ) : (
          <motion.div
            key="selected-card"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex justify-center max-w-4xl mx-auto"
          >
            <div className="w-full md:w-1/2 md:max-w-none">
              <WaterTypeCard
                type={selectedWaterType}
                label={selectedWaterType === WATER_TYPE_SLUGS.FRESH_WATER ? freshLabel : saltLabel}
                selected={true}
                onSelect={() => {}}
                imageUrl={selectedWaterType === WATER_TYPE_SLUGS.FRESH_WATER ? freshImageUrl : saltImageUrl}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
