"use client";

import Image from "next/image";
import { Trash2, Minus, Plus, ShoppingBag } from "lucide-react";
import { djangoMediaUrl } from "@/lib/django";
import type { CartItem as CartItemType } from "@/lib/api";

type CartItemProps = {
  item: CartItemType;
  onUpdate: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
};

export function CartItem({ item, onUpdate, onRemove }: CartItemProps) {
  return (
    <div className="flex gap-3 py-3 border-b border-white/10">
      {/* Image */}
      <div className="w-20 h-20 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden relative">
        {item.image_url ? (
          <Image
            src={djangoMediaUrl(item.image_url)}
            alt={item.name}
            fill
            className="object-cover"
            sizes="80px"
          />
        ) : (
          <ShoppingBag size={32} className="text-white/70" strokeWidth={1} />
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-sm truncate text-white">{item.name}</h3>
        <p className="text-white/90 text-sm">{item.price_formatted}</p>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex items-center border border-white/20 rounded bg-white/10">
            <button
              onClick={() => onUpdate(item.id, item.quantity - 1)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center px-2 py-1 hover:bg-white/10 text-white"
              aria-label="Decrease quantity"
            >
              <Minus size={14} />
            </button>
            <span className="px-3 py-1 text-sm min-w-[2rem] text-center flex items-center min-h-[44px] text-white font-medium">
              {item.quantity}
            </span>
            <button
              onClick={() => onUpdate(item.id, item.quantity + 1)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center px-2 py-1 hover:bg-white/10 text-white"
              aria-label="Increase quantity"
            >
              <Plus size={14} />
            </button>
          </div>
          <button
            onClick={() => onRemove(item.id)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-white/70 hover:text-red-400 p-2"
            aria-label="Remove item"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Line total */}
      <div className="text-sm font-medium shrink-0 text-white">
        {item.line_total_formatted}
      </div>
    </div>
  );
}
