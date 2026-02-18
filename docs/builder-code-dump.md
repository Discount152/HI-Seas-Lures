# Builder Page Code Dump - All Files

## Routes

### storefront/src/app/builder/page.tsx
```typescript
"use client";

import BuilderPage from "@/features/builder/BuilderPage";

export default function BuilderRoute() {
  return <BuilderPage />;
}
```

### storefront/src/app/builder/results/page.tsx
```typescript
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import BundleResultsPage from "@/features/builder/results/BundleResultsPage";
import { fetchBuilderResults } from "@/lib/api";
import type { Product, PaginatedResponse } from "@/lib/api";

function BundleResultsContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const waterType = searchParams.get("water_type");
    const species = searchParams.get("species")?.split(",").filter(Boolean) || [];
    const depthCurrent =
      searchParams.get("depth_current")?.split(",").filter(Boolean) || [];

    if (!waterType) {
      setError("Missing water_type parameter");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    fetchBuilderResults({
      water_type: waterType,
      species,
      depth_current: depthCurrent,
    })
      .then(setData)
      .catch((err) => {
        console.error(err);
        setError("Failed to load products. Please try again.");
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-white" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-4">Error</h1>
          <p className="muted mb-6">{error}</p>
          <a href="/builder" className="muted hover:text-white underline">
            Back to Builder
          </a>
        </div>
      </div>
    );
  }

  if (!data || data.results.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-4">
            No products match your selections
          </h1>
          <p className="muted mb-6">
            Try adjusting your criteria to see more products.
          </p>
          <a
            href="/builder"
            className="inline-flex items-center justify-center rounded-full border-2 border-white bg-transparent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Back to Builder
          </a>
        </div>
      </div>
    );
  }

  return <BundleResultsPage products={data.results} />;
}

export default function BuilderResultsRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-white" />
        </div>
      }
    >
      <BundleResultsContent />
    </Suspense>
  );
}
```

## Builder Core

### storefront/src/features/builder/BuilderPage.tsx
```typescript
"use client";

import { useState } from "react";
import BuilderStep1 from "./BuilderStep1";
import BuilderStep2 from "./BuilderStep2";
import BuilderStep3 from "./BuilderStep3";
import BuilderCTA from "./BuilderCTA";
import type { WaterType } from "./constants";

export type BuilderState = {
  waterType: WaterType | null;
  species: string[];
  depthCurrent: string[];
  step1Complete: boolean;
  step2Visible: boolean;
  step2Confirmed: boolean; // User clicked Continue after selecting species
  step3Visible: boolean;
  step3Confirmed: boolean; // User clicked Continue after selecting depth/current
};

export default function BuilderPage() {
  const [state, setState] = useState<BuilderState>({
    waterType: null,
    species: [],
    depthCurrent: [],
    step1Complete: false,
    step2Visible: false,
    step2Confirmed: false,
    step3Visible: false,
    step3Confirmed: false,
  });

  const handleWaterTypeSelect = (waterType: WaterType) => {
    setState((prev) => ({
      ...prev,
      waterType,
      step1Complete: true,
      step2Visible: true,
      step2Confirmed: false,
      species: [], // Reset species when water type changes
      depthCurrent: [], // Reset depth/current when water type changes
      step3Visible: false,
      step3Confirmed: false,
    }));
  };

  const handleSpeciesToggle = (speciesSlug: string) => {
    setState((prev) => {
      const newSpecies = prev.species.includes(speciesSlug)
        ? prev.species.filter((s) => s !== speciesSlug)
        : [...prev.species, speciesSlug];
      
      return {
        ...prev,
        species: newSpecies,
        step3Visible: prev.step2Confirmed && newSpecies.length > 0,
        depthCurrent: newSpecies.length === 0 ? [] : prev.depthCurrent, // Reset if no species selected
      };
    });
  };

  const handleSpeciesContinue = () => {
    setState((prev) => ({
      ...prev,
      step2Confirmed: true,
      step3Visible: prev.species.length > 0,
      depthCurrent: [], // Reset depth/current when moving to step 3
      step3Confirmed: false,
    }));
  };

  const handleDepthCurrentToggle = (depthCurrentSlug: string) => {
    setState((prev) => {
      const newDepthCurrent = prev.depthCurrent.includes(depthCurrentSlug)
        ? prev.depthCurrent.filter((d) => d !== depthCurrentSlug)
        : [...prev.depthCurrent, depthCurrentSlug];
      
      return {
        ...prev,
        depthCurrent: newDepthCurrent,
      };
    });
  };

  const handleDepthCurrentContinue = () => {
    setState((prev) => ({
      ...prev,
      step3Confirmed: true,
    }));
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 pt-32 md:pt-40 pb-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold mb-3">
            Need help choosing the best baits?
          </h1>
          <p className="text-base sm:text-lg muted">Choose your adventure</p>
        </div>

        {/* Step 1: Water Type */}
        <BuilderStep1
          selectedWaterType={state.waterType}
          onSelect={handleWaterTypeSelect}
        />

        {/* Step 2: Species */}
        {state.step2Visible && (
          <BuilderStep2
            waterType={state.waterType!}
            selectedSpecies={state.species}
            confirmed={state.step2Confirmed}
            onToggle={handleSpeciesToggle}
            onContinue={handleSpeciesContinue}
          />
        )}

        {/* Step 3: Depth & Current */}
        {state.step3Visible && (
          <BuilderStep3
            selectedDepthCurrent={state.depthCurrent}
            confirmed={state.step3Confirmed}
            onToggle={handleDepthCurrentToggle}
            onContinue={handleDepthCurrentContinue}
          />
        )}

        {/* Final CTA Button */}
        {state.step1Complete &&
          state.step2Confirmed &&
          state.step3Confirmed &&
          state.species.length > 0 &&
          state.depthCurrent.length > 0 && (
            <BuilderCTA
              waterType={state.waterType!}
              species={state.species}
              depthCurrent={state.depthCurrent}
            />
          )}
      </div>
    </div>
  );
}
```

