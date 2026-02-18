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
    <div className="flex items-center border border-slate-200 rounded text-slate-900">
      <button
        onClick={handleDecrease}
        disabled={disabled || value <= min}
        className="px-2 py-1 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
        className="px-2 py-1 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label="Increase quantity"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
