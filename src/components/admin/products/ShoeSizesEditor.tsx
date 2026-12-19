"use client";

import React from "react";
import type { ShoeSizeStock } from "@/types/store";

export function ShoeSizesEditor({
  sizes,
  onStockChange,
}: {
  sizes: ShoeSizeStock[];
  onStockChange: (idx: number, stock: number) => void;
}) {
  return (
    <div className="p-4 rounded-xl bg-card border border-border space-y-3 text-xs">
      <h3 className="font-bold text-burgundy">مقاسات الشوز والمخزون</h3>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {sizes.map((s, idx) => (
          <div
            key={s.size}
            className="p-2 rounded-lg bg-cream/60 border border-border text-center"
          >
            <span className="font-num font-bold block text-burgundy mb-1">
              {s.size}
            </span>
            <input
              type="number"
              min={0}
              dir="ltr"
              value={s.stock}
              onChange={(e) => onStockChange(idx, Number(e.target.value) || 0)}
              className="w-full h-8 text-center rounded-md bg-card border border-border font-num"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