### storefront/src/features/builder/BuilderStep1.tsx
```typescript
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
            layout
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
```

### storefront/src/features/builder/BuilderStep2.tsx
```typescript
"use client";

import { AnimatePresence, motion } from "framer-motion";
import SpeciesCard from "./SpeciesCard";
import {
  FRESH_WATER_SPECIES,
  SALT_WATER_SPECIES,
  WATER_TYPE_SLUGS,
  type WaterType,
} from "./constants";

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
      {/* Title */}
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
        className="text-2xl font-semibold text-center mb-6"
      >
        What are we fishing for?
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
            {species.map((spec, index) => {
              const isSelected = selectedSpecies.includes(spec.slug);
              return (
                <motion.div
                  key={spec.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    delay: 0.3 + index * 0.12, 
                    duration: 0.6, 
                    ease: "easeOut"
                  }}
                >
                  <SpeciesCard
                    id={spec.id}
                    name={spec.name}
                    selected={isSelected}
                    onToggle={() => onToggle(spec.slug)}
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
            className="flex flex-wrap justify-center gap-4 max-w-5xl mx-auto"
          >
            {species.map((spec) => {
              const isSelected = selectedSpecies.includes(spec.slug);
              if (!isSelected) return null;

              return (
                <motion.div
                  key={spec.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ 
                    duration: 0.3, 
                    ease: "easeOut"
                  }}
                >
                  <SpeciesCard
                    id={spec.id}
                    name={spec.name}
                    selected={true}
                    onToggle={() => onToggle(spec.slug)}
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
            className="inline-flex items-center justify-center rounded-full border-2 border-white bg-transparent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Continue
          </motion.button>
        </motion.div>
      )}
    </motion.div>
  );
}
```

### storefront/src/features/builder/BuilderStep3.tsx
```typescript
"use client";

import { AnimatePresence, motion } from "framer-motion";
import DepthCurrentCard from "./DepthCurrentCard";
import { DEPTH_CURRENT_OPTIONS } from "./constants";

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
  const hasSelections = selectedDepthCurrent.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
      className="mb-12"
    >
      {/* Title */}
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6, ease: "easeOut" }}
        className="text-2xl font-semibold text-center mb-6"
      >
        Depth & Current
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
              return (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    delay: 0.3 + index * 0.15, 
                    duration: 0.6, 
                    ease: "easeOut"
                  }}
                >
                  <DepthCurrentCard
                    id={option.id}
                    name={option.name}
                    selected={isSelected}
                    onToggle={() => onToggle(option.slug)}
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

              return (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ 
                    duration: 0.3, 
                    ease: "easeOut"
                  }}
                >
                  <DepthCurrentCard
                    id={option.id}
                    name={option.name}
                    selected={true}
                    onToggle={() => onToggle(option.slug)}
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
            className="inline-flex items-center justify-center rounded-full border-2 border-white bg-transparent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Continue
          </motion.button>
        </motion.div>
      )}
    </motion.div>
  );
}
```

