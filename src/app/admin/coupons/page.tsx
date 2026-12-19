"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Megaphone,
  Pencil,
  Plus,
  Tag,
  Trash2,
  Undo2,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { AdminSelect } from "@/components/admin/AdminSelect";
import type { Coupon } from "@/types/store";

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-burgundy/25 ${
        checked ? "bg-burgundy" : "bg-stone-300"
      }`}
    >
      <span
        className={`block w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "-translate-x-5.5" : "-translate-x-1"
        }`}
      />
    </button>
  );
}

export default function AdminCouponsPage() {
  const {
    settings,
    updateSiteSettings,
    coupons,
    saveCoupon,
    deleteCoupon,
    showToast,
  } = useRivaStore();

  const [nowMs] = useState(() => Date.now());
  const [announcementText, setAnnouncementText] = useState(
    settings.announcementText
  );
  const [prevAnnouncement, setPrevAnnouncement] = useState(
    settings.announcementText
  );

  if (settings.announcementText !== prevAnnouncement) {
    setPrevAnnouncement(settings.announcementText);
    setAnnouncementText(settings.announcementText);
  }

  const announcementDirty = announcementText !== settings.announcementText;

  const handleSaveAnnouncement = () => {
    updateSiteSettings({ ...settings, announcementText });
  };

  const handleDiscardAnnouncement = () => {
    setAnnouncementText(settings.announcementText);
    showToast("تم التراجع عن التغييرات غير المحفوظة");
  };

  // Coupon form state
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponValue, setCouponValue] = useState<number>(10);
  const [couponMinOrder, setCouponMinOrder] = useState<number>(0);
  const [couponMaxUses, setCouponMaxUses] = useState<number>(0);
  const [couponExpiry, setCouponExpiry] = useState("");
  const [editingCouponCode, setEditingCouponCode] = useState<string | null>(
    null
  );
  const couponFormRef = useRef<HTMLFormElement | null>(null);
  const [pendingDeleteCoupon, setPendingDeleteCoupon] = useState<string | null>(
    null
  );

  const couponStats = useMemo(() => {
    const active = coupons.filter((c) => c.active).length;
    const totalUses = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);
    return { total: coupons.length, active, totalUses };
  }, [coupons]);

  const copyValue = (val: string, label: string) => {
    if (!val.trim()) return;
    navigator.clipboard?.writeText(val);
    showToast(`تم نسخ ${label}`);
  };

  const resetCouponForm = () => {
    setEditingCouponCode(null);
    setCouponCode("");
    setCouponType("percent");
    setCouponValue(10);
    setCouponMinOrder(0);
    setCouponMaxUses(0);
    setCouponExpiry("");
  };

  const handleEditCoupon = (c: Coupon) => {
    setEditingCouponCode(c.code);
    setCouponCode(c.code);
    setCouponType(c.type);
    setCouponValue(c.value);
    setCouponMinOrder(c.minOrder);
    setCouponMaxUses(c.maxUses);
    setCouponExpiry(c.expiresAt ? c.expiresAt.slice(0, 10) : "");
    requestAnimationFrame(() => {
      couponFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponCode.trim().toUpperCase();
    if (!clean || couponValue <= 0) return;

    const existing = editingCouponCode
      ? coupons.find((c) => c.code === editingCouponCode)
      : undefined;

    const nextCoupon: Coupon = {
      code: clean,
      type: couponType,
      value: Number(couponValue) || 0,
      minOrder: Math.max(0, Number(couponMinOrder) || 0),
      maxUses: Math.max(0, Number(couponMaxUses) || 0),
      usedCount: existing?.usedCount ?? 0,
      ...(couponExpiry
        ? { expiresAt: new Date(couponExpiry).toISOString() }
        : {}),
      active: existing?.active ?? true,
    };
    saveCoupon(nextCoupon);
    resetCouponForm();
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">إدارة المتجر</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            الكوبونات والشريط العلوي
          </h1>
          <p className="text-[11px] text-ink-muted mt-1">
            التحكم في نص الشريط الإعلاني أعلى المتجر وإدارة أكواد الخصم.
          </p>
        </div>

        {announcementDirty && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiscardAnnouncement}
              className="h-9 px-3.5 rounded-full bg-card border border-border text-ink-muted text-xs font-semibold inline-flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAnnouncement}
              className="h-9 px-5 rounded-full bg-burgundy text-cream text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy-deep shadow-sm transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>حفظ التغييرات</span>
            </button>
          </div>
        )}
      </div>

      {/* Announcement Bar + Live Preview */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-border/70">
          <Megaphone className="w-4 h-4 text-burgundy" />
          <h2 className="text-sm font-bold text-ink">
            الشريط العلوي في المتجر
          </h2>
        </div>

        {/* Live Mini Preview */}
        <div className="rounded-xl overflow-hidden border border-burgundy-deep">
          <div className="bg-burgundy text-cream h-9 px-4 flex items-center justify-center overflow-hidden">
            <span
              dir="auto"
              className="text-[11px] tracking-[0.14em] uppercase font-medium truncate"
            >
              {announcementText || "اكتب نص الشريط العلوي هنا..."}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-12">
            <label className="font-semibold text-ink block mb-1.5">
              نص الشريط العلوي (معاينة مباشرة بالأعلى)
            </label>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-cream/60 border border-border focus:outline-none focus:border-burgundy transition"
            />
          </div>
        </div>
      </div>

      {/* Coupon KPIs */}
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: "إجمالي الكوبونات", value: couponStats.total },
          { label: "مفعّلة الآن", value: couponStats.active },
          { label: "مرات الاستخدام", value: couponStats.totalUses },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-3.5 rounded-2xl bg-card border border-border"
          >
            <p className="font-num text-xl font-bold text-burgundy">
              {stat.value}
            </p>
            <p className="text-[11px] text-ink-muted mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Advanced Coupons CRUD */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-border/70">
          <Tag className="w-4 h-4 text-burgundy" />
          <h2 className="text-sm font-bold text-ink">
            إدارة أكواد الخصم المتقدمة
          </h2>
        </div>

        <form
          ref={couponFormRef}
          onSubmit={handleAddCoupon}
          className={`p-4 rounded-xl bg-cream/60 border space-y-3 ${
            editingCouponCode
              ? "border-burgundy/60 ring-1 ring-burgundy/20"
              : "border-border"
          }`}
        >
          {editingCouponCode && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/70">
              <span className="font-semibold text-burgundy">
                تعديل الكوبون:{" "}
                <span dir="ltr" className="font-num">
                  {editingCouponCode}
                </span>
              </span>
              <button
                type="button"
                onClick={resetCouponForm}
                className="text-[11px] font-semibold text-ink-muted hover:text-burgundy transition cursor-pointer"
              >
                إلغاء التعديل
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            <div>
              <label className="text-[10px] text-ink-muted block mb-1">
                الكود *
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                readOnly={Boolean(editingCouponCode)}
                placeholder="RIVA15"
                className={`w-full h-9 px-3 rounded-lg border font-num uppercase text-left focus:outline-none focus:border-burgundy ${
                  editingCouponCode
                    ? "bg-cream border-border text-ink-muted cursor-not-allowed"
                    : "bg-card border-border"
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] text-ink-muted block mb-1">
                النوع
              </label>
              <AdminSelect<"percent" | "fixed">
                ariaLabel="نوع الخصم"
                value={couponType}
                onChange={setCouponType}
                triggerClassName="!h-9 !rounded-lg !bg-card"
                options={[
                  { value: "percent", label: "نسبة %" },
                  { value: "fixed", label: "مبلغ ثابت" },
                ]}
              />
            </div>
            <div>
              <label className="text-[10px] text-ink-muted block mb-1">
                القيمة
              </label>
              <input
                type="number"
                min={1}
                dir="ltr"
                value={couponValue}
                onChange={(e) => setCouponValue(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg bg-card border border-border font-num text-left focus:outline-none focus:border-burgundy"
              />
            </div>
            <div>
              <label className="text-[10px] text-ink-muted block mb-1">
                حد أدنى EGP
              </label>
              <input
                type="number"
                min={0}
                dir="ltr"
                value={couponMinOrder}
                onChange={(e) => setCouponMinOrder(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg bg-card border border-border font-num text-left focus:outline-none focus:border-burgundy"
              />
            </div>
            <div>
              <label className="text-[10px] text-ink-muted block mb-1">
                أقصى استخدام
              </label>
              <input
                type="number"
                min={0}
                dir="ltr"
                value={couponMaxUses}
                onChange={(e) => setCouponMaxUses(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg bg-card border border-border font-num text-left focus:outline-none focus:border-burgundy"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full h-9 rounded-lg bg-burgundy text-cream font-semibold inline-flex items-center justify-center gap-1 hover:bg-burgundy-deep transition cursor-pointer"
              >
                {editingCouponCode ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>حفظ</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted pt-1">
            <span>تاريخ الانتهاء (اختياري):</span>
            <AdminDatePicker
              value={couponExpiry}
              onChange={setCouponExpiry}
              placeholder="اختر تاريخ الانتهاء"
            />
            <span>(اترك الحد الأدنى أو الاستخدام 0 لبدون قيود)</span>
          </div>
        </form>

        {coupons.length === 0 ? (
          <p className="text-center text-ink-muted py-6 bg-cream/40 rounded-xl border border-dashed border-border">
            لا توجد أكواد خصم مضافة بعد.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {coupons.map((c) => {
              const usagePct =
                c.maxUses > 0
                  ? Math.min(
                      100,
                      Math.round(((c.usedCount || 0) / c.maxUses) * 100)
                    )
                  : 0;
              const expired = Boolean(
                c.expiresAt && new Date(c.expiresAt).getTime() < nowMs
              );
              return (
                <div
                  key={c.code}
                  className={`p-4 rounded-xl border-2 border-dashed space-y-3 transition ${
                    c.active && !expired
                      ? "bg-cream/40 border-gold/60"
                      : "bg-stone-50 border-border opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          dir="ltr"
                          className="font-num font-extrabold text-burgundy text-base tracking-wide"
                        >
                          {c.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyValue(c.code, `كود ${c.code}`)}
                          title="نسخ الكود"
                          className="text-ink-muted hover:text-burgundy cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-burgundy text-cream font-num font-semibold">
                          {c.type === "fixed"
                            ? `${c.value} EGP خصم`
                            : `${c.value}% خصم`}
                        </span>
                        {expired && (
                          <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-semibold">
                            منتهي
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <ToggleSwitch
                        checked={c.active}
                        ariaLabel={`تفعيل كود ${c.code}`}
                        onChange={(next) => saveCoupon({ ...c, active: next })}
                      />
                      <button
                        type="button"
                        onClick={() => handleEditCoupon(c)}
                        title="تعديل الكوبون"
                        aria-label={`تعديل كود ${c.code}`}
                        className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted hover:text-burgundy hover:border-burgundy flex items-center justify-center transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteCoupon(c.code)}
                        aria-label="حذف الكوبون"
                        className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted hover:bg-red-600 hover:text-white flex items-center justify-center transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted pt-2 border-t border-border/60">
                    <span>
                      الاستخدام:{" "}
                      <strong dir="ltr" className="font-num text-ink">
                        {c.usedCount || 0}
                        {c.maxUses > 0 ? ` / ${c.maxUses}` : " (مفتوح)"}
                      </strong>
                    </span>
                    {c.minOrder > 0 && (
                      <span>
                        حد أدنى:{" "}
                        <strong dir="ltr" className="font-num text-ink">
                          {c.minOrder} EGP
                        </strong>
                      </span>
                    )}
                    {c.expiresAt && (
                      <span className="font-num">
                        ينتهي: {c.expiresAt.slice(0, 10)}
                      </span>
                    )}
                  </div>

                  {c.maxUses > 0 && (
                    <div className="h-1.5 rounded-full bg-border/60 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-burgundy transition-all"
                        style={{ width: `${usagePct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteCoupon)}
        title="حذف كود الخصم"
        description={`هل أنت متأكد من حذف كود الخصم ${pendingDeleteCoupon ?? ""}؟`}
        confirmLabel="حذف الكود"
        onCancel={() => setPendingDeleteCoupon(null)}
        onConfirm={() => {
          if (pendingDeleteCoupon) {
            deleteCoupon(pendingDeleteCoupon);
            if (pendingDeleteCoupon === editingCouponCode) resetCouponForm();
          }
          setPendingDeleteCoupon(null);
        }}
      />
    </div>
  );
}
