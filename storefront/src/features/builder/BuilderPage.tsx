"use client";

import { useState } from "react";
import BuilderStep1 from "./BuilderStep1";
import BuilderStep2 from "./BuilderStep2";
import BuilderStep3 from "./BuilderStep3";
import BuilderCTA from "./BuilderCTA";
import PageHeroBand from "@/components/layout/PageHeroBand";
import type { WaterType } from "./constants";
import { WELL_CLASS } from "./constants";
import Container from "@/components/ui/Container";
import { cn } from "@/lib/cn";
import { useCopy } from "@/hooks/useCopy";

export type BuilderState = {
  waterType: WaterType | null;
  species: string[];
  depthCurrent: string[];
  step1Complete: boolean;
  step2Visible: boolean;
  step2Confirmed: boolean;
  step3Visible: boolean;
  step3Confirmed: boolean;
};

export default function BuilderPage() {
  const heroEyebrow = useCopy("builder.hero.eyebrow", "Lure Finder");
  const heroTitle = useCopy("builder.hero.title", "Need help choosing the best baits?");
  const heroSubtitle = useCopy("builder.hero.subtitle", "Choose your adventure");
  const stepIndicatorTemplate = useCopy("builder.step_indicator", "Step {step} of 3");
  const stepWater = useCopy("builder.step.water", "Water");
  const stepSpecies = useCopy("builder.step.species", "Species");
  const stepDepth = useCopy("builder.step.depth", "Depth");
  const step1Heading = useCopy("builder.step1.heading", "Choose your water type");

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
      species: [],
      depthCurrent: [],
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
        depthCurrent: newSpecies.length === 0 ? [] : prev.depthCurrent,
        step3Confirmed: false,
      };
    });
  };

  const handleSpeciesContinue = () => {
    setState((prev) => ({
      ...prev,
      step2Confirmed: true,
      step3Visible: prev.species.length > 0,
      depthCurrent: [],
      step3Confirmed: false,
    }));
  };

  const handleDepthCurrentToggle = (depthCurrentSlug: string) => {
    setState((prev) => {
      const newDepthCurrent = prev.depthCurrent.includes(depthCurrentSlug)
        ? prev.depthCurrent.filter((d) => d !== depthCurrentSlug)
        : [...prev.depthCurrent, depthCurrentSlug];
      return { ...prev, depthCurrent: newDepthCurrent };
    });
  };

  const handleDepthCurrentContinue = () => {
    setState((prev) => ({ ...prev, step3Confirmed: true }));
  };

  const currentStep = !state.step1Complete
    ? 1
    : state.step1Complete && !state.step2Confirmed
      ? 2
      : 3;

  const isStepComplete = (step: number) => {
    if (step === 1) return state.step1Complete;
    if (step === 2) return state.step2Confirmed;
    if (step === 3) return state.step3Confirmed;
    return false;
  };

  const stepChipBase =
    "px-4 py-1.5 rounded-full text-sm font-medium transition-colors duration-200";
  const stepActive =
    "bg-[var(--brand-indigo)] text-white shadow-[var(--shadow-soft)]";
  const stepComplete =
    "bg-slate-700 text-white";
  const stepInactive =
    "bg-white text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300";

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        eyebrow={heroEyebrow}
        title={heroTitle}
        subtitle={heroSubtitle}
        slot="builder_hero"
      />

      <div className="pb-12">
        <Container>
          <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-float)] md:p-12 mt-8 md:mt-12">
            {/* Step indicator — active step uses brand accent */}
            <div className="mb-8">
              <p className="text-center text-xs uppercase tracking-[0.2em] text-slate-500 mb-4">
                {stepIndicatorTemplate.replace("{step}", String(currentStep))}
              </p>
              <div className="flex justify-center">
                <div
                  className="inline-flex items-center gap-2 rounded-full bg-white/90 px-2 py-1.5 ring-1 ring-slate-200/70 shadow-[var(--shadow-soft)] backdrop-blur-sm"
                  role="tablist"
                  aria-label="Lure Finder steps"
                >
                  <div
                    role="tab"
                    aria-selected={currentStep === 1 || isStepComplete(1)}
                    className={cn(
                      stepChipBase,
                      currentStep === 1 && stepActive,
                      isStepComplete(1) && currentStep !== 1 && stepComplete,
                      currentStep !== 1 && !isStepComplete(1) && stepInactive
                    )}
                  >
                    {stepWater}
                  </div>
                  <div
                    role="tab"
                    aria-selected={currentStep === 2 || isStepComplete(2)}
                    className={cn(
                      stepChipBase,
                      currentStep === 2 && stepActive,
                      isStepComplete(2) && currentStep !== 2 && stepComplete,
                      currentStep !== 2 && !isStepComplete(2) && stepInactive
                    )}
                  >
                    {stepSpecies}
                  </div>
                  <div
                    role="tab"
                    aria-selected={currentStep === 3 || isStepComplete(3)}
                    className={cn(
                      stepChipBase,
                      currentStep === 3 && stepActive,
                      isStepComplete(3) && stepComplete,
                      !isStepComplete(3) && stepInactive
                    )}
                  >
                    {stepDepth}
                  </div>
                </div>
              </div>
            </div>

            <div className={WELL_CLASS}>
              {!state.step1Complete && (
                <h2 className="text-center text-2xl font-semibold text-slate-900 mb-6">
                  {step1Heading}
                </h2>
              )}

              <BuilderStep1
                selectedWaterType={state.waterType}
                onSelect={handleWaterTypeSelect}
              />

              {state.step2Visible && (
                <BuilderStep2
                  waterType={state.waterType!}
                  selectedSpecies={state.species}
                  confirmed={state.step2Confirmed}
                  onToggle={handleSpeciesToggle}
                  onContinue={handleSpeciesContinue}
                />
              )}

              {state.step3Visible && (
                <BuilderStep3
                  selectedDepthCurrent={state.depthCurrent}
                  confirmed={state.step3Confirmed}
                  onToggle={handleDepthCurrentToggle}
                  onContinue={handleDepthCurrentContinue}
                />
              )}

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
        </Container>
      </div>
    </div>
  );
}