### storefront/src/features/builder/BuilderCTA.tsx
```typescript
"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import type { WaterType } from "./constants";

type Props = {
  waterType: WaterType;
  species: string[];
  depthCurrent: string[];
};

export default function BuilderCTA({
  waterType,
  species,
  depthCurrent,
}: Props) {
  const router = useRouter();

  const handleClick = () => {
    const params = new URLSearchParams({
      water_type: waterType,
      species: species.join(","),
      depth_current: depthCurrent.join(","),
    });
    router.push(`/builder/results?${params.toString()}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.3, ease: "easeOut" }}
      className="flex justify-center mt-8"
    >
      <motion.button
        onClick={handleClick}
        className="inline-flex items-center justify-center rounded-full border-2 border-white bg-white px-7 py-3 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Show me my bait"
      >
        Show me my bait
      </motion.button>
    </motion.div>
  );
}
```

### storefront/src/features/builder/constants.ts
```typescript
/**
 * Builder page constants - species, depth/current options, and tag mappings.
 */

export type SpeciesOption = {
  id: string;
  name: string;
  slug: string;
  image?: string;
};

export type DepthCurrentOption = {
  id: string;
  name: string;
  slug: string;
  image?: string;
};

export const FRESH_WATER_SPECIES: SpeciesOption[] = [
  { id: "pike", name: "Pike", slug: "pike" },
  { id: "zander", name: "Zander", slug: "zander" },
  { id: "perch", name: "Perch", slug: "perch" },
  { id: "catfish", name: "Catfish", slug: "catfish" },
  { id: "carp", name: "Carp", slug: "carp" },
  { id: "bream", name: "Bream", slug: "bream" },
  { id: "rainbow_trout", name: "Rainbow Trout", slug: "rainbow_trout" },
  { id: "brown_trout", name: "Brown Trout", slug: "brown_trout" },
];

export const SALT_WATER_SPECIES: SpeciesOption[] = [
  { id: "seabass", name: "Seabass", slug: "seabass" },
  { id: "mackerel", name: "Mackerel", slug: "mackerel" },
  { id: "cod", name: "Cod", slug: "cod" },
  { id: "flatfish", name: "Flatfish", slug: "flatfish" },
  { id: "mullet", name: "Mullet", slug: "mullet" },
  { id: "sea_trout", name: "Sea trout", slug: "sea_trout" },
];

export const DEPTH_CURRENT_OPTIONS: DepthCurrentOption[] = [
  { id: "shallow_slow", name: "Shallow/slow", slug: "shallow_slow" },
  { id: "mid_steady", name: "Mid/steady", slug: "mid_steady" },
  { id: "deep_fast", name: "Deep/fast", slug: "deep_fast" },
];

export const WATER_TYPE_SLUGS = {
  FRESH_WATER: "fresh_water",
  SALT_WATER: "salt_water",
} as const;

export type WaterType = typeof WATER_TYPE_SLUGS[keyof typeof WATER_TYPE_SLUGS];
```

### storefront/src/features/builder/index.ts
```typescript
export { default as BuilderPage } from "./BuilderPage";
export { default as BuilderStep1 } from "./BuilderStep1";
export { default as BuilderStep2 } from "./BuilderStep2";
export { default as BuilderStep3 } from "./BuilderStep3";
export { default as BuilderCTA } from "./BuilderCTA";
export { default as WaterTypeCard } from "./WaterTypeCard";
export { default as SpeciesCard } from "./SpeciesCard";
export { default as DepthCurrentCard } from "./DepthCurrentCard";
export * from "./constants";
```

## Builder Cards

### storefront/src/features/builder/WaterTypeCard.tsx
```typescript
"use client";

