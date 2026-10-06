"use client";

import { useState } from "react";
import Image from "next/image";
import { Trash2, Minus, Plus, ShoppingBag } from "lucide-react";
import { mediaUrl } from "@/lib/urls";
import type { CartItem as CartItemType } from "@/lib/api";
import { chromeMutedText } from "@/components/navbar/chrome-styles";

type CartItemProps = {
  item: CartItemType;
  onUpdate: (productId: number, qty: number, variantId?: number) => void;
  onRemove: (productId: number, variantId?: number) => void;
};

export function CartItem({ item, onUpdate, onRemove }: CartItemProps) {
  return (
    <div className="flex gap-3 border-b border-[rgba(33,27,21,0.14)] py-3">
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[rgba(33,27,21,0.14)] bg-[#efe6d7]">
        {item.image_url ? (
          <Image
            src={mediaUrl(item.image_url)}
            alt={item.name}
            fill
            className="object-cover"
            sizes="80px"
          />
        ) : (
          <ShoppingBag size={32} className={chromeMutedText} strokeWidth={1} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-medium text-[#211b15]">
          {item.name}
          {item.variant_display_name ? ` (${item.variant_display_name})` : ""}
        </h3>
        <p className="text-sm text-[#4a4038]">{item.price_formatted}</p>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex items-center rounded-sm border border-[rgba(33,27,21,0.2)] bg-[#efe6d7]">
            <button
              type="button"
              onClick={() => onUpdate(item.id, item.quantity - 1, item.variant_id)}
              className="grid min-h-[44px] min-w-[44px] cursor-pointer place-items-center px-2 py-1 text-[#211b15] transition-colors hover:bg-[rgba(33,27,21,0.06)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#211b15]/25"
              aria-label="Decrease quantity"
            >
              <Minus size={14} />
            </button>
            <span className="flex min-h-[44px] min-w-[2rem] items-center justify-center px-3 py-1 text-center text-sm font-medium text-[#211b15]">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdate(item.id, item.quantity + 1, item.variant_id)}
              className="grid min-h-[44px] min-w-[44px] cursor-pointer place-items-center px-2 py-1 text-[#211b15] transition-colors hover:bg-[rgba(33,27,21,0.06)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#211b15]/25"
              aria-label="Increase quantity"
            >
              <Plus size={14} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id, item.variant_id)}
            className={`grid min-h-[44px] min-w-[44px] cursor-pointer place-items-center p-2 transition-colors hover:text-[#8b3a32] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#211b15]/25 ${chromeMutedText}`}
            aria-label="Remove item"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="shrink-0 text-sm font-medium text-[#211b15]">{item.line_total_formatted}</div>
    </div>
  );
}
