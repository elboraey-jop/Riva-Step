"use client";

import React from "react";
import { ORDER_STATUS_META } from "@/data/seed";
import type { OrderStatus } from "@/types/store";
import { SEGMENT_META, type Segment } from "./customersUtils";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.labelAr}
    </span>
  );
}

export function SegmentBadge({ segment }: { segment: Segment }) {
  const meta = SEGMENT_META[segment];
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  iconColor,
  valueColor = "text-ink",
}: {
  label: string;
  value: string;
  hint: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  valueColor?: string;
}) {
  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border">
      <div className="flex items-center justify-between text-xs text-ink-muted mb-1.5">
        <span>{label}</span>
        <Icon className={`w-4 h-4 ${iconColor}`} />
      </div>
      <p
        dir={/^[0-9,.\s]+$/.test(value) ? "ltr" : "rtl"}
        className={`text-lg sm:text-xl font-num font-bold ${valueColor} ${
          /^[0-9,.\s]+$/.test(value) ? "text-right" : ""
        }`}
      >
        {value}
      </p>
      <p className="text-[10px] text-ink-muted mt-1.5">{hint}</p>
    </div>
  );
}
