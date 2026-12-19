"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BadgePercent,
  BarChart3,
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Footprints,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  ShoppingBag,
  ShoppingCart,
  Star,
  Ticket,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  eachWeekOfInterval,
  endOfDay,
  endOfMonth,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import {
  ProductAnalyticsTable,
  type ProductPerfRow,
} from "@/components/admin/analytics/ProductAnalyticsTable";
import type {
  Department,
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  PaymentMethod,
} from "@/types/store";

type RangeKey = "7" | "30" | "90" | "all";

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; days: number }> = [
  { key: "7", label: "7 أيام", days: 7 },
  { key: "30", label: "30 يوم", days: 30 },
  { key: "90", label: "90 يوم", days: 90 },
  { key: "all", label: "كل الفترات", days: 0 },
];

const COLORS = {
  burgundy: "#6b0f24",
  burgundySoft: "#8e1f38",
  gold: "#c59b5f",
  goldLight: "#e2c693",
  cream: "#faf5f0",
  creamDeep: "#f3eae1",
  border: "#e9ddd3",
  ink: "#221115",
  inkMuted: "#766065",
  emerald: "#059669",
  blue: "#2563eb",
  purple: "#7c3aed",
  amber: "#d97706",
  stone: "#78716c",
  rose: "#be123c",
};

const STATUS_ORDER: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
];

const STATUS_COLORS: Record<OrderStatus, string> = {
  new: COLORS.amber,
  confirmed: COLORS.blue,
  preparing: COLORS.purple,
  shipping: COLORS.burgundy,
  delivered: COLORS.emerald,
  cancelled: COLORS.stone,
};

const SOURCE_META: Record<OrderSource, { label: string; color: string }> = {
  website: { label: "الموقع", color: COLORS.burgundy },
  whatsapp: { label: "واتساب", color: COLORS.emerald },
  instagram: { label: "إنستجرام", color: COLORS.rose },
  tiktok: { label: "تيك توك", color: COLORS.ink },
  phone: { label: "مكالمة", color: COLORS.gold },
};

const PAYMENT_META: Record<PaymentMethod, { label: string; color: string }> = {
  cod: { label: "عند الاستلام", color: COLORS.burgundy },
  instapay: { label: "إنستاباي", color: COLORS.blue },
  wallet: { label: "محفظة إلكترونية", color: COLORS.gold },
};

const WEEKDAYS: Array<{ day: number; label: string }> = [
  { day: 6, label: "السبت" },
  { day: 0, label: "الأحد" },
  { day: 1, label: "الاثنين" },
  { day: 2, label: "الثلاثاء" },
  { day: 3, label: "الأربعاء" },
  { day: 4, label: "الخميس" },
  { day: 5, label: "الجمعة" },
];

const shortDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  day: "numeric",
  month: "short",
});
const fullDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const monthYearFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  month: "short",
  year: "numeric",
});

