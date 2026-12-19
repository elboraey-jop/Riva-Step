"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  MapPin,
  MessageCircle,
  Phone,
  Repeat,
  Search,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import type { Order, OrderSource, OrderStatus } from "@/types/store";
import {
  AdminSelect,
  type AdminSelectOption,
} from "@/components/admin/AdminSelect";

const PAGE_SIZE = 8;
const VIP_THRESHOLD = 8000;

const SOURCE_LABELS: Record<OrderSource, string> = {
  website: "الموقع",
  whatsapp: "واتساب",
  instagram: "إنستجرام",
  tiktok: "تيك توك",
  phone: "مكالمة",
};

const shortDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  day: "numeric",
  month: "short",
});

const mediumDateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type Segment = "vip" | "repeat" | "new" | "none";

interface SegmentMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
}

const SEGMENT_META: Record<Segment, SegmentMeta> = {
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

interface CustomerRow {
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

type SortKey = "spent" | "orders" | "last" | "name";
type SortDir = "asc" | "desc";

interface SortState {
  key: SortKey;
  dir: SortDir;
}

function orderTime(o: Order): number {
  const t = new Date(o.createdAt).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function orderQty(o: Order): number {
  return Array.isArray(o.items)
    ? o.items.reduce((sum, it) => sum + (it.qty || 0), 0)
    : 0;
}

function orderItemsSummary(o: Order): string {
  const items = Array.isArray(o.items) ? o.items : [];
  if (items.length === 0) return "بدون تفاصيل منتجات";
  const first = items[0];
  const firstName = first.nameEn || first.nameAr || "منتج";
  return items.length > 1
    ? `${firstName} + ${items.length - 1} منتج آخر`
    : firstName;
}

function phoneDigits(phone: string): string {
  return (phone || "").replace(/\D/g, "");
}

function customerKey(o: Order): string {
  const digits = phoneDigits(o.customerPhone);
  if (digits) return `phone:${digits}`;
  return `name:${(o.customerName || o.id).trim().toLowerCase()}`;
}

function whatsappUrl(phone: string): string {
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

function segmentOf(c: {
  totalSpent: number;
  validOrdersCount: number;
}): Segment {
  if (c.validOrdersCount === 0) return "none";
  if (c.totalSpent >= VIP_THRESHOLD || c.validOrdersCount >= 5) return "vip";
  if (c.validOrdersCount >= 2) return "repeat";
  return "new";
}

function initialOf(name: string): string {
  const clean = (name || "").trim();
  return clean ? clean.charAt(0) : "؟";
}

function avatarTone(segment: Segment): string {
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

function formatTimestamp(ts: number): string {
  if (!ts) return "—";
  return mediumDateFmt.format(new Date(ts));
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.labelAr}
    </span>
  );
}

function SegmentBadge({ segment }: { segment: Segment }) {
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

function KpiCard({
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

export default function AdminCustomersPage() {
  const { orders } = useRivaStore();

  const [query, setQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<"all" | Segment>("all");
  const [govFilter, setGovFilter] = useState<string>("all");
  const [sort, setSort] = useState<SortState>({ key: "spent", dir: "desc" });
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const customerRows = useMemo<CustomerRow[]>(() => {
    const map = new Map<
      string,
      Omit<CustomerRow, "avgOrder" | "segment">
    >();
    const sorted = [...orders].sort((a, b) => orderTime(b) - orderTime(a));

    for (const o of sorted) {
      const key = customerKey(o);
      const t = orderTime(o);
      const qty = orderQty(o);
      let c = map.get(key);
      if (!c) {
        c = {
          key,
          name: o.customerName || "عميلة",
          phone: o.customerPhone || "",
          altPhone: o.altPhone || "",
          governorate: o.governorate || "",
          city: o.city || "",
          address: o.address || "",
          ordersCount: 0,
          validOrdersCount: 0,
          cancelledCount: 0,
          totalSpent: 0,
          units: 0,
          firstOrderAt: t,
          lastOrderAt: t,
          lastStatus: o.status,
          sources: [],
          orders: [],
        };
        map.set(key, c);
      }

      // Iterating newest first: fill missing profile fields from latest orders
      if ((!c.name || c.name === "عميلة") && o.customerName) {
        c.name = o.customerName;
      }
      if (!c.phone && o.customerPhone) c.phone = o.customerPhone;
      if (!c.altPhone && o.altPhone) c.altPhone = o.altPhone;
      if (!c.governorate && o.governorate) c.governorate = o.governorate;
      if (!c.city && o.city) c.city = o.city;
      if (!c.address && o.address) c.address = o.address;

      c.ordersCount += 1;
      c.orders.push(o);
      if (t > 0) {
        c.firstOrderAt = c.firstOrderAt > 0 ? Math.min(c.firstOrderAt, t) : t;
        c.lastOrderAt = Math.max(c.lastOrderAt, t);
      }
      if (o.source && !c.sources.includes(o.source)) c.sources.push(o.source);

      if (o.status !== "cancelled") {
        c.validOrdersCount += 1;
        c.totalSpent += o.total || 0;
        c.units += qty;
      } else {
        c.cancelledCount += 1;
      }
    }

    return Array.from(map.values()).map((c) => ({
      ...c,
      avgOrder: c.validOrdersCount > 0 ? c.totalSpent / c.validOrdersCount : 0,
      segment: segmentOf(c),
    }));
  }, [orders]);

  const summary = useMemo(() => {
    const totalCustomers = customerRows.length;
    const activeCustomers = customerRows.filter((c) => c.validOrdersCount > 0);
    const repeaters = customerRows.filter((c) => c.validOrdersCount >= 2).length;
    const vips = customerRows.filter((c) => c.segment === "vip").length;
    const totalSpentAll = customerRows.reduce((s, c) => s + c.totalSpent, 0);
    const avgSpend =
      activeCustomers.length > 0 ? totalSpentAll / activeCustomers.length : 0;
    const repeatRate =
      activeCustomers.length > 0
        ? (repeaters / activeCustomers.length) * 100
        : 0;
    const validOrdersTotal = customerRows.reduce(
      (s, c) => s + c.validOrdersCount,
      0
    );
    const now = new Date();
    const newThisMonth = customerRows.filter((c) => {
      if (!c.firstOrderAt) return false;
      const d = new Date(c.firstOrderAt);
      return (
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
      );
    }).length;

    return {
      totalCustomers,
      activeCount: activeCustomers.length,
      repeaters,
      vips,
      totalSpentAll,
      avgSpend,
      repeatRate,
      validOrdersTotal,
      newThisMonth,
    };
  }, [customerRows]);

  const segmentTabs: Array<{
    key: "all" | Segment;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "الكل", count: customerRows.length },
    {
      key: "vip",
      label: "مميزة",
      count: customerRows.filter((c) => c.segment === "vip").length,
    },
    {
      key: "repeat",
      label: "متكررة",
      count: customerRows.filter((c) => c.segment === "repeat").length,
    },
    {
      key: "new",
      label: "جديدة",
      count: customerRows.filter((c) => c.segment === "new").length,
    },
    {
      key: "none",
      label: "بدون إتمام",
      count: customerRows.filter((c) => c.segment === "none").length,
    },
  ];

  const govOptions: AdminSelectOption[] = useMemo(() => {
    const map = new Map<string, number>();
    customerRows.forEach((c) => {
      const gov = c.governorate || "غير محدد";
      map.set(gov, (map.get(gov) ?? 0) + 1);
    });
    const list = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    return [
      { value: "all", label: `كل المحافظات (${customerRows.length})` },
      ...list.map(([gov, count]) => ({
        value: gov,
        label: `${gov} (${count})`,
      })),
    ];
  }, [customerRows]);

  const sortOptions: AdminSelectOption<SortKey>[] = [
    {
      value: "spent",
      label: sort.dir === "asc" ? "الأقل إنفاقًا" : "الأعلى إنفاقًا",
    },
    {
      value: "orders",
      label: sort.dir === "asc" ? "الأقل أوردرات" : "الأكثر أوردرات",
    },
    {
      value: "last",
      label: sort.dir === "asc" ? "الأقدم طلبًا" : "الأحدث طلبًا",
    },
    {
      value: "name",
      label: sort.dir === "asc" ? "الاسم (أ – ي)" : "الاسم (ي – أ)",
    },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = phoneDigits(q);
    const list = customerRows.filter((c) => {
      if (segmentFilter !== "all" && c.segment !== segmentFilter) return false;
      if (govFilter !== "all" && (c.governorate || "غير محدد") !== govFilter) {
        return false;
      }
      if (!q) return true;
      const hay = `${c.name} ${c.phone} ${c.altPhone} ${c.governorate} ${c.city}`.toLowerCase();
      if (hay.includes(q)) return true;
      if (qDigits.length >= 2 && phoneDigits(c.phone).includes(qDigits)) {
        return true;
      }
      return false;
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sort.key) {
        case "spent":
          return (
            (a.totalSpent - b.totalSpent) * dir ||
            a.name.localeCompare(b.name, "ar")
          );
        case "orders":
          return (
            (a.validOrdersCount - b.validOrdersCount) * dir ||
            (a.totalSpent - b.totalSpent) * dir
          );
        case "last":
          return (a.lastOrderAt - b.lastOrderAt) * dir;
        case "name":
          return a.name.localeCompare(b.name, "ar") * dir;
      }
    });
  }, [customerRows, query, segmentFilter, govFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(pageIndex, totalPages - 1);
  const pageRows = filtered.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE
  );
  const from = filtered.length === 0 ? 0 : currentPage * PAGE_SIZE + 1;
  const to = Math.min(filtered.length, (currentPage + 1) * PAGE_SIZE);

  const selectedCustomer = useMemo(
    () => customerRows.find((c) => c.key === selectedKey) ?? null,
    [customerRows, selectedKey]
  );

  const hasActiveFilters =
    query.trim() !== "" || segmentFilter !== "all" || govFilter !== "all";

  const resetFilters = () => {
    setQuery("");
    setSegmentFilter("all");
    setGovFilter("all");
    setPageIndex(0);
  };

  const toggleSort = (key: SortKey) => {
    setPageIndex(0);
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "name" ? "asc" : "desc" }
    );
  };

  const renderSortHeader = (label: string, key: SortKey) => {
    const active = sort.key === key;
    return (
      <button
        type="button"
        onClick={() => toggleSort(key)}
        title="ترتيب"
        className={`inline-flex items-center gap-1 font-semibold transition cursor-pointer hover:text-burgundy ${
          active ? "text-burgundy" : "text-ink-muted"
        }`}
      >
        <span>{label}</span>
        {active ? (
          sort.dir === "asc" ? (
            <ArrowUp className="w-3 h-3" />
          ) : (
            <ArrowDown className="w-3 h-3" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 opacity-50" />
        )}
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">قاعدة العملاء</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            العملاء
          </h1>
          <p className="text-[11px] text-ink-muted mt-1">
            كل عملاء المتجر تلقائيًا من الأوردرات — بيانات التواصل، تاريخ
            الشراء، والإنفاق
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-card border border-border text-[11px] text-ink-muted">
          <Users className="w-3.5 h-3.5 text-burgundy" />
          <span className="font-num font-bold text-ink">
            {summary.totalCustomers}
          </span>
          <span>عميلة</span>
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          label="إجمالي العملاء"
          value={String(summary.totalCustomers)}
          hint={`${summary.newThisMonth} عميلة جديدة هذا الشهر`}
          icon={Users}
          iconColor="text-burgundy"
        />
        <KpiCard
          label="عملاء متكررون"
          value={String(summary.repeaters)}
          hint={`${summary.repeatRate.toFixed(0)}% من العملاء النشطين · ${summary.vips} مميزة`}
          icon={Repeat}
          iconColor="text-burgundy"
          valueColor="text-burgundy"
        />
        <KpiCard
          label="متوسط الإنفاق للعميل"
          value={formatEGP(summary.avgSpend)}
          hint={`إجمالي ${summary.validOrdersTotal} أوردر صافي`}
          icon={Wallet}
          iconColor="text-gold"
          valueColor="text-burgundy"
        />
        <KpiCard
          label="إجمالي مبيعات العملاء"
          value={formatEGP(summary.totalSpentAll)}
          hint={`أعلى فئة: مميزة (${formatEGP(VIP_THRESHOLD)}+)`}
          icon={TrendingUp}
          iconColor="text-burgundy"
        />
      </div>

      {customerRows.length === 0 ? (
        /* Empty State: no orders/customers yet */
        <div className="p-8 sm:p-12 rounded-2xl bg-card border border-border flex flex-col items-center text-center gap-3">
          <span className="w-14 h-14 rounded-full bg-burgundy/10 text-burgundy flex items-center justify-center">
            <Users className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-ink">لا يوجد عملاء بعد</h2>
            <p className="text-[11px] text-ink-muted max-w-sm">
              أول ما يتم تسجيل أوردر جديد هيظهر العميل هنا تلقائيًا مع بيانات
              التواصل وتاريخ الشراء وإجمالي الإنفاق.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href="/admin/orders/new"
              className="h-9 px-4 rounded-full bg-burgundy text-cream text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy-deep transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>تسجيل أوردر جديد</span>
            </Link>
            <Link
              href="/admin/orders"
              className="h-9 px-4 rounded-full bg-card border border-border text-ink text-xs font-semibold inline-flex items-center gap-1.5 hover:border-burgundy transition"
            >
              <span>عرض الأوردرات</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Segment Tabs + Search & Filters */}
          <div className="space-y-3">
            <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-border pb-2.5 text-xs">
              {segmentTabs.map((t) => {
                const active = segmentFilter === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setSegmentFilter(t.key);
                      setPageIndex(0);
                    }}
                    className={`shrink-0 flex items-center gap-1.5 pb-1 transition cursor-pointer ${
                      active
                        ? "text-burgundy font-bold border-b-2 border-burgundy"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="font-num text-[11px] opacity-75">
                      ({t.count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[210px] max-w-md">
                <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPageIndex(0);
                  }}
                  placeholder="ابحث بالاسم، الموبايل، المحافظة..."
                  className="w-full h-10 pr-10 pl-3 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-burgundy"
                />
              </div>

              <div className="w-[190px] max-w-full">
                <AdminSelect
                  value={govFilter}
                  onChange={(val) => {
                    setGovFilter(val);
                    setPageIndex(0);
                  }}
                  options={govOptions}
                  ariaLabel="فلترة بالمحافظة"
                />
              </div>

              <div className="w-[170px] max-w-full">
                <AdminSelect
                  value={sort.key}
                  onChange={(key) => {
                    setSort({
                      key,
                      dir: key === "name" ? "asc" : "desc",
                    });
                    setPageIndex(0);
                  }}
                  options={sortOptions}
                  ariaLabel="ترتيب العملاء"
                />
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-9 px-3.5 rounded-full border border-border bg-card text-[11px] font-semibold text-ink-muted hover:text-burgundy hover:border-burgundy inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>مسح الفلاتر</span>
                </button>
              )}

              <span className="text-[11px] text-ink-muted mr-auto font-num">
                {filtered.length} عميلة
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            /* Empty State: filters matched nothing */
            <div className="p-8 rounded-2xl bg-card border border-border flex flex-col items-center text-center gap-3">
              <span className="w-12 h-12 rounded-full bg-cream text-ink-muted flex items-center justify-center">
                <Search className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-ink">
                  لا يوجد عملاء مطابقين
                </h2>
                <p className="text-[11px] text-ink-muted">
                  جرّب تعديل كلمة البحث أو الفلاتر المختارة.
                </p>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-4 rounded-full bg-burgundy text-cream text-xs font-semibold hover:bg-burgundy-deep transition cursor-pointer"
              >
                مسح الفلاتر
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block rounded-2xl bg-card border border-border overflow-hidden">
                <table className="w-full text-xs text-right">
                  <thead className="bg-cream/80 text-ink-muted border-b border-border">
                    <tr>
                      <th className="py-3 px-4 font-semibold">
                        {renderSortHeader("العميلة", "name")}
                      </th>
                      <th className="py-3 px-4 font-semibold">المحافظة</th>
                      <th className="py-3 px-4 font-semibold">
                        {renderSortHeader("الأوردرات", "orders")}
                      </th>
                      <th className="py-3 px-4 font-semibold">
                        {renderSortHeader("إجمالي الإنفاق", "spent")}
                      </th>
                      <th className="py-3 px-4 font-semibold">
                        {renderSortHeader("آخر أوردر", "last")}
                      </th>
                      <th className="py-3 px-4 font-semibold">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {pageRows.map((c) => (
                      <tr
                        key={c.key}
                        onClick={() => setSelectedKey(c.key)}
                        className="hover:bg-cream/40 transition cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarTone(
                                c.segment
                              )}`}
                              aria-hidden="true"
                            >
                              {initialOf(c.name)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-ink truncate max-w-[170px]">
                                  {c.name}
                                </p>
                                {c.segment === "vip" && (
                                  <Crown className="w-3 h-3 text-gold shrink-0" />
                                )}
                              </div>
                              <p
                                dir="ltr"
                                className="font-num text-[11px] text-ink-muted text-right"
                              >
                                {c.phone || "بدون رقم"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-ink inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-burgundy shrink-0" />
                            <span>{c.governorate || "غير محدد"}</span>
                          </p>
                          {c.city && (
                            <p className="text-[11px] text-ink-muted mt-0.5">
                              {c.city}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-num font-bold text-ink">
                            {c.validOrdersCount}
                          </p>
                          {c.cancelledCount > 0 && (
                            <p className="text-[10px] text-ink-muted mt-0.5">
                              ملغي:{" "}
                              <span className="font-num">
                                {c.cancelledCount}
                              </span>
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <p
                            dir="ltr"
                            className="font-num font-bold text-burgundy text-right whitespace-nowrap"
                          >
                            {formatEGP(c.totalSpent)}
                          </p>
                          <p
                            dir="ltr"
                            className="font-num text-[10px] text-ink-muted text-right mt-0.5 whitespace-nowrap"
                          >
                            المتوسط {formatEGP(c.avgOrder)}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-[11px] text-ink whitespace-nowrap">
                            {c.lastOrderAt
                              ? shortDateFmt.format(new Date(c.lastOrderAt))
                              : "—"}
                          </p>
                          <div className="mt-1">
                            <StatusBadge status={c.lastStatus} />
                          </div>
                        </td>
                        <td
                          className="py-3 px-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1.5">
                            {c.phone ? (
                              <a
                                href={whatsappUrl(c.phone)}
                                target="_blank"
                                rel="noreferrer"
                                title="مراسلة واتساب"
                                aria-label={`مراسلة ${c.name} على واتساب`}
                                className="w-8 h-8 rounded-full border border-border bg-cream/60 flex items-center justify-center text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span
                                title="لا يوجد رقم هاتف"
                                className="w-8 h-8 rounded-full border border-border bg-cream/40 flex items-center justify-center text-ink-muted/40"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedKey(c.key)}
                              title="عرض التفاصيل"
                              aria-label={`عرض تفاصيل ${c.name}`}
                              className="w-8 h-8 rounded-full border border-border bg-cream/60 flex items-center justify-center text-burgundy hover:bg-burgundy hover:text-cream hover:border-burgundy transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {pageRows.map((c) => (
                  <div
                    key={c.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedKey(c.key)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedKey(c.key);
                      }
                    }}
                    className="p-4 rounded-2xl bg-card border border-border space-y-3 cursor-pointer hover:border-burgundy/40 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarTone(
                            c.segment
                          )}`}
                          aria-hidden="true"
                        >
                          {initialOf(c.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">
                            {c.name}
                          </p>
                          <p
                            dir="ltr"
                            className="font-num text-[11px] text-ink-muted text-right"
                          >
                            {c.phone || "بدون رقم"}
                          </p>
                        </div>
                      </div>
                      <SegmentBadge segment={c.segment} />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-xl bg-cream/60 border border-border">
                        <p className="text-[10px] text-ink-muted">
                          إجمالي الإنفاق
                        </p>
                        <p
                          dir="ltr"
                          className="font-num font-bold text-burgundy mt-0.5 text-right"
                        >
                          {formatEGP(c.totalSpent)}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-cream/60 border border-border">
                        <p className="text-[10px] text-ink-muted">
                          الأوردرات الصافية
                        </p>
                        <p className="font-num font-bold text-ink mt-0.5">
                          {c.validOrdersCount}
                          {c.cancelledCount > 0 && (
                            <span className="text-[10px] font-normal text-ink-muted mr-1.5">
                              (ملغي {c.cancelledCount})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        <MapPin className="w-3 h-3 shrink-0 text-burgundy" />
                        <span className="truncate">
                          {c.governorate || "غير محدد"}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <CalendarDays className="w-3 h-3" />
                        <span>
                          {c.lastOrderAt
                            ? shortDateFmt.format(new Date(c.lastOrderAt))
                            : "—"}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-border/70">
                      <StatusBadge status={c.lastStatus} />
                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {c.phone ? (
                          <a
                            href={whatsappUrl(c.phone)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`مراسلة ${c.name} على واتساب`}
                            className="h-8 px-3 rounded-full border border-emerald-600/30 bg-emerald-600/10 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-emerald-600 hover:text-white transition"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>واتساب</span>
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setSelectedKey(c.key)}
                          className="h-8 px-3 rounded-full bg-burgundy text-cream text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>التفاصيل</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-ink-muted">
                <p className="font-num">
                  عرض {from}–{to} من {filtered.length} عميلة
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPageIndex(Math.max(0, currentPage - 1))}
                    disabled={currentPage <= 0}
                    aria-label="الصفحة السابقة"
                    className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted flex items-center justify-center hover:border-burgundy hover:text-burgundy disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 font-num font-semibold text-ink">
                    {currentPage + 1} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPageIndex(Math.min(totalPages - 1, currentPage + 1))
                    }
                    disabled={currentPage >= totalPages - 1}
                    aria-label="الصفحة التالية"
                    className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted flex items-center justify-center hover:border-burgundy hover:text-burgundy disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-ink/45 backdrop-blur-xs"
          onClick={() => setSelectedKey(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`بيانات ${selectedCustomer.name}`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-cream rounded-2xl border border-border max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-base font-bold shrink-0 ${avatarTone(
                    selectedCustomer.segment
                  )}`}
                  aria-hidden="true"
                >
                  {initialOf(selectedCustomer.name)}
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-ink truncate">
                    {selectedCustomer.name}
                  </h2>
                  <p
                    dir="ltr"
                    className="font-num text-xs text-ink-muted text-right"
                  >
                    {selectedCustomer.phone || "بدون رقم هاتف"}
                  </p>
                  <div className="mt-1.5">
                    <SegmentBadge segment={selectedCustomer.segment} />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKey(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contact Actions */}
            {selectedCustomer.phone && (
              <div className="flex gap-2">
                <a
                  href={whatsappUrl(selectedCustomer.phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 h-10 rounded-full border border-emerald-600/30 bg-emerald-600/10 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-600 hover:text-white transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>واتساب</span>
                </a>
                <a
                  href={`tel:${selectedCustomer.phone}`}
                  className="flex-1 h-10 rounded-full border border-border bg-card text-ink text-xs font-semibold flex items-center justify-center gap-1.5 hover:border-burgundy hover:text-burgundy transition"
                >
                  <Phone className="w-4 h-4" />
                  <span>اتصال</span>
                </a>
              </div>
            )}

            {/* Key Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-3 rounded-xl bg-card border border-border text-center">
                <p className="text-[10px] text-ink-muted">الأوردرات</p>
                <p className="font-num text-base font-bold text-ink mt-0.5">
                  {selectedCustomer.validOrdersCount}
                </p>
                {selectedCustomer.cancelledCount > 0 && (
                  <p className="text-[10px] text-ink-muted font-num">
                    +{selectedCustomer.cancelledCount} ملغي
                  </p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-card border border-border text-center">
                <p className="text-[10px] text-ink-muted">إجمالي الإنفاق</p>
                <p
                  dir="ltr"
                  className="font-num text-xs font-bold text-burgundy mt-1 text-center"
                >
                  {formatEGP(selectedCustomer.totalSpent)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border text-center">
                <p className="text-[10px] text-ink-muted">متوسط الأوردر</p>
                <p
                  dir="ltr"
                  className="font-num text-xs font-bold text-ink mt-1 text-center"
                >
                  {formatEGP(selectedCustomer.avgOrder)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border text-center">
                <p className="text-[10px] text-ink-muted">القطع المشتراة</p>
                <p className="font-num text-base font-bold text-ink mt-0.5">
                  {selectedCustomer.units}
                </p>
              </div>
            </div>

            {/* Address & Profile Info */}
            <div className="p-3.5 rounded-xl bg-card border border-border text-xs space-y-2">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-burgundy mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {selectedCustomer.governorate || "غير محدد"}
                    {selectedCustomer.city
                      ? ` — ${selectedCustomer.city}`
                      : ""}
                  </p>
                  {selectedCustomer.address && (
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {selectedCustomer.address}
                    </p>
                  )}
                </div>
              </div>

              {selectedCustomer.altPhone && (
                <p className="text-[11px] text-ink-muted">
                  رقم بديل:{" "}
                  <span
                    dir="ltr"
                    className="font-num font-semibold text-ink inline-block"
                  >
                    {selectedCustomer.altPhone}
                  </span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-border/70 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3 h-3" />
                  أول طلب:{" "}
                  <span className="font-num text-ink">
                    {formatTimestamp(selectedCustomer.firstOrderAt)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3 h-3" />
                  آخر طلب:{" "}
                  <span className="font-num text-ink">
                    {formatTimestamp(selectedCustomer.lastOrderAt)}
                  </span>
                </span>
              </div>

              {selectedCustomer.sources.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-ink-muted">
                    مصادر الطلبات:
                  </span>
                  {selectedCustomer.sources.map((s) => (
                    <span
                      key={s}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cream border border-border text-ink"
                    >
                      {SOURCE_LABELS[s]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Orders History */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-ink flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-burgundy" />
                <span>سجل الأوردرات</span>
                <span className="font-num text-[10px] text-ink-muted font-normal">
                  ({selectedCustomer.ordersCount})
                </span>
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar pl-0.5">
                {selectedCustomer.orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-xl bg-card border border-border space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-num font-bold text-burgundy text-xs"
                      >
                        {o.id}
                      </span>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        <span className="font-num">
                          {formatTimestamp(orderTime(o))}
                        </span>
                      </span>
                      <span className="font-num">{orderQty(o)} قطعة</span>
                      <span
                        dir="ltr"
                        className="font-num font-bold text-ink"
                      >
                        {formatEGP(o.total)}
                      </span>
                    </div>
                    <p className="text-[10px] text-ink-muted truncate">
                      {orderItemsSummary(o)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              className="w-full h-10 rounded-full bg-card border border-border text-xs font-semibold text-ink hover:border-burgundy hover:text-burgundy transition cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
