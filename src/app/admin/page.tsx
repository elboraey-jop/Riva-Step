"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowUpLeft,
  Footprints,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import {
  AdminSelect,
  type AdminSelectOption,
} from "@/components/admin/AdminSelect";
import type { OrderStatus } from "@/types/store";

const STATUS_DOT_MAP: Record<OrderStatus, string> = {
  new: "bg-amber-500",
  confirmed: "bg-blue-500",
  preparing: "bg-purple-500",
  shipping: "bg-burgundy",
  delivered: "bg-emerald-500",
  cancelled: "bg-stone-500",
};

const ORDER_STATUS_OPTIONS: AdminSelectOption<OrderStatus>[] = (
  Object.entries(ORDER_STATUS_META) as Array<
    [OrderStatus, { labelAr: string; badgeClass: string }]
  >
).map(([key, meta]) => ({
  value: key,
  label: meta.labelAr,
  dotClass: STATUS_DOT_MAP[key],
  badgeClass: meta.badgeClass,
}));

export default function AdminDashboardPage() {
  const { orders, products, updateOrderStatus } = useRivaStore();

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== "cancelled");
    const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
    const newCount = orders.filter((o) => o.status === "new").length;
    const deliveredCount = orders.filter((o) => o.status === "delivered").length;
    const avgOrder = validOrders.length
      ? Math.round(totalRevenue / validOrders.length)
      : 0;

    let bagsRevenue = 0;
    let shoesRevenue = 0;
    let bagsUnits = 0;
    let shoesUnits = 0;

    validOrders.forEach((o) => {
      o.items.forEach((it) => {
        if (it.department === "bags") {
          bagsRevenue += it.price * it.qty;
          bagsUnits += it.qty;
        } else {
          shoesRevenue += it.price * it.qty;
          shoesUnits += it.qty;
        }
      });
    });

    const deptSum = Math.max(1, bagsRevenue + shoesRevenue);
    const bagsPct = Math.round((bagsRevenue / deptSum) * 100);
    const shoesPct = 100 - bagsPct;

    const bagsCount = products.filter((p) => p.department === "bags").length;
    const shoesCount = products.filter((p) => p.department === "shoes").length;
    const lowStock = products.filter((p) => p.stock <= 10);

    const days: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayKey = d.toISOString().slice(0, 10);
      const dayTotal = validOrders
        .filter((o) => o.createdAt.slice(0, 10) === dayKey)
        .reduce((s, o) => s + o.total, 0);
      const label = d.toLocaleDateString("ar-EG", { weekday: "short" });
      days.push({ label, value: dayTotal });
    }
    const maxDay = Math.max(1000, ...days.map((d) => d.value));

    return {
      totalRevenue,
      totalOrders: validOrders.length,
      newCount,
      deliveredCount,
      avgOrder,
      bagsRevenue,
      shoesRevenue,
      bagsUnits,
      shoesUnits,
      bagsPct,
      shoesPct,
      bagsCount,
      shoesCount,
      lowStock,
      days,
      maxDay,
    };
  }, [orders, products]);

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">نظرة عامة</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            لوحة التحكم
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders/new"
            className="h-9 px-4 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>أوردر جديد</span>
          </Link>
          <Link
            href="/admin/products"
            className="h-9 px-4 rounded-full bg-card border border-border text-ink text-xs font-semibold flex items-center gap-1.5 hover:border-burgundy transition"
          >
            <Package className="w-3.5 h-3.5 text-burgundy" />
            <span>المنتجات</span>
          </Link>
        </div>
      </div>

      {/* 4 Hairline KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>إجمالي المبيعات</span>
            <TrendingUp className="w-4 h-4 text-burgundy" />
          </div>
          <p
            dir="ltr"
            className="text-lg sm:text-xl font-num font-bold text-burgundy text-right"
          >
            {formatEGP(stats.totalRevenue)}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>الأوردرات</span>
            <ShoppingBag className="w-4 h-4 text-ink-muted" />
          </div>
          <p
            dir="ltr"
            className="text-lg sm:text-xl font-num font-bold text-ink text-right"
          >
            {stats.totalOrders}
          </p>
          <p className="text-[11px] text-burgundy font-medium mt-1 font-num">
            {stats.deliveredCount} أوردر وصل
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>متوسط الأوردر</span>
            <TrendingUp className="w-4 h-4 text-gold" />
          </div>
          <p
            dir="ltr"
            className="text-lg sm:text-xl font-num font-bold text-ink text-right"
          >
            {formatEGP(stats.avgOrder)}
          </p>
          <p className="text-[11px] text-ink-muted mt-1">متوسط الفاتورة</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>المنتجات</span>
            <Package className="w-4 h-4 text-ink-muted" />
          </div>
          <p className="text-lg sm:text-xl font-num font-bold text-ink">
            {stats.bagsCount + stats.shoesCount}
          </p>
          <p className="text-[11px] text-ink-muted mt-1 font-num">
            {stats.bagsCount} شنطة · {stats.shoesCount} شوز
          </p>
        </div>
      </div>

      {/* Bags vs Shoes Split + 7-Day Sales Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-5 p-5 rounded-2xl bg-card border border-border space-y-4">
          <h2 className="text-sm font-bold text-ink">توزيع المبيعات</h2>

          <div className="h-2.5 rounded-full bg-cream-deep overflow-hidden flex">
            <div
              className="bg-burgundy h-full transition-all"
              style={{ width: `${stats.bagsPct}%` }}
            />
            <div
              className="bg-gold h-full transition-all"
              style={{ width: `${stats.shoesPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-cream/70 border border-border space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-burgundy">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>الشنط</span>
                <span dir="ltr" className="font-num">
                  {stats.bagsPct}%
                </span>
              </div>
              <p dir="ltr" className="font-num font-bold text-ink text-right">
                {formatEGP(stats.bagsRevenue)}
              </p>
              <p className="text-[11px] text-ink-muted font-num">
                {stats.bagsUnits} قطعة
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-cream/70 border border-border space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-ink">
                <Footprints className="w-3.5 h-3.5 text-gold" />
                <span>الشوزات</span>
                <span dir="ltr" className="font-num">
                  {stats.shoesPct}%
                </span>
              </div>
              <p dir="ltr" className="font-num font-bold text-ink text-right">
                {formatEGP(stats.shoesRevenue)}
              </p>
              <p className="text-[11px] text-ink-muted font-num">
                {stats.shoesUnits} قطعة
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 p-5 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">مبيعات آخر 7 أيام</h2>
            <span className="text-[11px] text-ink-muted">بالأسبوع</span>
          </div>

          <div className="h-40 flex items-end justify-between gap-2 pt-3">
            {stats.days.map((d, i) => {
              const heightPct = Math.max(
                8,
                Math.round((d.value / stats.maxDay) * 100)
              );
              return (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 group"
                >
                  <span
                    dir="ltr"
                    className="text-[10px] font-num font-semibold text-burgundy opacity-0 group-hover:opacity-100 transition whitespace-nowrap"
                  >
                    {d.value > 0 ? formatEGP(d.value) : "0"}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        d.value > 0
                          ? "bg-burgundy hover:bg-burgundy-soft"
                          : "bg-cream-deep"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-ink-muted">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-8 p-5 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">أحدث الأوردرات</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-burgundy flex items-center gap-1 hover:underline"
            >
              <span>عرض الكل</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-border/70">
            {orders.slice(0, 5).map((o) => (
              <div
                key={o.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      dir="ltr"
                      className="font-num font-bold text-burgundy text-xs"
                    >
                      {o.id}
                    </span>
                    <span className="text-xs font-semibold text-ink truncate">
                      {o.customerName}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    {o.governorate} · {o.items.length} قطعة ·{" "}
                    <span
                      dir="ltr"
                      className="font-num font-semibold text-ink inline-block"
                    >
                      {formatEGP(o.total)}
                    </span>
                  </p>
                </div>

                <AdminSelect
                  variant="pill"
                  ariaLabel="تغيير حالة الأوردر"
                  value={o.status}
                  onChange={(nextStatus) => updateOrderStatus(o.id, nextStatus)}
                  options={ORDER_STATUS_OPTIONS}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-gold" />
              <span>تنبيهات المخزون</span>
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-burgundy hover:underline"
            >
              تعديل
            </Link>
          </div>

          {stats.lowStock.length === 0 ? (
            <p className="text-xs text-ink-muted">
              كل المنتجات متوفرة بمخزون كافٍ.
            </p>
          ) : (
            <div className="divide-y divide-border/70">
              {stats.lowStock.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Image
                      src={p.images[0]}
                      alt={p.nameAr || p.nameEn}
                      width={36}
                      height={40}
                      unoptimized={
                        !p.images[0].startsWith("/") &&
                        !p.images[0].includes("res.cloudinary.com")
                      }
                      className="w-9 h-10 rounded-lg object-cover bg-studio shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate">
                        {p.nameAr || p.nameEn}
                      </p>
                      <span className="text-[11px] text-ink-muted">
                        {p.department === "bags" ? "شنطة" : "شوز"}
                      </span>
                    </div>
                  </div>
                  <span className="font-num font-bold text-burgundy shrink-0">
                    {p.stock} قطعة
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
