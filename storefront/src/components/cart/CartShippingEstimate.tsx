"use client";

import { useState } from "react";
import { estimateShipping } from "@/lib/api";
import { chromeDrawerBtnSecondary, chromeInput, chromeMutedText } from "@/components/navbar/chrome-styles";

type ShippingResult = {
  cents: number;
  formatted: string;
  description: string;
};

export function CartShippingEstimate() {
  const [postcode, setPostcode] = useState("");
  const [shippingResult, setShippingResult] = useState<ShippingResult | null>(null);
  const [shippingError, setShippingError] = useState("");

  async function handleEstimateShipping() {
    if (!postcode.trim()) {
      setShippingError("Please enter a postcode");
      setShippingResult(null);
      return;
    }
    try {
      const data = await estimateShipping(postcode.trim(), "NL");
      if (data.success) {
        setShippingResult({
          cents: data.shipping_cents!,
          formatted: data.shipping_formatted!,
          description: data.shipping_description!,
        });
        setShippingError("");
      } else {
        setShippingError(data.error || "Could not calculate shipping");
        setShippingResult(null);
      }
    } catch {
      setShippingError("Error calculating shipping");
      setShippingResult(null);
    }
  }

  return (
    <div className="border-t border-[rgba(33,27,21,0.14)] pt-3">
      <label className={`mb-2 block text-xs ${chromeMutedText}`}>Estimate Shipping</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={postcode}
          onChange={(e) => setPostcode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleEstimateShipping();
            }
          }}
          placeholder="Enter Postcode"
          className={`${chromeInput} flex-1`}
        />
        <button
          type="button"
          className={`${chromeDrawerBtnSecondary} !w-auto px-4 py-2 text-xs`}
          onClick={handleEstimateShipping}
        >
          Calculate
        </button>
      </div>
      {shippingResult && (
        <div className="mt-2">
          <div className="flex justify-between text-sm">
            <span className={chromeMutedText}>Shipping</span>
            <span className="text-[#211b15]">{shippingResult.formatted}</span>
          </div>
          <div className={`mt-1 text-xs ${chromeMutedText}`}>{shippingResult.description}</div>
        </div>
      )}
      {shippingError && <p className="mt-2 text-xs text-[#8b3a32]">{shippingError}</p>}
    </div>
  );
}