import { motion } from "framer-motion";
import type { WaterType } from "./constants";

type Props = {
  type: WaterType;
  label: string;
  selected: boolean;
  onSelect: () => void;
};

export default function WaterTypeCard({ type, label, selected, onSelect }: Props) {
  return (
    <motion.button
      layout
      onClick={onSelect}
      className={`card rounded-2xl p-6 md:p-8 w-full transition-all duration-700 ease-out ${
        selected
          ? "ring-2 ring-white/40 bg-white/5"
          : "hover:translate-y-[-2px] hover:bg-white/5"
      }`}
      whileHover={!selected ? { scale: 1.02 } : {}}
      whileTap={!selected ? { scale: 0.98 } : {}}
      transition={{ duration: 0.3, ease: "easeOut" }}
      aria-label={`Select ${label}`}
      aria-selected={selected}
      role="button"
    >
      <div className="flex flex-col items-center gap-4 w-full">
        {/* Image */}
        <div className="w-full h-56 md:h-64 rounded-xl overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center p-3">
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
    </motion.button>
  );
}
```

### storefront/src/features/builder/SpeciesCard.tsx
```typescript
"use client";

import { motion } from "framer-motion";

type Props = {
  id: string;
  name: string;
  selected: boolean;
  onToggle: () => void;
};

export default function SpeciesCard({ id, name, selected, onToggle }: Props) {
  return (
    <motion.button
      layout
      onClick={onToggle}
      className={`card rounded-xl p-4 ${
        selected
          ? "ring-2 ring-white/40 bg-white/5"
          : "hover:translate-y-[-2px] hover:bg-white/5 transition-transform duration-300 ease-out"
      }`}
      whileHover={!selected ? { scale: 1.02 } : {}}
      whileTap={!selected ? { scale: 0.98 } : {}}
      transition={{ 
        layout: { duration: 0.6, ease: [0.4, 0, 0.2, 1] },
        default: { duration: 0.3, ease: "easeOut" }
      }}
      aria-label={`${selected ? "Deselect" : "Select"} ${name}`}
      aria-selected={selected}
      role="button"
    >
      <div className="flex flex-col items-center gap-2">
        {/* Placeholder for image - to be added later */}
        <div className="w-16 h-16 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
          <svg
            className="w-8 h-8 muted"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
          </svg>
        </div>
        <span className="text-sm font-medium text-center">{name}</span>
      </div>
    </motion.button>
  );
}
```

### storefront/src/features/builder/DepthCurrentCard.tsx
```typescript
"use client";

import { motion } from "framer-motion";

type Props = {
  id: string;
  name: string;
  selected: boolean;
  onToggle: () => void;
};

export default function DepthCurrentCard({ id, name, selected, onToggle }: Props) {
  return (
    <motion.button
      layout
      onClick={onToggle}
      className={`card rounded-xl p-5 ${
        selected
          ? "ring-2 ring-white/40 bg-white/5"
          : "hover:translate-y-[-2px] hover:bg-white/5 transition-transform duration-300 ease-out"
      }`}
      whileHover={!selected ? { scale: 1.02 } : {}}
      whileTap={!selected ? { scale: 0.98 } : {}}
      transition={{ 
        layout: { duration: 0.6, ease: [0.4, 0, 0.2, 1] },
        default: { duration: 0.3, ease: "easeOut" }
      }}
      aria-label={`${selected ? "Deselect" : "Select"} ${name}`}
      aria-selected={selected}
      role="button"
    >
      <div className="flex flex-col items-center gap-3">
        {/* Placeholder for image - to be added later */}
        <div className="w-20 h-20 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
          <svg
            className="w-10 h-10 muted"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
          </svg>
        </div>
        <span className="text-base font-medium text-center">{name}</span>
      </div>
    </motion.button>
  );
}
```

## Results Components

### storefront/src/features/builder/results/BundleResultsPage.tsx
```typescript
"use client";

import { useState, useEffect } from "react";
import type { Product } from "@/lib/api";
import BundleProductCard from "./BundleProductCard";
import AddBundleButton from "./AddBundleButton";

type Props = {
  products: Product[];
};

