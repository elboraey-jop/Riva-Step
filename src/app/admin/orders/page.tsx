"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ExternalLink,
  MessageCircle,
  Plus,
  Printer,
  Search,
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import type { Order, OrderSource, OrderStatus } from "@/types/store";
import { WaybillPrintModal } from "@/components/admin/WaybillPrintModal";
import {
  AdminSelect,
  type AdminSelectOption,
} from "@/components/admin/AdminSelect";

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

const SOURCE_LABELS: Record<OrderSource, string> = {
  website: "الموقع",
  whatsapp: "واتساب",
  instagram: "إنستجرام",
  tiktok: "تيك توك",
  phone: "مكالمة",
};

const PAYMENT_LABELS = {
  cod: "عند الاستلام",
  instapay: "إنستاباي",
  wallet: "محفظة إلكترونية",
};

export default function AdminOrdersPage() {
  const {
    orders,
    ordersLimit,
    loadMoreOrders,
    updateOrderStatus,
  } = useRivaStore();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.governorate.toLowerCase().includes(q)
      );
    });
  }, [orders, query, statusFilter]);

  const statusTabs: { key: string; label: string; count: number }[] = [
    { key: "all", label: "الكل", count: orders.length },
    ...Object.entries(ORDER_STATUS_META).map(([k, v]) => ({
      key: k,
      label: v.labelAr,
      count: orders.filter((o) => o.status === k).length,
    })),
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">إدارة الطلبات</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            الأوردرات
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/orders/new"
            className="h-9 px-4 rounded-full bg-burgundy text-cream text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy-deep transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>أوردر جديد</span>
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs + Search */}
      <div className="space-y-3">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-border pb-2.5 text-xs">
          {statusTabs.map((t) => {
            const active = statusFilter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                className={`shrink-0 flex items-center gap-1.5 pb-1 transition ${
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

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث برقم الأوردر، اسم العميلة، الموبايل أو المحافظة..."
            className="w-full h-10 pr-10 pl-3 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-burgundy"
          />
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-2xl bg-card border border-border overflow-hidden">
        <table className="w-full text-xs text-right">
          <thead className="bg-cream/80 text-ink-muted border-b border-border">
            <tr>
              <th className="py-3 px-4 font-semibold">رقم الأوردر</th>
              <th className="py-3 px-4 font-semibold">العميلة</th>
              <th className="py-3 px-4 font-semibold">المحافظة</th>
              <th className="py-3 px-4 font-semibold">الدفع والمصدر</th>
              <th className="py-3 px-4 font-semibold">الإجمالي</th>
              <th className="py-3 px-4 font-semibold">الحالة</th>
              <th className="py-3 px-4 font-semibold">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {filtered.map((o) => (
              <tr
                key={o.id}
                onClick={() => setSelectedOrder(o)}
                className="hover:bg-cream/40 transition cursor-pointer group"
              >
                <td className="py-3 px-4 font-num font-bold text-burgundy">
                  <span
                    dir="ltr"
                    className="group-hover:underline group-hover:text-burgundy-deep transition"
                  >
                    {o.id}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-ink">{o.customerName}</p>
                  <p
                    dir="ltr"
                    className="font-num text-[11px] text-ink-muted text-right"
                  >
                    {o.customerPhone}
                  </p>
                </td>
                <td className="py-3 px-4 text-ink">
                  {o.governorate} — {o.city}
                </td>
                <td className="py-3 px-4 text-ink-muted">
                  <span>{PAYMENT_LABELS[o.paymentMethod]}</span>
                  <span className="mx-1.5">·</span>
                  <span>{SOURCE_LABELS[o.source]}</span>
                </td>
                <td className="py-3 px-4 font-num font-bold text-burgundy">
                  <span dir="ltr" className="inline-block">
                    {formatEGP(o.total)}
                  </span>
                </td>
                <td
                  className="py-3 px-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <AdminSelect
                    variant="pill"
                    ariaLabel="تغيير حالة الأوردر"
                    value={o.status}
                    onChange={(nextStatus) => updateOrderStatus(o.id, nextStatus)}
                    options={ORDER_STATUS_OPTIONS}
                  />
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPrintOrder(o);
                      }}
                      title="فاتورة العميل"
                      aria-label="فاتورة العميل"
                      className="w-8 h-8 rounded-full border border-border bg-cream/60 flex items-center justify-center text-burgundy hover:bg-burgundy hover:text-cream transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Order Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((o) => (
          <div
            key={o.id}
            role="button"
            tabIndex={0}
            onClick={() => setSelectedOrder(o)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedOrder(o);
              }
            }}
            className="p-4 rounded-2xl bg-card border border-border space-y-3 cursor-pointer hover:border-burgundy/40 transition"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span
                  dir="ltr"
                  className="font-num font-bold text-burgundy text-xs"
                >
                  {o.id}
                </span>
                <span className="mr-2 text-xs font-semibold text-ink">
                  {o.customerName}
                </span>
              </div>
              <span
                dir="ltr"
                className="font-num font-bold text-burgundy text-xs shrink-0"
              >
                {formatEGP(o.total)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
              <span>
                {o.governorate} ({o.city}) ·{" "}
                <span dir="ltr" className="font-num inline-block">
                  {o.customerPhone}
                </span>
              </span>
              <span>{SOURCE_LABELS[o.source]}</span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-border/70">
              <div onClick={(e) => e.stopPropagation()}>
                <AdminSelect
                  variant="pill"
                  ariaLabel="تغيير حالة الأوردر"
                  value={o.status}
                  onChange={(nextStatus) => updateOrderStatus(o.id, nextStatus)}
                  options={ORDER_STATUS_OPTIONS}
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPrintOrder(o);
                  }}
                  className="px-3 py-1.5 rounded-full bg-burgundy text-cream text-[11px] font-semibold flex items-center gap-1"
                >
                  <Printer className="w-3 h-3" />
                  <span>الفاتورة</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {orders.length >= ordersLimit && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={loadMoreOrders}
            className="h-10 px-6 rounded-full border border-burgundy text-burgundy text-xs font-semibold hover:bg-burgundy hover:text-cream transition"
          >
            تحميل المزيد
          </button>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-ink/45 backdrop-blur-xs">
          <div className="bg-cream rounded-2xl border border-border max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <span
                  dir="ltr"
                  className="font-num font-bold text-burgundy text-base"
                >
                  {selectedOrder.id}
                </span>
                <p className="text-xs text-ink-muted mt-0.5">
                  {selectedOrder.customerName} —{" "}
                  <span dir="ltr" className="font-num inline-block">
                    {selectedOrder.customerPhone}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-border text-xs space-y-1.5">
              <p>
                <strong>العنوان:</strong> {selectedOrder.governorate} —{" "}
                {selectedOrder.city}، {selectedOrder.address}
              </p>
              <p>
                <strong>الدفع:</strong>{" "}
                {PAYMENT_LABELS[selectedOrder.paymentMethod]}
                {selectedOrder.depositPaid > 0 && (
                  <>
                    {" "}
                    (عربون مدفوع:{" "}
                    <span dir="ltr" className="font-num inline-block">
                      {formatEGP(selectedOrder.depositPaid)}
                    </span>
                    )
                  </>
                )}
              </p>
              {selectedOrder.paymentReference && (
                <p>
                  <strong>مرجع التحويل:</strong>{" "}
                  <span dir="ltr" className="font-num font-semibold text-burgundy">
                    {selectedOrder.paymentReference}
                  </span>
                </p>
              )}
              {selectedOrder.paymentProofUrl && (
                <div className="pt-2 space-y-1.5">
                  <strong className="block">إيصال التحويل:</strong>
                  <a
                    href={selectedOrder.paymentProofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 p-1.5 rounded-xl bg-cream border border-border hover:border-burgundy transition"
                  >
                    <Image
                      src={selectedOrder.paymentProofUrl}
                      alt="إيصال التحويل"
                      width={64}
                      height={64}
                      unoptimized={
                        !selectedOrder.paymentProofUrl.startsWith("/") &&
                        !selectedOrder.paymentProofUrl.includes("res.cloudinary.com")
                      }
                      className="w-16 h-16 rounded-lg object-cover bg-studio"
                    />
                    <span className="inline-flex items-center gap-1 text-burgundy font-semibold pl-2">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح الصورة</span>
                    </span>
                  </a>
                </div>
              )}
              {selectedOrder.notes && (
                <p>
                  <strong>ملاحظات:</strong> {selectedOrder.notes}
                </p>
              )}
            </div>

            <div className="space-y-2">
              {selectedOrder.items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-card border border-border/80 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Image
                      src={it.image}
                      alt={it.nameAr || it.nameEn}
                      width={44}
                      height={48}
                      unoptimized={
                        !it.image.startsWith("/") &&
                        !it.image.includes("res.cloudinary.com")
                      }
                      className="w-11 h-12 rounded-lg object-cover bg-studio shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate">
                        {it.nameAr || it.nameEn}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {it.variantLabel ? `${it.variantLabel} · ` : ""}
                        الكمية:{" "}
                        <span className="font-num">{it.qty}</span>
                      </p>
                    </div>
                  </div>
                  <span
                    dir="ltr"
                    className="font-num font-bold text-burgundy shrink-0"
                  >
                    {formatEGP(it.price * it.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-border text-xs space-y-1.5">
              <div className="flex justify-between">
                <span>المجموع الفرعي</span>
                <span dir="ltr" className="font-num font-semibold">
                  {formatEGP(selectedOrder.subtotal)}
                </span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    الخصم
                    {selectedOrder.promoCode ? (
                      <>
                        {" "}
                        (<span dir="ltr" className="font-num">{selectedOrder.promoCode}</span>)
                      </>
                    ) : null}
                  </span>
                  <span dir="ltr" className="font-num font-semibold">
                    -{formatEGP(selectedOrder.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>الشحن</span>
                <span dir="ltr" className="font-num font-semibold">
                  {formatEGP(selectedOrder.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-burgundy pt-2 border-t border-border">
                <span>الإجمالي</span>
                <span dir="ltr" className="font-num">
                  {formatEGP(selectedOrder.total)}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <a
                href={`https://wa.me/2${selectedOrder.customerPhone.replace(/^0/, "")}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 h-10 rounded-full border border-emerald-600/30 bg-emerald-600/10 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-600 hover:text-white transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setPrintOrder(selectedOrder);
                  setSelectedOrder(null);
                }}
                className="flex-1 h-10 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-burgundy-deep transition"
              >
                <Printer className="w-4 h-4" />
                <span>فاتورة العميل</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <WaybillPrintModal
        order={printOrder}
        onClose={() => setPrintOrder(null)}
      />
    </div>
  );
}
