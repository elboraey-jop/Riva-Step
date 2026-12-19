import type { Order, OrderSource, OrderStatus } from "@/types/store";

export const PAGE_SIZE = 8;
export const VIP_THRESHOLD = 8000;

export const SOURCE_LABELS: Record<OrderSource, string> = {
  website: "الموقع",
  whatsapp: "واتساب",
  instagram: "إنستجرام",
  tiktok: "تيك توك",
  phone: "مكالمة",
};

export const shortDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  day: "numeric",
  month: "short",
});

export const mediumDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export type Segment = "vip" | "repeat" | "new" | "none";

export interface SegmentMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
}

export const SEGMENT_META: Record<Segment, SegmentMeta> = {
  vip: {
    label: "عميلة مميزة",
    shortLabel: "مميزة",
    badgeClass: "bg-gold/15 text-ink border-gold/40",
    dotClass: "bg-gold",
  },
  repeat: {
    label: "عميلة متكررة",
    shortLabel: "متكررة",
    badgeClass: "bg-burgundy/10 text-burgundy border-burgundy/20",
    dotClass: "bg-burgundy",
  },
  new: {
    label: "عميلة جديدة",
    shortLabel: "جديدة",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  none: {
    label: "بدون أوردر مكتمل",
    shortLabel: "بدون إتمام",
    badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
    dotClass: "bg-stone-400",
  },
};

export interface CustomerRow {
  key: string;
  name: string;
  phone: string;
  altPhone: string;
  governorate: string;
  city: string;
  address: string;
  ordersCount: number;
  validOrdersCount: number;
  cancelledCount: number;
  totalSpent: number;
  avgOrder: number;
  units: number;
  firstOrderAt: number;
  lastOrderAt: number;
  lastStatus: OrderStatus;
  sources: OrderSource[];
  orders: Order[];
  segment: Segment;
}

export type SortKey = "spent" | "orders" | "last" | "name";
export type SortDir = "asc" | "desc";

export interface SortState {
  key: SortKey;
  dir: SortDir;
}

export function orderTime(o: Order): number {
  const t = new Date(o.createdAt).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export function orderQty(o: Order): number {
  return Array.isArray(o.items)
    ? o.items.reduce((sum, it) => sum + (it.qty || 0), 0)
    : 0;
}

export function orderItemsSummary(o: Order): string {
  const items = Array.isArray(o.items) ? o.items : [];
  if (items.length === 0) return "بدون تفاصيل منتجات";
  const first = items[0];
  const firstName = first.nameEn || first.nameAr || "منتج";
  return items.length > 1
    ? `${firstName} + ${items.length - 1} منتج آخر`
    : firstName;
}

export function phoneDigits(phone: string): string {
  return (phone || "").replace(/\D/g, "");
}

export function customerKey(o: Order): string {
  const digits = phoneDigits(o.customerPhone);
  if (digits) return `phone:${digits}`;
  return `name:${(o.customerName || o.id).trim().toLowerCase()}`;
}

export function whatsappUrl(phone: string): string {
  let digits = phoneDigits(phone);
  if (!digits) return "";
  if (digits.startsWith("0")) {
    digits = `20${digits.slice(1)}`;
  } else if (digits.startsWith("1")) {
    digits = `20${digits}`;
  } else if (!digits.startsWith("20")) {
    digits = `2${digits}`;
  }
  return `https://wa.me/${digits}`;
}

export function segmentOf(c: {
  totalSpent: number;
  validOrdersCount: number;
}): Segment {
  if (c.validOrdersCount === 0) return "none";
  if (c.totalSpent >= VIP_THRESHOLD || c.validOrdersCount >= 5) return "vip";
  if (c.validOrdersCount >= 2) return "repeat";
  return "new";
}

export function initialOf(name: string): string {
  const clean = (name || "").trim();
  return clean ? clean.charAt(0) : "؟";
}

export function avatarTone(segment: Segment): string {
  switch (segment) {
    case "vip":
      return "bg-gold/20 text-ink border border-gold/40";
    case "repeat":
      return "bg-burgundy text-cream";
    case "new":
      return "bg-burgundy/10 text-burgundy";
    default:
      return "bg-stone-100 text-stone-500";
  }
}

export function formatTimestamp(ts: number): string {
  if (!ts) return "—";
  return mediumDateFmt.format(new Date(ts));
}