export default function BundleResultsPage({ products }: Props) {
  // State: quantity per product (default 1)
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  
  // State: selected variant per product
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number | null>>({});

  // Initialize quantities and variants
  useEffect(() => {
    const initialQuantities: Record<number, number> = {};
    const initialVariants: Record<number, number | null> = {};
    
    products.forEach((product) => {
      initialQuantities[product.id] = 1;
      
      // Set default variant
      if (product.variants && product.variants.length > 0) {
        const defaultVariant =
          product.variants.find((v) => v.is_default) || product.variants[0];
        initialVariants[product.id] = defaultVariant.id;
      } else {
        initialVariants[product.id] = null;
      }
    });
    
    setQuantities(initialQuantities);
    setSelectedVariants(initialVariants);
  }, [products]);

  const handleQuantityChange = (productId: number, quantity: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: quantity,
    }));
  };

  const handleVariantChange = (productId: number, variantId: number) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: variantId,
    }));
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {/* Header */}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-center mb-12">
          Custom bundle for you
        </h1>

        {/* Product Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {products.map((product) => (
            <BundleProductCard
              key={product.id}
              product={product}
              quantity={quantities[product.id] || 0}
              selectedVariantId={selectedVariants[product.id] || null}
              onQuantityChange={(qty) => handleQuantityChange(product.id, qty)}
              onVariantChange={(variantId) =>
                handleVariantChange(product.id, variantId)
              }
            />
          ))}
        </div>

        {/* Add Bundle Button */}
        <AddBundleButton products={products} quantities={quantities} />
      </div>
    </div>
  );
}
```

### storefront/src/features/builder/results/BundleProductCard.tsx
```typescript
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Product, ProductVariant } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";
import ColorSwatchSelector from "@/components/ColorSwatchSelector";
import QuantitySelector from "@/components/QuantitySelector";
import { ImageIcon } from "lucide-react";

type Props = {
  product: Product;
  quantity: number;
  selectedVariantId: number | null;
  onQuantityChange: (quantity: number) => void;
  onVariantChange: (variantId: number) => void;
};

