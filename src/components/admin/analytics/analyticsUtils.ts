import type {
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  PaymentMethod,
} from "@/types/store";

export type RangeKey = "7" | "30" | "90" | "all";

export const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; days: number }> = [
  { key: "7", label: "7 أيام", days: 7 },
  { key: "30", label: "30 يوم", days: 30 },
  { key: "90", label: "90 يوم", days: 90 },
  { key: "all", label: "كل الفترات", days: 0 },
];

export const COLORS = {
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

export const STATUS_ORDER: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
];

export const STATUS_COLORS: Record<OrderStatus, string> = {
  new: COLORS.amber,
  confirmed: COLORS.blue,
  preparing: COLORS.purple,
  shipping: COLORS.burgundy,
  delivered: COLORS.emerald,
  cancelled: COLORS.stone,
};

export const SOURCE_META: Record<OrderSource, { label: string; color: string }> = {
  website: { label: "الموقع", color: COLORS.burgundy },
  whatsapp: { label: "واتساب", color: COLORS.emerald },
  instagram: { label: "إنستجرام", color: COLORS.rose },
  tiktok: { label: "تيك توك", color: COLORS.ink },
  phone: { label: "مكالمة", color: COLORS.gold },
};

export const PAYMENT_META: Record<PaymentMethod, { label: string; color: string }> = {
  cod: { label: "عند الاستلام", color: COLORS.burgundy },
  instapay: { label: "إنستاباي", color: COLORS.blue },
  wallet: { label: "محفظة إلكترونية", color: COLORS.gold },
};

export const WEEKDAYS: Array<{ day: number; label: string }> = [
  { day: 6, label: "السبت" },
  { day: 0, label: "الأحد" },
  { day: 1, label: "الاثنين" },
  { day: 2, label: "الثلاثاء" },
  { day: 3, label: "الأربعاء" },
  { day: 4, label: "الخميس" },
  { day: 5, label: "الجمعة" },
];

export const shortDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  day: "numeric",
  month: "short",
});
export const fullDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
export const monthYearFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  month: "short",
  year: "numeric",
});

export function orderDate(o: Order): Date | null {
  const d = new Date(o.createdAt);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function compactNumber(value: number) {
  const n = Math.abs(value);
  if (n >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(value / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(value));
}

export function formatPct(value: number, digits = 0) {
  return `${value.toFixed(digits)}%`;
}

export function formatHourRange(hour: number) {
  const to12 = (h: number) => {
    const m = ((h + 11) % 12) + 1;
    return `${m} ${h >= 12 ? "م" : "ص"}`;
  };
  return `${to12(hour)} – ${to12((hour + 1) % 24)}`;
}

export interface Bucket {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  orders: number;
  units: number;
}

export interface DeltaInfo {
  label: string;
  direction: "up" | "down" | "flat";
}

export function getDelta(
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

export function itemsOf(o: Order): OrderItem[] {
  return Array.isArray(o.items) ? o.items : [];
}

export interface TooltipPayloadItem {
  value?: number | string;
  name?: string;
  payload?: Record<string, unknown>;
}

export interface TooltipRowConfig {
  key: string;
  label: string;
  format: (value: number) => string;
}
