"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { formatEGP } from "@/data/seed";
import {
  formatPct,
  type DeltaInfo,
  type TooltipPayloadItem,
  type TooltipRowConfig,
} from "./analyticsUtils";

export function AnalyticsTooltip({
  active,
  payload,
  titleKey,
  rows,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipPayloadItem>;
  titleKey: string;
  rows: TooltipRowConfig[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  const title = String(point[titleKey] ?? point.name ?? point.label ?? "");
  return (
    <div
      dir="rtl"
      className="min-w-[150px] p-3 rounded-xl bg-card border border-border shadow-xl text-right font-arabic"
    >
      <p className="text-[11px] font-bold text-ink mb-1.5">{title}</p>
      <div className="space-y-1">
        {rows.map((row) => {
          const raw = point[row.key];
          if (raw === undefined || raw === null) return null;
          const num = Number(raw);
          if (Number.isNaN(num)) return null;
          return (
            <div
              key={row.key}
              className="flex items-center justify-between gap-4 text-[10px]"
            >
              <span className="text-ink-muted">{row.label}</span>
              <span dir="ltr" className="font-num font-bold text-ink">
                {row.format(num)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Sparkline({
  data,
  color,
  id,
}: {
  data: Array<{ v: number }>;
  color: string;
  id: string;
}) {
  return (
    <div className="w-24 h-9 pointer-events-none shrink-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 2, right: 0, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={1.8}
            fill={`url(#${id})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeltaBadge({ delta }: { delta: DeltaInfo }) {
  if (delta.direction === "flat") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cream text-ink-muted border border-border">
        {delta.label === "—" ? "بدون مقارنة" : delta.label}
      </span>
    );
  }
  const up = delta.direction === "up";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-num font-bold border ${
        up
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-red-50 text-red-700 border-red-200"
      }`}
    >
      {up ? (
        <ArrowUpRight className="w-3 h-3" />
      ) : (
        <ArrowDownRight className="w-3 h-3" />
      )}
      {delta.label}
    </span>
  );
}

export function Panel({
  title,
  subtitle,
  icon: Icon,
  action,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-4 min-w-0 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            {Icon && <Icon className="w-4 h-4 text-burgundy" />}
            <span>{title}</span>
          </h2>
          {subtitle && (
            <p className="text-[11px] text-ink-muted mt-0.5">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyLine({ text }: { text: string }) {
  return (
    <div className="py-8 text-center text-[11px] text-ink-muted">{text}</div>
  );
}

export function BreakdownRow({
  label,
  count,
  total,
  revenue,
  color,
}: {
  label: string;
  count: number;
  total: number;
  revenue: number;
  color: string;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="flex items-center gap-1.5 font-semibold text-ink">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: color }}
          />
          {label}
        </span>
        <span className="font-num text-ink-muted">
          <span className="font-bold text-ink">{count}</span> ·{" "}
          {formatPct(pct)}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-cream-deep overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <p
        dir="ltr"
        className="text-[10px] text-ink-muted font-num text-right"
      >
        {formatEGP(revenue)}
      </p>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  iconColor,
  valueColor = "text-ink",
  hint,
  delta,
  hasPrevious,
  sparkData,
  sparkColor,
  sparkId,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  valueColor?: string;
  hint: string;
  delta: DeltaInfo;
  hasPrevious: boolean;
  sparkData: Array<{ v: number }>;
  sparkColor: string;
  sparkId: string;
}) {
  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border">
      <div className="flex items-center justify-between text-xs text-ink-muted mb-1.5">
        <span>{label}</span>
        <Icon className={`w-4 h-4 ${iconColor}`} />
      </div>
      <p
        dir="ltr"
        className={`text-lg sm:text-2xl font-num font-bold text-right ${valueColor}`}
      >
        {value}
      </p>
      <div className="flex items-end justify-between gap-2 mt-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <DeltaBadge delta={delta} />
            {hasPrevious && (
              <span className="text-[9px] text-ink-muted">
                عن الفترة السابقة
              </span>
            )}
          </div>
          <p className="text-[10px] text-ink-muted mt-1.5 truncate">{hint}</p>
        </div>
        <Sparkline data={sparkData} color={sparkColor} id={sparkId} />
      </div>
    </div>
  );
}

export function InsightCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="p-3.5 rounded-2xl bg-card border border-border flex items-start gap-2.5">
      <span className="w-8 h-8 rounded-full bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
        <Icon className="w-3.5 h-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] text-ink-muted">{label}</p>
        <p className="text-xs font-bold text-ink mt-0.5 truncate">{value}</p>
        <p className="text-[10px] text-ink-muted mt-0.5 truncate font-num">
          {hint}
        </p>
      </div>
    </div>
  );
}