export default function BundleProductCard({
  product,
  quantity,
  selectedVariantId,
  onQuantityChange,
  onVariantChange,
}: Props) {
  const variants = product.variants || [];
  const [displayImage, setDisplayImage] = useState<string>(product.image_url);

  // Update display image when variant changes
  useEffect(() => {
    if (selectedVariantId && variants.length > 0) {
      const variant = variants.find((v) => v.id === selectedVariantId);
      if (variant && variant.image_url) {
        setDisplayImage(variant.image_url);
      } else {
        setDisplayImage(product.image_url);
      }
    } else {
      setDisplayImage(product.image_url);
    }
  }, [selectedVariantId, variants, product.image_url]);

  // Set default variant on mount
  useEffect(() => {
    if (variants.length > 0 && !selectedVariantId) {
      const defaultVariant = variants.find((v) => v.is_default) || variants[0];
      onVariantChange(defaultVariant.id);
    }
  }, [variants, selectedVariantId, onVariantChange]);

  return (
    <div className="card rounded-2xl p-4">
      {/* Product Image - Clickable to product detail */}
      <Link href={`/products/${product.slug}`}>
        <div className="rounded-xl h-36 bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center mb-3">
          {displayImage ? (
            <img
              src={djangoMediaUrl(displayImage)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon size={32} className="muted" strokeWidth={1} />
          )}
        </div>
      </Link>

      {/* Product Name - Clickable to product detail */}
      <Link href={`/products/${product.slug}`}>
        <div className="font-medium truncate mb-1 hover:text-white/80">
          {product.name}
        </div>
      </Link>

      {/* Price */}
      <div className="muted text-sm mb-3">{product.price_formatted}</div>

      {/* Color Swatch Selector */}
      {variants.length > 0 && (
        <ColorSwatchSelector
          variants={variants}
          selectedVariantId={selectedVariantId}
          onSelect={onVariantChange}
        />
      )}

      {/* Quantity Selector */}
      <div className="mt-3">
        <QuantitySelector
          value={quantity}
          min={0}
          max={99}
          onChange={onQuantityChange}
          disabled={!product.is_active}
        />
      </div>

      {/* Stock Status */}
      <div className="mt-3 inline-flex items-center gap-2 text-xs">
        {product.is_active ? (
          <>
            <span className="text-green-400">●</span>
            <span className="muted">In stock</span>
          </>
        ) : (
          <>
            <span className="text-red-400">●</span>
            <span className="muted">Out of stock</span>
          </>
        )}
      </div>
    </div>
  );
}
```

### storefront/src/features/builder/results/AddBundleButton.tsx
```typescript
"use client";

import { useState } from "react";
import { useCart } from "@/hooks/useCart";
import type { Product } from "@/lib/api";

type Props = {
  products: Product[];
  quantities: Record<number, number>;
};

export default function AddBundleButton({ products, quantities }: Props) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddBundle = async () => {
    // Filter products with quantity > 0
    const itemsToAdd = products.filter((p) => quantities[p.id] > 0);

    if (itemsToAdd.length === 0) {
      setError("Please select at least one product");
      return;
    }

    setAdding(true);
    setError(null);

    try {
      // Add each item to cart sequentially
      for (const product of itemsToAdd) {
        const qty = quantities[product.id];
        await addToCart(product.id, qty);
      }
      // Cart drawer opens automatically via useCart hook
    } catch (err) {
      console.error("Failed to add bundle to cart:", err);
      setError("Failed to add some items to cart. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const hasItems = products.some((p) => quantities[p.id] > 0);

  return (
    <div className="mt-8">
      {error && (
        <div className="mb-4 text-red-400 text-sm text-center">{error}</div>
      )}
      <button
        onClick={handleAddBundle}
        disabled={!hasItems || adding}
        className="w-full py-3 bg-white text-black rounded font-medium hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {adding ? "Adding..." : "Add Bundle To Cart"}
      </button>
    </div>
  );
}
```

### storefront/src/features/builder/results/index.ts
```typescript
export { default as BundleResultsPage } from "./BundleResultsPage";
export { default as BundleProductCard } from "./BundleProductCard";
export { default as AddBundleButton } from "./AddBundleButton";
```

## Shared Controls

### storefront/src/components/QuantitySelector.tsx
```typescript
"use client";

import { Minus, Plus } from "lucide-react";

type Props = {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
};

export default function QuantitySelector({
  value,
  min = 0,
  max = 99,
  onChange,
  disabled = false,
}: Props) {
  const handleDecrease = () => {
    if (value > min) {
      onChange(value - 1);
    }
  };

  const handleIncrease = () => {
    if (value < max) {
      onChange(value + 1);
    }
  };

  return (
    <div className="flex items-center border border-white/20 rounded">
      <button
        onClick={handleDecrease}
        disabled={disabled || value <= min}
        className="px-2 py-1 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Decrease quantity"
      >
        <Minus size={14} />
      </button>
      <span className="px-3 py-1 text-sm min-w-[2rem] text-center">
        {value}
      </span>
      <button
        onClick={handleIncrease}
        disabled={disabled || value >= max}
        className="px-2 py-1 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Increase quantity"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
```

### storefront/src/components/ColorSwatchSelector.tsx
```typescript
"use client";

import type { ProductVariant } from "@/lib/api";

type Props = {
  variants: ProductVariant[];
  selectedVariantId: number | null;
  onSelect: (variantId: number) => void;
};

export default function ColorSwatchSelector({
  variants,
  selectedVariantId,
  onSelect,
}: Props) {
  if (!variants || variants.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      {variants.map((variant) => {
        const isSelected = variant.id === selectedVariantId;
        return (
          <button
            key={variant.id}
            onClick={() => onSelect(variant.id)}
            className={`w-6 h-6 rounded-full border-2 transition-all ${
              isSelected
                ? "border-white ring-2 ring-white/50 scale-110"
                : "border-white/30 hover:border-white/50 hover:scale-105"
            }`}
            style={{
              backgroundColor: variant.color_hex || "#ccc",
            }}
            aria-label={`Select ${variant.color_name} color`}
            aria-pressed={isSelected}
            title={variant.color_name}
          />
        );
      })}
    </div>
  );
}
```

## UI Primitives

### storefront/src/components/ui/Button.tsx
```typescript
import { cn } from "@/lib/cn";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60";

const SIZE_MAP = {
  sm: "px-4 py-2 text-xs",
  md: "px-6 py-3 text-sm",
  mdTight: "px-5 py-2.5 text-sm",
} as const;

const VARIANT_MAP = {
  primary:
    "bg-slate-900 text-white hover:bg-slate-800 ring-offset-white",
  primaryInvert:
    "bg-white text-slate-900 hover:bg-white/90 ring-offset-slate-950",
  secondary:
    "border border-slate-300 bg-transparent text-slate-700 hover:border-slate-400 hover:text-slate-900 ring-offset-white",
  secondaryInvert:
    "border-2 border-white bg-transparent text-white hover:bg-white/10 ring-offset-slate-950",
  ghost:
    "bg-slate-900/5 text-slate-900 hover:bg-slate-900/10 ring-offset-white",
} as const;

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANT_MAP;
  size?: keyof typeof SIZE_MAP;
};

export default function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        BASE,
        SIZE_MAP[size],
        VARIANT_MAP[variant],
        className
      )}
      {...props}
    />
  );
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: keyof typeof VARIANT_MAP;
  size?: keyof typeof SIZE_MAP;
  className?: string;
} = {}) {
  return cn(BASE, SIZE_MAP[size], VARIANT_MAP[variant], className);
}
```

### storefront/src/components/ui/Card.tsx
```typescript
import { cn } from "@/lib/cn";

