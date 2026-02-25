"use client";

import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { estimateShipping } from "@/lib/api";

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
    } catch (err) {
      setShippingError("Error calculating shipping");
      setShippingResult(null);
    }
  }

  return (
    <div className="pt-3 border-t border-white/10">
      <label className="text-white/70 text-xs block mb-2">
        Estimate Shipping
      </label>
      <div className="flex gap-2">
        <Input
          type="text"
          tone="dark"
          value={postcode}
          onChange={(e) => setPostcode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleEstimateShipping();
            }
          }}
          placeholder="Enter Postcode"
          className="flex-1 rounded px-3 py-2 text-sm"
        />
        <Button
          type="button"
          variant="secondaryInvert"
          size="sm"
          onClick={handleEstimateShipping}
        >
          Calculate
        </Button>
      </div>
      {shippingResult && (
        <div className="mt-2">
          <div className="flex justify-between text-sm">
            <span className="text-white/70">Shipping</span>
            <span>{shippingResult.formatted}</span>
          </div>
          <div className="text-xs text-white/70 mt-1">
            {shippingResult.description}
          </div>
        </div>
      )}
      {shippingError && (
        <p className="mt-2 text-red-400 text-xs">{shippingError}</p>
      )}
    </div>
  );
}