function orderDate(o: Order): Date | null {
  const d = new Date(o.createdAt);
  return Number.isNaN(d.getTime()) ? null : d;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function compactNumber(value: number) {
  const n = Math.abs(value);
  if (n >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(value / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(value));
}

function formatPct(value: number, digits = 0) {
  return `${value.toFixed(digits)}%`;
}

function formatHourRange(hour: number) {
  const to12 = (h: number) => {
    const m = ((h + 11) % 12) + 1;
    return `${m} ${h >= 12 ? "م" : "ص"}`;
  };
  return `${to12(hour)} – ${to12((hour + 1) % 24)}`;
}

interface Bucket {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  orders: number;
  units: number;
}

interface DeltaInfo {
  label: string;
  direction: "up" | "down" | "flat";
}

function getDelta(
  current: number,
  previous: number,
  hasPrevious: boolean
): DeltaInfo {
  if (!hasPrevious) return { label: "—", direction: "flat" };
  if (previous === 0) {
    if (current === 0) return { label: "0%", direction: "flat" };
    return { label: "جديد", direction: "up" };
  }
  const pct = ((current - previous) / previous) * 100;
  return {
    label: `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`,
    direction: pct > 0 ? "up" : pct < 0 ? "down" : "flat",
  };
}

function itemsOf(o: Order): OrderItem[] {
  return Array.isArray(o.items) ? o.items : [];
}

interface TooltipPayloadItem {
  value?: number | string;
  name?: string;
  payload?: Record<string, unknown>;
}

interface TooltipRowConfig {
  key: string;
  label: string;
  format: (value: number) => string;
}

function AnalyticsTooltip({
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

function Sparkline({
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

function DeltaBadge({ delta }: { delta: DeltaInfo }) {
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

function Panel({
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

function EmptyLine({ text }: { text: string }) {
  return (
    <div className="py-8 text-center text-[11px] text-ink-muted">{text}</div>
  );
}

function BreakdownRow({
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

function KpiCard({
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

function InsightCard({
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

export default function AdminAnalyticsPage() {
  const { orders, products, coupons, reviews, messages } = useRivaStore();
  const [rangeKey, setRangeKey] = useState<RangeKey>("30");

  const stats = useMemo(() => {
    const now = new Date();
    const rangeEnd = endOfDay(now);

    const allDates = orders
      .map(orderDate)
      .filter((d): d is Date => Boolean(d));

    let rangeStart: Date;
    if (rangeKey === "all") {
      rangeStart = allDates.length
        ? startOfDay(
            new Date(Math.min(...allDates.map((d) => d.getTime())))
          )
        : startOfDay(subDays(now, 29));
    } else {
      const days = RANGE_OPTIONS.find((r) => r.key === rangeKey)?.days ?? 30;
      rangeStart = startOfDay(subDays(now, days - 1));
    }

    const inRange = orders.filter((o) => {
      const d = orderDate(o);
      return Boolean(d && d >= rangeStart && d <= rangeEnd);
    });

    const validOrders = inRange.filter((o) => o.status !== "cancelled");
    const cancelledOrders = inRange.filter((o) => o.status === "cancelled");

    const hasPrevious = rangeKey !== "all";
    let prevStart: Date | null = null;
    let prevEnd: Date | null = null;
    let prevOrders: Order[] = [];
    if (hasPrevious) {
      const days = RANGE_OPTIONS.find((r) => r.key === rangeKey)?.days ?? 30;
      prevStart = startOfDay(subDays(rangeStart, days));
      prevEnd = endOfDay(subDays(rangeStart, 1));
      prevOrders = orders.filter((o) => {
        const d = orderDate(o);
        return Boolean(d && prevStart && prevEnd && d >= prevStart && d <= prevEnd);
      });
    }
    const prevValidOrders = prevOrders.filter((o) => o.status !== "cancelled");

    const revenue = validOrders.reduce((s, o) => s + (o.total || 0), 0);
    const ordersCount = validOrders.length;
    const units = validOrders.reduce(
      (s, o) => s + itemsOf(o).reduce((x, it) => x + (it.qty || 0), 0),
      0
    );
    const aov = ordersCount > 0 ? revenue / ordersCount : 0;
    const maxOrderTotal = validOrders.reduce(
      (m, o) => Math.max(m, o.total || 0),
      0
    );
    const deliveredCount = validOrders.filter(
      (o) => o.status === "delivered"
    ).length;
    const newCount = inRange.filter((o) => o.status === "new").length;

    const subtotalTotal = validOrders.reduce(
      (s, o) => s + (o.subtotal || 0),
      0
    );
    const totalDiscount = validOrders.reduce(
      (s, o) => s + (o.discountAmount || 0),
      0
    );
    const shippingCollected = validOrders.reduce(
      (s, o) => s + (o.shippingFee || 0),
      0
    );
    const discountRate =
      subtotalTotal > 0 ? (totalDiscount / subtotalTotal) * 100 : 0;
    const cancelRate =
      inRange.length > 0 ? (cancelledOrders.length / inRange.length) * 100 : 0;
    const avgItemsPerOrder = ordersCount > 0 ? units / ordersCount : 0;

    const prevRevenue = prevValidOrders.reduce(
      (s, o) => s + (o.total || 0),
      0
    );
    const prevOrdersCount = prevValidOrders.length;
    const prevUnits = prevValidOrders.reduce(
      (s, o) => s + itemsOf(o).reduce((x, it) => x + (it.qty || 0), 0),
      0
    );
    const prevAov = prevOrdersCount > 0 ? prevRevenue / prevOrdersCount : 0;

    // Time buckets
    const daysCount = differenceInCalendarDays(rangeEnd, rangeStart) + 1;
    type BucketDef = Omit<Bucket, "revenue" | "orders" | "units"> & {
      start: Date;
      end: Date;
    };
    let defs: BucketDef[] = [];
    if (daysCount <= 45) {
      defs = eachDayOfInterval({ start: rangeStart, end: rangeEnd }).map(
        (d) => ({
          key: dayKey(d),
          label: shortDateFmt.format(d),
          fullLabel: fullDateFmt.format(d),
          start: startOfDay(d),
          end: endOfDay(d),
        })
      );
    } else if (daysCount <= 370) {
      const weeks = eachWeekOfInterval(
        { start: rangeStart, end: rangeEnd },
        { weekStartsOn: 6 }
      );
      defs = weeks.map((w, i) => {
        const s = startOfDay(w) < rangeStart ? rangeStart : startOfDay(w);
        const weekEnd = endOfDay(addDays(w, 6));
        const e = weekEnd > rangeEnd ? rangeEnd : weekEnd;
        return {
          key: `w-${i}`,
          label: shortDateFmt.format(s),
          fullLabel: `${shortDateFmt.format(s)} – ${shortDateFmt.format(e)}`,
          start: s,
          end: e,
        };
      });
    } else {
      const months = eachMonthOfInterval({ start: rangeStart, end: rangeEnd });
      defs = months.map((m, i) => {
        const ms = startOfMonth(m);
        const me = endOfMonth(m);
        const s = ms < rangeStart ? rangeStart : ms;
        const e = me > rangeEnd ? rangeEnd : me;
        return {
          key: `m-${i}`,
          label: monthYearFmt.format(s),
          fullLabel: monthYearFmt.format(s),
          start: s,
          end: e,
        };
      });
    }

    const buckets: Bucket[] = defs.map((d) => ({
      key: d.key,
      label: d.label,
      fullLabel: d.fullLabel,
      revenue: 0,
      orders: 0,
      units: 0,
    }));

    for (const o of validOrders) {
      const d = orderDate(o);
      if (!d) continue;
      const bucket = defs.find(
        (b) =>
          d >= b.start &&
          d <= b.end &&
          buckets.some((x) => x.key === b.key)
      );
      if (!bucket) continue;
      const target = buckets.find((x) => x.key === bucket.key);
      if (!target) continue;
      target.revenue += o.total || 0;
      target.orders += 1;
      target.units += itemsOf(o).reduce((s, it) => s + (it.qty || 0), 0);
    }

    // Department split + product sales
    let bagsRevenue = 0;
    let shoesRevenue = 0;
    let bagsUnits = 0;
    let shoesUnits = 0;
    const salesMap = new Map<
      string,
      {
        qty: number;
        revenue: number;
        orders: Set<string>;
        meta?: OrderItem;
      }
    >();

    for (const o of validOrders) {
      for (const it of itemsOf(o)) {
        const lineRevenue = (it.price || 0) * (it.qty || 0);
        if (it.department === "bags") {
          bagsRevenue += lineRevenue;
          bagsUnits += it.qty || 0;
        } else {
          shoesRevenue += lineRevenue;
          shoesUnits += it.qty || 0;
        }
        const entry = salesMap.get(it.productId) ?? {
          qty: 0,
          revenue: 0,
          orders: new Set<string>(),
          meta: it,
        };
        entry.qty += it.qty || 0;
        entry.revenue += lineRevenue;
        entry.orders.add(o.id);
        salesMap.set(it.productId, entry);
      }
    }

    const itemRevenueTotal = bagsRevenue + shoesRevenue;
    const bagsPct =
      itemRevenueTotal > 0 ? (bagsRevenue / itemRevenueTotal) * 100 : 0;
    const shoesPct =
      itemRevenueTotal > 0 ? (shoesRevenue / itemRevenueTotal) * 100 : 100 - bagsPct;
    const deptData = [
      {
        key: "bags" as Department,
        name: "الشنط",
        value: bagsRevenue,
        units: bagsUnits,
        percent: bagsPct,
        fill: COLORS.burgundy,
      },
      {
        key: "shoes" as Department,
        name: "الشوزات",
        value: shoesRevenue,
        units: shoesUnits,
        percent: shoesPct,
        fill: COLORS.gold,
      },
    ];

    const productById = new Map(products.map((p) => [p.id, p]));
    const productRows: ProductPerfRow[] = products.map((p) => {
      const sale = salesMap.get(p.id);
      return {
        id: p.id,
        nameAr: p.nameAr || "",
        nameEn: p.nameEn || "",
        image: p.images?.[0] || p.cutoutImage || "",
        department: p.department,
        brand: p.brand || "",
        sku: p.sku || "",
        price: p.price || 0,
        stock: p.stock || 0,
        active: Boolean(p.active),
        units: sale?.qty ?? 0,
        revenue: sale?.revenue ?? 0,
        ordersCount: sale?.orders.size ?? 0,
        share:
          itemRevenueTotal > 0 && sale
            ? (sale.revenue / itemRevenueTotal) * 100
            : 0,
      };
    });

    for (const [id, sale] of salesMap.entries()) {
      if (productById.has(id)) continue;
      const meta = sale.meta;
      productRows.push({
        id,
        nameAr: meta?.nameAr || "",
        nameEn: meta?.nameEn || "",
        image: meta?.image || "",
        department: meta?.department || "shoes",
        brand: "",
        sku: "",
        price: sale.qty > 0 ? sale.revenue / sale.qty : meta?.price || 0,
        stock: 0,
        active: false,
        units: sale.qty,
        revenue: sale.revenue,
        ordersCount: sale.orders.size,
        share:
          itemRevenueTotal > 0 ? (sale.revenue / itemRevenueTotal) * 100 : 0,
      });
    }

    productRows.sort(
      (a, b) =>
        b.revenue - a.revenue ||
        b.units - a.units ||
        (a.nameEn || a.nameAr).localeCompare(b.nameEn || b.nameAr)
    );
    const topProducts = productRows.filter((r) => r.units > 0).slice(0, 5);

    // Weekdays
    const weekdayMap = new Map<number, { revenue: number; orders: number }>();
    WEEKDAYS.forEach((w) => weekdayMap.set(w.day, { revenue: 0, orders: 0 }));
    for (const o of validOrders) {
      const d = orderDate(o);
      if (!d) continue;
      const entry = weekdayMap.get(d.getDay());
      if (!entry) continue;
      entry.revenue += o.total || 0;
      entry.orders += 1;
    }
    const weekdayData = WEEKDAYS.map((w) => ({
      day: w.day,
      label: w.label,
      revenue: weekdayMap.get(w.day)?.revenue ?? 0,
      orders: weekdayMap.get(w.day)?.orders ?? 0,
    }));

    // Statuses
    const statusData = STATUS_ORDER.map((status) => {
      const count = inRange.filter((o) => o.status === status).length;
      return {
        status,
        name: ORDER_STATUS_META[status].labelAr,
        value: count,
        fill: STATUS_COLORS[status],
      };
    });

    // Governorates
    const govMap = new Map<string, { orders: number; revenue: number }>();
    for (const o of validOrders) {
      const name = (o.governorate || "غير محدد").trim() || "غير محدد";
      const entry = govMap.get(name) ?? { orders: 0, revenue: 0 };
      entry.orders += 1;
      entry.revenue += o.total || 0;
      govMap.set(name, entry);
    }
    const govList = Array.from(govMap.entries())
      .map(([name, v]) => ({ name, orders: v.orders, revenue: v.revenue }))
      .sort((a, b) => b.revenue - a.revenue);
    const topGovs = govList.slice(0, 6);
    const maxGovRevenue = topGovs[0]?.revenue ?? 0;

    // Sources + payments
    const sourceData = (Object.keys(SOURCE_META) as OrderSource[])
      .map((key) => {
        const matched = validOrders.filter((o) => o.source === key);
        return {
          key,
          label: SOURCE_META[key].label,
          color: SOURCE_META[key].color,
          count: matched.length,
          revenue: matched.reduce((s, o) => s + (o.total || 0), 0),
        };
      })
      .sort((a, b) => b.count - a.count);

    const paymentData = (Object.keys(PAYMENT_META) as PaymentMethod[])
      .map((key) => {
        const matched = validOrders.filter((o) => o.paymentMethod === key);
        return {
          key,
          label: PAYMENT_META[key].label,
          color: PAYMENT_META[key].color,
          count: matched.length,
          revenue: matched.reduce((s, o) => s + (o.total || 0), 0),
        };
      })
      .sort((a, b) => b.count - a.count);

    // Customers
    const customerMap = new Map<
      string,
      { name: string; phone: string; orders: number; spent: number }
    >();
    for (const o of validOrders) {
      const key = (o.customerPhone || o.customerName || o.id).trim();
      const entry = customerMap.get(key) ?? {
        name: o.customerName || "عميل",
        phone: o.customerPhone || "",
        orders: 0,
        spent: 0,
      };
      entry.orders += 1;
      entry.spent += o.total || 0;
      customerMap.set(key, entry);
    }
    const customers = Array.from(customerMap.values()).sort(
      (a, b) => b.spent - a.spent
    );
    const uniqueCustomers = customers.length;
    const repeatCustomers = customers.filter((c) => c.orders > 1).length;
    const topCustomers = customers.slice(0, 5);

    // Coupons
    const activeCouponsCount = coupons.filter((c) => c.active).length;
    const couponOrdersCount = validOrders.filter((o) =>
      Boolean(o.promoCode && o.promoCode.trim())
    ).length;
    const couponStats = coupons
      .map((c) => {
        const code = c.code.toUpperCase();
        const matched = validOrders.filter(
          (o) => (o.promoCode || "").trim().toUpperCase() === code
        );
        const rangeRevenue = matched.reduce((s, o) => s + (o.total || 0), 0);
        const rangeDiscount = matched.reduce(
          (s, o) => s + (o.discountAmount || 0),
          0
        );
        const expired = Boolean(
          c.expiresAt && new Date(c.expiresAt).getTime() < now.getTime()
        );
        const exhausted = c.maxUses > 0 && c.usedCount >= c.maxUses;
        let statusLabel = "نشط";
        let statusTone = "emerald";
        if (!c.active) {
          statusLabel = "موقوف";
          statusTone = "stone";
        } else if (expired) {
          statusLabel = "منتهي";
          statusTone = "red";
        } else if (exhausted) {
          statusLabel = "مكتمل";
          statusTone = "amber";
        }
        const usagePct =
          c.maxUses > 0
            ? Math.min(100, Math.round((c.usedCount / c.maxUses) * 100))
            : c.usedCount > 0
              ? 100
              : 0;
        return {
          ...c,
          rangeOrders: matched.length,
          rangeRevenue,
          rangeDiscount,
          statusLabel,
          statusTone,
          usagePct,
        };
      })
      .sort((a, b) => {
        const rank = (s: string) =>
          s === "نشط" ? 0 : s === "مكتمل" ? 1 : s === "منتهي" ? 2 : 3;
        return rank(a.statusLabel) - rank(b.statusLabel) || b.usedCount - a.usedCount;
      });

    // Inventory
    const lowStock = products
      .filter((p) => p.stock <= 10)
      .sort((a, b) => a.stock - b.stock);
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    const stockUnits = products.reduce((s, p) => s + (p.stock || 0), 0);
    const stockValue = products
      .filter((p) => p.active)
      .reduce((s, p) => s + (p.price || 0) * (p.stock || 0), 0);

    // Reviews
    const avgRating =
      reviews.length > 0
        ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length
        : 0;
    const activeReviewsCount = reviews.filter((r) => r.active).length;
    const ratingDist = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => Math.round(r.rating || 0) === star).length,
    }));
    const latestReviews = [...reviews]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      )
      .slice(0, 2);

    // Messages
    const unreadMessages = messages.filter((m) => !m.read).length;
    const rangeMessages = messages.filter((m) => {
      const d = new Date(m.createdAt);
      return !Number.isNaN(d.getTime()) && d >= rangeStart && d <= rangeEnd;
    });
    const latestMessages = [...messages]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 3);

    // Peak hour
    const hourMap = new Map<number, number>();
    for (const o of validOrders) {
      const d = orderDate(o);
      if (!d) continue;
      const h = d.getHours();
      hourMap.set(h, (hourMap.get(h) ?? 0) + 1);
    }
    let peakHour: number | null = null;
    let peakHourCount = 0;
    hourMap.forEach((count, hour) => {
      if (count > peakHourCount) {
        peakHour = hour;
        peakHourCount = count;
      }
    });

    // Best insights
    const bestBucket = buckets.reduce<Bucket | null>(
      (best, b) => (b.revenue > (best?.revenue ?? 0) ? b : best),
      null
    );
    const bestWeekday = weekdayData.reduce<{
      day: number;
      label: string;
      revenue: number;
      orders: number;
    } | null>(
      (best, d) => (d.revenue > (best?.revenue ?? 0) ? d : best),
      null
    );
    const topProduct = topProducts[0] ?? null;
    const topGov = topGovs[0] ?? null;

    // Sparklines
    const sparkRevenue = buckets.map((b) => ({ v: b.revenue }));
    const sparkOrders = buckets.map((b) => ({ v: b.orders }));
    const sparkAov = buckets.map((b) => ({
      v: b.orders > 0 ? b.revenue / b.orders : 0,
    }));
    const sparkUnits = buckets.map((b) => ({ v: b.units }));

    const periodLabel = `${shortDateFmt.format(rangeStart)} – ${shortDateFmt.format(now)}`;
    const prevLabel =
      prevStart && prevEnd
        ? `${shortDateFmt.format(prevStart)} – ${shortDateFmt.format(prevEnd)}`
        : "";

    return {
      rangeStart,
      rangeEnd,
      now,
      periodLabel,
      prevLabel,
      hasPrevious,
      inRange,
      validOrders,
      cancelledOrders,
      revenue,
      ordersCount,
      units,
      aov,
      maxOrderTotal,
      deliveredCount,
      newCount,
      subtotalTotal,
      totalDiscount,
      shippingCollected,
      discountRate,
      cancelRate,
      avgItemsPerOrder,
      deltaRevenue: getDelta(revenue, prevRevenue, hasPrevious),
      deltaOrders: getDelta(ordersCount, prevOrdersCount, hasPrevious),
      deltaAov: getDelta(aov, prevAov, hasPrevious),
      deltaUnits: getDelta(units, prevUnits, hasPrevious),
      buckets,
      sparkRevenue,
      sparkOrders,
      sparkAov,
      sparkUnits,
      bagsRevenue,
      shoesRevenue,
      bagsUnits,
      shoesUnits,
      bagsPct,
      shoesPct,
      itemRevenueTotal,
      deptData,
      productRows,
      topProducts,
      weekdayData,
      statusData,
      govList,
      topGovs,
      maxGovRevenue,
      sourceData,
      paymentData,
      uniqueCustomers,
      repeatCustomers,
      topCustomers,
      activeCouponsCount,
      couponOrdersCount,
      couponStats,
      lowStock,
      outOfStock,
      stockUnits,
      stockValue,
      avgRating,
      activeReviewsCount,
      ratingDist,
      latestReviews,
      unreadMessages,
      rangeMessagesCount: rangeMessages.length,
      latestMessages,
      peakHour,
      peakHourCount,
      bestBucket,
      bestWeekday,
      topProduct,
      topGov,
    };
  }, [orders, products, coupons, reviews, messages, rangeKey]);

  const trendTooltipRows: TooltipRowConfig[] = [
    { key: "revenue", label: "المبيعات", format: (v) => formatEGP(v) },
    { key: "orders", label: "الأوردرات", format: (v) => `${v} أوردر` },
    { key: "units", label: "القطع", format: (v) => `${v} قطعة` },
  ];
  const deptTooltipRows: TooltipRowConfig[] = [
    { key: "value", label: "المبيعات", format: (v) => formatEGP(v) },
    { key: "units", label: "القطع", format: (v) => `${v} قطعة` },
  ];
  const weekdayTooltipRows: TooltipRowConfig[] = [
    { key: "revenue", label: "المبيعات", format: (v) => formatEGP(v) },
    { key: "orders", label: "الأوردرات", format: (v) => `${v} أوردر` },
  ];
  const statusTooltipRows: TooltipRowConfig[] = [
    { key: "value", label: "عدد الأوردرات", format: (v) => `${v} أوردر` },
  ];
  const govTooltipRows: TooltipRowConfig[] = [
    { key: "revenue", label: "المبيعات", format: (v) => formatEGP(v) },
    { key: "orders", label: "الأوردرات", format: (v) => `${v} أوردر` },
  ];

  const activeRangeLabel =
    RANGE_OPTIONS.find((r) => r.key === rangeKey)?.label ?? "";

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-border">
        <p className="text-[11px] text-gold font-medium">تحليل أداء المتجر</p>
        <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
          الإحصائيات والتحليلات
        </h1>
        <p className="text-[11px] text-ink-muted mt-1">
          مبيعات، أوردرات، عملاء، مخزون، كوبونات وآراء العملاء — كل الأرقام محدثة
          لحظيًا
        </p>
      </div>

      {/* Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          dir="rtl"
          role="tablist"
          aria-label="الفترة الزمنية"
          className="inline-flex items-center gap-1 p-1 rounded-full bg-card border border-border"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = rangeKey === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRangeKey(opt.key)}
                className={`h-8 px-3.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? "bg-burgundy text-cream shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border">
            <CalendarDays className="w-3.5 h-3.5 text-burgundy" />
            <span className="font-num font-semibold text-ink">
              {stats.periodLabel}
            </span>
          </span>
          {stats.hasPrevious && stats.prevLabel && (
            <span className="px-3 py-1.5 rounded-full bg-card border border-border">
              مقارنة بـ <span className="font-num">{stats.prevLabel}</span>
            </span>
          )}
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          label="إجمالي المبيعات"
          value={formatEGP(stats.revenue)}
          icon={TrendingUp}
          iconColor="text-burgundy"
          valueColor="text-burgundy"
          hint={`${stats.ordersCount} أوردر صافي في الفترة`}
          delta={stats.deltaRevenue}
          hasPrevious={stats.hasPrevious}
          sparkData={stats.sparkRevenue}
          sparkColor={COLORS.burgundy}
          sparkId="sparkRevenue"
        />
        <KpiCard
          label="صافي الأوردرات"
          value={String(stats.ordersCount)}
          icon={ShoppingBag}
          iconColor="text-ink-muted"
          hint={`${stats.deliveredCount} تم تسليمه · ${stats.newCount} جديد`}
          delta={stats.deltaOrders}
          hasPrevious={stats.hasPrevious}
          sparkData={stats.sparkOrders}
          sparkColor={COLORS.gold}
          sparkId="sparkOrders"
        />
        <KpiCard
          label="متوسط قيمة الأوردر"
          value={formatEGP(stats.aov)}
          icon={BadgePercent}
          iconColor="text-gold"
          hint={`أعلى أوردر: ${formatEGP(stats.maxOrderTotal)}`}
          delta={stats.deltaAov}
          hasPrevious={stats.hasPrevious}
          sparkData={stats.sparkAov}
          sparkColor={COLORS.burgundySoft}
          sparkId="sparkAov"
        />
        <KpiCard
          label="القطع المباعة"
          value={String(stats.units)}
          icon={Boxes}
          iconColor="text-burgundy"
          hint={`${stats.avgItemsPerOrder.toFixed(1)} قطعة لكل أوردر`}
          delta={stats.deltaUnits}
          hasPrevious={stats.hasPrevious}
          sparkData={stats.sparkUnits}
          sparkColor={COLORS.burgundy}
          sparkId="sparkUnits"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span>العملاء</span>
            <Users className="w-4 h-4 text-burgundy" />
          </div>
          <p className="font-num text-lg font-bold text-ink mt-1">
            {stats.uniqueCustomers}
          </p>
          <p className="text-[10px] text-ink-muted mt-0.5">
            {stats.repeatCustomers} عميل متكرر
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span>نسبة الإلغاء</span>
            <AlertTriangle className="w-4 h-4 text-gold" />
          </div>
          <p className="font-num text-lg font-bold text-ink mt-1">
            {formatPct(stats.cancelRate, 1)}
          </p>
          <p className="text-[10px] text-ink-muted mt-0.5">
            {stats.cancelledOrders.length} من {stats.inRange.length} أوردر
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span>متوسط القطع / أوردر</span>
            <Package className="w-4 h-4 text-ink-muted" />
          </div>
          <p className="font-num text-lg font-bold text-ink mt-1">
            {stats.avgItemsPerOrder.toFixed(1)}
          </p>
          <p className="text-[10px] text-ink-muted mt-0.5">قطعة لكل أوردر</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span>إجمالي الخصومات</span>
            <Ticket className="w-4 h-4 text-burgundy" />
          </div>
          <p
            dir="ltr"
            className="font-num text-lg font-bold text-burgundy mt-1 text-right"
          >
            {formatEGP(stats.totalDiscount)}
          </p>
          <p className="text-[10px] text-ink-muted mt-0.5">
            {stats.couponOrdersCount} أوردر بكوبون ·{" "}
            {formatPct(stats.discountRate, 1)} من القيمة
          </p>
        </div>
      </div>

      {/* Main Trend + Department Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
        <Panel
          className="xl:col-span-8"
          title="حركة المبيعات والأوردرات"
          subtitle={`تطور الأداء خلال ${activeRangeLabel}`}
          icon={BarChart3}
          action={
            <div className="flex items-center gap-3 text-[10px] text-ink-muted">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-burgundy" />
                المبيعات
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-gold-light" />
                الأوردرات
              </span>
            </div>
          }
        >
          <div dir="ltr" className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={stats.buckets}
                margin={{ top: 10, right: 4, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="trendRevenueFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={COLORS.burgundy}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="100%"
                      stopColor={COLORS.burgundy}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke={COLORS.border}
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: COLORS.inkMuted }}
                  minTickGap={18}
                  interval="preserveStartEnd"
                />
                <YAxis
                  yAxisId="rev"
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  width={42}
                  tick={{ fontSize: 10, fill: COLORS.inkMuted }}
                  tickFormatter={(v) => compactNumber(Number(v))}
                />
                <YAxis
                  yAxisId="ord"
                  orientation="left"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={24}
                  tick={{ fontSize: 10, fill: COLORS.inkMuted }}
                />
                <Tooltip
                  cursor={{ stroke: COLORS.border, strokeWidth: 1 }}
                  content={(props) => (
                    <AnalyticsTooltip
                      active={Boolean(props.active)}
                      payload={
                        props.payload as
                          | ReadonlyArray<TooltipPayloadItem>
                          | undefined
                      }
                      titleKey="fullLabel"
                      rows={trendTooltipRows}
                    />
                  )}
                />
                <Bar
                  yAxisId="ord"
                  dataKey="orders"
                  name="الأوردرات"
                  fill={COLORS.goldLight}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={18}
                />
                <Area
                  yAxisId="rev"
                  type="monotone"
                  dataKey="revenue"
                  name="المبيعات"
                  stroke={COLORS.burgundy}
                  strokeWidth={2.5}
                  fill="url(#trendRevenueFill)"
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: COLORS.burgundy,
                    stroke: "#fff",
                    strokeWidth: 2,
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border/70">
            <div>
              <p className="text-[10px] text-ink-muted">قيمة المنتجات</p>
              <p
                dir="ltr"
                className="font-num text-xs font-bold text-ink mt-0.5 text-right"
              >
                {formatEGP(stats.subtotalTotal)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-ink-muted">رسوم الشحن</p>
              <p
                dir="ltr"
                className="font-num text-xs font-bold text-ink mt-0.5 text-right"
              >
                {formatEGP(stats.shippingCollected)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-ink-muted">الخصومات</p>
              <p
                dir="ltr"
                className="font-num text-xs font-bold text-burgundy mt-0.5 text-right"
              >
                {stats.totalDiscount > 0 ? "-" : ""}
                {formatEGP(stats.totalDiscount)}
              </p>
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="توزيع المبيعات حسب القسم"
          subtitle="الشنط مقابل الشوزات"
          icon={Footprints}
        >
          {stats.itemRevenueTotal > 0 ? (
            <div dir="ltr" className="relative h-[205px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.deptData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={86}
                    paddingAngle={3}
                    cornerRadius={6}
                    stroke="none"
                  >
                    {stats.deptData.map((entry) => (
                      <Cell key={entry.key} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={(props) => (
                      <AnalyticsTooltip
                        active={Boolean(props.active)}
                        payload={
                          props.payload as
                            | ReadonlyArray<TooltipPayloadItem>
                            | undefined
                        }
                        titleKey="name"
                        rows={deptTooltipRows}
                      />
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div
                dir="rtl"
                className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
              >
                <span className="text-[10px] text-ink-muted">
                  مبيعات المنتجات
                </span>
                <span
                  dir="ltr"
                  className="font-num text-base font-bold text-burgundy"
                >
                  {formatEGP(stats.itemRevenueTotal)}
                </span>
              </div>
            </div>
          ) : (
            <div
              dir="ltr"
              className="h-[205px] flex items-center justify-center"
            >
              <div className="w-36 h-36 rounded-full border-[14px] border-cream-deep flex items-center justify-center">
                <span
                  dir="rtl"
                  className="text-[11px] text-ink-muted text-center px-4"
                >
                  لا توجد مبيعات في الفترة
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {stats.deptData.map((d) => (
              <div
                key={d.key}
                className="p-3 rounded-xl bg-cream/60 border border-border"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.fill }}
                    />
                    {d.key === "bags" ? (
                      <ShoppingBag className="w-3.5 h-3.5 text-burgundy" />
                    ) : (
                      <Footprints className="w-3.5 h-3.5 text-gold" />
                    )}
                    <span>{d.name}</span>
                  </span>
                  <span dir="ltr" className="font-num font-bold text-ink">
                    {formatPct(d.percent, 1)}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[11px]">
                  <span dir="ltr" className="font-num font-bold text-burgundy">
                    {formatEGP(d.value)}
                  </span>
                  <span className="font-num text-ink-muted">
                    {d.units} قطعة
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Insights Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <InsightCard
          icon={CalendarDays}
          label="أفضل يوم مبيعات"
          value={
            stats.bestBucket && stats.bestBucket.revenue > 0
              ? stats.bestBucket.fullLabel
              : "لا توجد مبيعات"
          }
          hint={
            stats.bestBucket && stats.bestBucket.revenue > 0
              ? formatEGP(stats.bestBucket.revenue)
              : "—"
          }
        />
        <InsightCard
          icon={BarChart3}
          label="أعلى أيام الأسبوع"
          value={
            stats.bestWeekday && stats.bestWeekday.revenue > 0
              ? stats.bestWeekday.label
              : "لا توجد مبيعات"
          }
          hint={
            stats.bestWeekday && stats.bestWeekday.revenue > 0
              ? formatEGP(stats.bestWeekday.revenue)
              : "—"
          }
        />
        <InsightCard
          icon={Clock}
          label="أكثر ساعة طلبًا"
          value={
            stats.peakHour !== null
              ? formatHourRange(stats.peakHour)
              : "لا توجد أوردرات"
          }
          hint={
            stats.peakHour !== null
              ? `${stats.peakHourCount} أوردر`
              : "—"
          }
        />
        <InsightCard
          icon={MapPin}
          label="أكثر محافظة طلبًا"
          value={stats.topGov ? stats.topGov.name : "لا توجد أوردرات"}
          hint={
            stats.topGov
              ? `${stats.topGov.orders} أوردر · ${formatEGP(stats.topGov.revenue)}`
              : "—"
          }
        />
      </div>

      {/* Weekday + Statuses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <Panel
          className="lg:col-span-7"
          title="المبيعات حسب أيام الأسبوع"
          subtitle="أعلى يوم بيتم فيه البيع خلال الفترة"
          icon={BarChart3}
        >
          <div dir="ltr" className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.weekdayData}
                margin={{ top: 10, right: 4, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke={COLORS.border}
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: COLORS.inkMuted }}
                />
                <YAxis
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  width={42}
                  tick={{ fontSize: 10, fill: COLORS.inkMuted }}
                  tickFormatter={(v) => compactNumber(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: "rgba(107,15,36,0.04)" }}
                  content={(props) => (
                    <AnalyticsTooltip
                      active={Boolean(props.active)}
                      payload={
                        props.payload as
                          | ReadonlyArray<TooltipPayloadItem>
                          | undefined
                      }
                      titleKey="label"
                      rows={weekdayTooltipRows}
                    />
                  )}
                />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]} maxBarSize={38}>
                  {stats.weekdayData.map((entry) => (
                    <Cell
                      key={entry.label}
                      fill={
                        stats.bestWeekday &&
                        entry.revenue > 0 &&
                        entry.day === stats.bestWeekday.day
                          ? COLORS.gold
                          : COLORS.burgundy
                      }
                      opacity={entry.revenue > 0 ? 1 : 0.25}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          className="lg:col-span-5"
          title="حالات الأوردرات"
          subtitle={`كل الأوردرات في الفترة (${stats.inRange.length} أوردر)`}
          icon={CheckCircle2}
        >
          {stats.inRange.length > 0 ? (
            <div className="space-y-4">
              <div dir="ltr" className="relative h-[175px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.statusData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={54}
                      outerRadius={76}
                      paddingAngle={3}
                      cornerRadius={5}
                      stroke="none"
                    >
                      {stats.statusData
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.status} fill={entry.fill} />
                        ))}
                    </Pie>
                    <Tooltip
                      content={(props) => (
                        <AnalyticsTooltip
                          active={Boolean(props.active)}
                          payload={
                            props.payload as
                              | ReadonlyArray<TooltipPayloadItem>
                              | undefined
                          }
                          titleKey="name"
                          rows={statusTooltipRows}
                        />
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div
                  dir="rtl"
                  className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
                >
                  <span className="font-num text-xl font-bold text-ink">
                    {stats.inRange.length}
                  </span>
                  <span className="text-[10px] text-ink-muted">أوردر</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                {stats.statusData.map((s) => {
                  const pct =
                    stats.inRange.length > 0
                      ? (s.value / stats.inRange.length) * 100
                      : 0;
                  return (
                    <div
                      key={s.status}
                      className="flex items-center justify-between gap-2 text-[10px]"
                    >
                      <span className="flex items-center gap-1.5 text-ink-muted min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: s.fill }}
                        />
                        <span className="truncate">{s.name}</span>
                      </span>
                      <span className="font-num font-bold text-ink shrink-0">
                        {s.value}
                        <span className="text-ink-muted font-normal mr-1">
                          ({formatPct(pct)})
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyLine text="لا توجد أوردرات في الفترة المحددة" />
          )}
        </Panel>
      </div>

      {/* Governorates + Channels & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <Panel
          className="lg:col-span-6"
          title="المحافظات الأكثر طلبًا"
          subtitle="أعلى 6 محافظات حسب قيمة المبيعات"
          icon={Building2}
        >
          {stats.topGovs.length > 0 ? (
            <div dir="ltr" className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.topGovs}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
                  barCategoryGap={10}
                >
                  <CartesianGrid
                    strokeDasharray="4 4"
                    horizontal={false}
                    stroke={COLORS.border}
                  />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={88}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: COLORS.ink }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(107,15,36,0.04)" }}
                    content={(props) => (
                      <AnalyticsTooltip
                        active={Boolean(props.active)}
                        payload={
                          props.payload as
                            | ReadonlyArray<TooltipPayloadItem>
                            | undefined
                        }
                        titleKey="name"
                        rows={govTooltipRows}
                      />
                    )}
                  />
                  <Bar
                    dataKey="revenue"
                    fill={COLORS.burgundy}
                    radius={[0, 8, 8, 0]}
                    barSize={16}
                  >
                    {stats.topGovs.map((entry, i) => (
                      <Cell
                        key={entry.name}
                        fill={i === 0 ? COLORS.gold : COLORS.burgundy}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyLine text="لا توجد أوردرات في الفترة المحددة" />
          )}
        </Panel>

        <Panel
          className="lg:col-span-6"
          title="قنوات البيع وطرق الدفع"
          subtitle="مصادر الأوردرات الصافية وطرق السداد"
          icon={Wallet}
        >
          {stats.ordersCount === 0 ? (
            <EmptyLine text="لا توجد أوردرات في الفترة المحددة" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5 text-burgundy" />
                  <span>مصادر الأوردرات</span>
                </h3>
                <div className="space-y-3">
                  {stats.sourceData.map((s) => (
                    <BreakdownRow
                      key={s.key}
                      label={s.label}
                      count={s.count}
                      total={stats.ordersCount}
                      revenue={s.revenue}
                      color={s.color}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-burgundy" />
                  <span>طرق الدفع</span>
                </h3>
                <div className="space-y-3">
                  {stats.paymentData.map((p) => (
                    <BreakdownRow
                      key={p.key}
                      label={p.label}
                      count={p.count}
                      total={stats.ordersCount}
                      revenue={p.revenue}
                      color={p.color}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </Panel>
      </div>

      {/* Top Products + Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <Panel
          className="lg:col-span-7"
          title="أفضل 5 منتجات مبيعًا"
          subtitle="مرتبة حسب قيمة المبيعات خلال الفترة"
          icon={ShoppingBag}
          action={
            <Link
              href="/admin/products"
              className="text-[11px] font-semibold text-burgundy hover:underline"
            >
              إدارة المنتجات
            </Link>
          }
        >
          {stats.topProducts.length === 0 ? (
            <EmptyLine text="لا توجد مبيعات منتجات في الفترة المحددة" />
          ) : (
            <div className="divide-y divide-border/70">
              {stats.topProducts.map((p, idx) => {
                const maxRev = stats.topProducts[0]?.revenue || 1;
                const name = p.nameEn || p.nameAr || p.sku;
                return (
                  <div
                    key={p.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3"
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-[10px] font-num font-bold flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? "bg-gold text-white"
                          : idx === 1
                            ? "bg-burgundy/10 text-burgundy"
                            : "bg-cream text-ink-muted"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    {p.image ? (
                      <Image
                        src={p.image}
                        alt={name}
                        width={40}
                        height={46}
                        unoptimized={
                          !p.image.startsWith("/") &&
                          !p.image.includes("res.cloudinary.com")
                        }
                        className="w-10 h-[46px] rounded-lg object-cover bg-studio border border-border shrink-0"
                      />
                    ) : (
                      <span className="w-10 h-[46px] rounded-lg bg-cream border border-border flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4 text-ink-muted" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-ink truncate">
                          {name}
                        </p>
                        <span
                          dir="ltr"
                          className="font-num text-xs font-bold text-burgundy shrink-0"
                        >
                          {formatEGP(p.revenue)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <div className="h-1.5 flex-1 rounded-full bg-cream-deep overflow-hidden">
                          <div
                            className="h-full rounded-full bg-burgundy"
                            style={{
                              width: `${Math.min(100, (p.revenue / maxRev) * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-ink-muted font-num shrink-0">
                          {p.units} قطعة · {p.ordersCount} أوردر
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          className="lg:col-span-5"
          title="أفضل العملاء"
          subtitle="أعلى العملاء إنفاقًا خلال الفترة"
          icon={Users}
          action={
            <Link
              href="/admin/customers"
              className="text-[11px] font-semibold text-burgundy hover:underline"
            >
              كل العملاء
            </Link>
          }
        >
          {stats.topCustomers.length === 0 ? (
            <EmptyLine text="لا يوجد عملاء في الفترة المحددة" />
          ) : (
            <div className="divide-y divide-border/70">
              {stats.topCustomers.map((c, idx) => (
                <div
                  key={`${c.phone}-${idx}`}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full text-[11px] font-num font-bold flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? "bg-gold/20 text-gold"
                          : "bg-burgundy/10 text-burgundy"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">
                        {c.name}
                      </p>
                      <p
                        dir="ltr"
                        className="text-[10px] text-ink-muted font-num text-right"
                      >
                        {c.phone}
                      </p>
                    </div>
                  </div>
                  <div className="text-left shrink-0">
                    <p
                      dir="ltr"
                      className="font-num text-xs font-bold text-burgundy"
                    >
                      {formatEGP(c.spent)}
                    </p>
                    <p className="text-[10px] text-ink-muted font-num text-left">
                      {c.orders} أوردر
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* TanStack Product Table */}
      <ProductAnalyticsTable rows={stats.productRows} />

      {/* Coupons + Inventory */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
        <Panel
          className="xl:col-span-7"
          title="أداء أكواد الخصم"
          subtitle={`${coupons.length} كوبون · ${stats.activeCouponsCount} نشط · ${stats.couponOrdersCount} أوردر استخدم كوبون`}
          icon={Ticket}
          action={
            <Link
              href="/admin/coupons"
              className="text-[11px] font-semibold text-burgundy hover:underline"
            >
              إدارة الكوبونات
            </Link>
          }
        >
          {stats.couponStats.length === 0 ? (
            <EmptyLine text="لا توجد أكواد خصم مضافة حاليًا" />
          ) : (
            <div className="space-y-2.5">
              {stats.couponStats.map((c) => {
                const toneClass =
                  c.statusTone === "emerald"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : c.statusTone === "amber"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : c.statusTone === "red"
                        ? "bg-red-50 text-red-700 border-red-200"
                        : "bg-stone-100 text-stone-600 border-stone-200";
                return (
                  <div
                    key={c.code}
                    className="p-3 rounded-xl bg-cream/50 border border-border space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          dir="ltr"
                          className="font-num font-bold text-xs text-burgundy bg-burgundy/10 px-2 py-0.5 rounded-md"
                        >
                          {c.code}
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          {c.type === "percent"
                            ? `${c.value}% خصم`
                            : `${formatEGP(c.value)} خصم`}
                          {c.minOrder > 0
                            ? ` · حد أدنى ${formatEGP(c.minOrder)}`
                            : ""}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${toneClass}`}
                      >
                        {c.statusLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-cream-deep overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${c.usagePct}%`,
                            backgroundColor:
                              c.statusTone === "emerald"
                                ? COLORS.burgundy
                                : COLORS.gold,
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-ink-muted font-num shrink-0">
                        {c.maxUses > 0
                          ? `${c.usedCount} / ${c.maxUses} استخدام`
                          : `${c.usedCount} استخدام · غير محدود`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-ink-muted">
                      <span>
                        أوردرات الفترة:{" "}
                        <span className="font-num font-semibold text-ink">
                          {c.rangeOrders}
                        </span>
                      </span>
                      <span>
                        خصم الفترة:{" "}
                        <span
                          dir="ltr"
                          className="font-num font-semibold text-burgundy inline-block"
                        >
                          {formatEGP(c.rangeDiscount)}
                        </span>
                      </span>
                      <span>
                        إيراد الفترة:{" "}
                        <span
                          dir="ltr"
                          className="font-num font-semibold text-ink inline-block"
                        >
                          {formatEGP(c.rangeRevenue)}
                        </span>
                      </span>
                      {c.expiresAt && (
                        <span>
                          ينتهي:{" "}
                          <span className="font-num text-ink">
                            {shortDateFmt.format(new Date(c.expiresAt))}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="صحة المخزون"
          subtitle="قيمة البضاعة والتنبيهات"
          icon={Boxes}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p className="text-[10px] text-ink-muted">قيمة المخزون</p>
              <p
                dir="ltr"
                className="font-num text-sm font-bold text-burgundy mt-0.5 text-right"
              >
                {formatEGP(stats.stockValue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p className="text-[10px] text-ink-muted">إجمالي القطع</p>
              <p className="font-num text-sm font-bold text-ink mt-0.5">
                {stats.stockUnits}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p className="text-[10px] text-ink-muted">نفد من المخزون</p>
              <p
                className={`font-num text-sm font-bold mt-0.5 ${
                  stats.outOfStock > 0 ? "text-red-700" : "text-ink"
                }`}
              >
                {stats.outOfStock}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p className="text-[10px] text-ink-muted">مخزون منخفض</p>
              <p
                className={`font-num text-sm font-bold mt-0.5 ${
                  stats.lowStock.length > 0 ? "text-amber-700" : "text-ink"
                }`}
              >
                {stats.lowStock.length}
              </p>
            </div>
          </div>

          <div className="pt-1">
            <h3 className="text-[11px] font-bold text-ink flex items-center gap-1.5 mb-1">
              <AlertTriangle className="w-3.5 h-3.5 text-gold" />
              <span>منتجات تحتاج تزويد</span>
            </h3>
            {stats.lowStock.length === 0 ? (
              <p className="text-[11px] text-ink-muted py-2">
                كل المنتجات بمخزون كافٍ.
              </p>
            ) : (
              <div className="divide-y divide-border/70">
                {stats.lowStock.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {p.images?.[0] ? (
                        <Image
                          src={p.images[0]}
                          alt={p.nameAr || p.nameEn}
                          width={32}
                          height={36}
                          unoptimized={
                            !p.images[0].startsWith("/") &&
                            !p.images[0].includes("res.cloudinary.com")
                          }
                          className="w-8 h-9 rounded-lg object-cover bg-studio border border-border shrink-0"
                        />
                      ) : (
                        <span className="w-8 h-9 rounded-lg bg-cream border border-border shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate max-w-[150px]">
                          {p.nameEn || p.nameAr}
                        </p>
                        <p className="text-[10px] text-ink-muted">
                          {p.department === "bags" ? "شنطة" : "شوز"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-num text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                        p.stock <= 0
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {p.stock <= 0 ? "نفد" : `${p.stock} قطعة`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>

      {/* Reviews + Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <Panel
          className="lg:col-span-7"
          title="آراء العملاء"
          subtitle={`${reviews.length} تقييم · ${stats.activeReviewsCount} ظاهر بالمتجر`}
          icon={Star}
        >
          <div className="flex flex-wrap items-center gap-5">
            <div className="text-center px-4 py-3 rounded-2xl bg-cream/60 border border-border min-w-[128px]">
              <p className="font-num text-3xl font-bold text-burgundy">
                {stats.avgRating.toFixed(1)}
              </p>
              <div className="flex items-center justify-center gap-0.5 my-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-3.5 h-3.5 ${
                      n <= Math.round(stats.avgRating)
                        ? "text-gold fill-current"
                        : "text-ink-muted/30"
                    }`}
                  />
                ))}
              </div>
              <p className="text-[10px] text-ink-muted">من 5 نجوم</p>
            </div>

            <div className="flex-1 min-w-[170px] space-y-1.5">
              {stats.ratingDist.map((r) => (
                <div
                  key={r.star}
                  className="flex items-center gap-2 text-[10px]"
                >
                  <span className="flex items-center gap-0.5 w-7 text-ink-muted font-num shrink-0">
                    {r.star}
                    <Star className="w-2.5 h-2.5 text-gold fill-current" />
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-cream-deep overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{
                        width: `${
                          reviews.length > 0
                            ? (r.count / reviews.length) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="font-num w-5 text-left text-ink-muted shrink-0">
                    {r.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {stats.latestReviews.length > 0 && (
            <div className="pt-3 border-t border-border/70 space-y-2.5">
              {stats.latestReviews.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-cream/50 border border-border space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink" dir="ltr">
                      {r.name}
                    </span>
                    <span className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3 h-3 ${
                            n <= Math.round(r.rating || 0)
                              ? "text-gold fill-current"
                              : "text-ink-muted/30"
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="text-[10px] text-ink-muted">
                    على منتج: {r.piece}
                  </p>
                  <p className="text-[11px] text-ink line-clamp-2">
                    {r.quote}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          className="lg:col-span-5"
          title="الرسائل"
          subtitle="ملخص صندوق رسائل العملاء"
          icon={Mail}
          action={
            <Link
              href="/admin/messages"
              className="text-[11px] font-semibold text-burgundy hover:underline"
            >
              فتح الرسائل
            </Link>
          }
        >
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p className="font-num text-lg font-bold text-ink">
                {messages.length}
              </p>
              <p className="text-[10px] text-ink-muted mt-0.5">الإجمالي</p>
            </div>
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p
                className={`font-num text-lg font-bold ${
                  stats.unreadMessages > 0 ? "text-burgundy" : "text-ink"
                }`}
              >
                {stats.unreadMessages}
              </p>
              <p className="text-[10px] text-ink-muted mt-0.5">غير مقروءة</p>
            </div>
            <div className="p-3 rounded-xl bg-cream/60 border border-border">
              <p className="font-num text-lg font-bold text-ink">
                {stats.rangeMessagesCount}
              </p>
              <p className="text-[10px] text-ink-muted mt-0.5">في الفترة</p>
            </div>
          </div>

          {stats.latestMessages.length === 0 ? (
            <EmptyLine text="لا توجد رسائل حاليًا" />
          ) : (
            <div className="divide-y divide-border/70">
              {stats.latestMessages.map((m) => (
                <div key={m.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-ink min-w-0">
                      {!m.read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-burgundy shrink-0" />
                      )}
                      <span className="truncate">{m.name}</span>
                    </span>
                    <span className="text-[10px] text-ink-muted font-num shrink-0">
                      {shortDateFmt.format(new Date(m.createdAt))}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-muted line-clamp-1">
                    {m.message}
                  </p>
                </div>
              ))}
            </div>
          )}

          <Link
            href="/admin/messages"
            className="flex items-center justify-center gap-1.5 h-9 rounded-full border border-border bg-cream/60 text-[11px] font-semibold text-ink hover:border-burgundy hover:text-burgundy transition"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>إدارة كل الرسائل</span>
          </Link>
        </Panel>
      </div>
    </div>
  );
}