const TONE_MAP = {
  light: "border-slate-200/70 bg-white",
  soft: "border-slate-200/70 bg-slate-50",
  darkGlass:
    "border-white/10 bg-[rgba(15,22,35,0.88)] text-white",
} as const;

const SHADOW_MAP = {
  none: "",
  soft: "shadow-[var(--shadow-soft)]",
  float: "shadow-[var(--shadow-float)]",
} as const;

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  tone?: keyof typeof TONE_MAP;
  shadow?: keyof typeof SHADOW_MAP;
  hoverLift?: boolean;
};

export default function Card({
  tone = "light",
  shadow = "none",
  hoverLift = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border",
        TONE_MAP[tone],
        SHADOW_MAP[shadow],
        hoverLift &&
          "transition-transform duration-200 hover:-translate-y-1",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
```

### storefront/src/components/ui/Section.tsx
```typescript
import { cn } from "@/lib/cn";

const SIZE_MAP = {
  compact: "py-10",
  dense: "py-16",
  default: "py-20",
  feature: "py-28 md:py-28",
} as const;

const TONE_MAP = {
  light: "bg-white text-slate-900",
  dark: "bg-slate-950 text-white",
  darkAlt: "bg-slate-900 text-white",
} as const;

type SectionProps = React.HTMLAttributes<HTMLElement> & {
  tone?: keyof typeof TONE_MAP;
  size?: keyof typeof SIZE_MAP;
};

export default function Section({
  tone = "light",
  size = "default",
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(TONE_MAP[tone], SIZE_MAP[size], className)}
      {...props}
    >
      {children}
    </section>
  );
}
```

### storefront/src/components/ui/Container.tsx
```typescript
import { cn } from "@/lib/cn";

type Props = React.HTMLAttributes<HTMLDivElement>;

export default function Container({ className, children, ...props }: Props) {
  return (
    <div
      className={cn("mx-auto max-w-6xl px-4 sm:px-6 2xl:max-w-7xl", className)}
      {...props}
    >
      {children}
    </div>
  );
}
```

### storefront/src/components/ui/Input.tsx
```typescript
import { cn } from "@/lib/cn";

const BASE =
  "min-w-0 rounded-full border px-5 py-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-200 focus-visible:ring-offset-2";

const TONE_MAP = {
  light:
    "border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus-visible:border-slate-500 ring-offset-white",
  dark: "border-white/10 bg-black/30 text-white placeholder-white/40 focus-visible:border-white/30 ring-offset-slate-950",
} as const;

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  tone?: keyof typeof TONE_MAP;
};

export default function Input({
  tone = "light",
  className,
  ...props
}: InputProps) {
  return (
    <input
      className={cn(BASE, TONE_MAP[tone], className)}
      {...props}
    />
  );
}
```

### storefront/src/lib/cn.ts
```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
