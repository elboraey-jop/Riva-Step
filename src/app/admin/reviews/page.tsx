"use client";

import React, { useMemo, useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { AdminProductPicker } from "@/components/admin/AdminProductPicker";
import type { CustomerReview } from "@/types/store";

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

export default function AdminReviewsPage() {
  const { products, reviews, saveReview, deleteReview } = useRivaStore();

  // Review form state
  const [revName, setRevName] = useState("");
  const [revProductId, setRevProductId] = useState("");
  const [revRating, setRevRating] = useState<number>(5);
  const [revQuote, setRevQuote] = useState("");
  const [pendingDeleteReview, setPendingDeleteReview] =
    useState<CustomerReview | null>(null);

  const reviewStats = useMemo(() => {
    const visible = reviews.filter((r) => r.active).length;
    const avg =
      reviews.length > 0
        ? (
            reviews.reduce((sum, r) => sum + (r.rating || 5), 0) /
            reviews.length
          ).toFixed(1)
        : "0.0";
    return { total: reviews.length, visible, avg };
  }, [reviews]);

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    const pickedProduct = products.find((p) => p.id === revProductId);
    if (!revName.trim() || !revQuote.trim() || !pickedProduct) return;
    const newReview: CustomerReview = {
      id: `rev-${Date.now()}`,
      name: revName.trim(),
      city: "",
      piece: pickedProduct.nameEn.trim() || pickedProduct.nameAr.trim(),
      rating: Math.max(1, Math.min(5, Number(revRating) || 5)),
      quote: revQuote.trim(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    saveReview(newReview);
    setRevName("");
    setRevProductId("");
    setRevRating(5);
    setRevQuote("");
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">إدارة المتجر</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            آراء العملاء
          </h1>
          <p className="text-[11px] text-ink-muted mt-1">
            إضافة وتعديل آراء العميلات الظاهرة في الصفحة الرئيسية للمتجر.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-card border border-border text-[11px] text-ink-muted">
          <Star className="w-3.5 h-3.5 text-gold" />
          <span className="font-num font-bold text-ink">
            {reviewStats.total}
          </span>
          <span>تقييم</span>
        </span>
      </div>

      {/* Review KPIs */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <p className="font-num text-xl font-bold text-burgundy">
            {reviewStats.total}
          </p>
          <p className="text-[11px] text-ink-muted mt-0.5">
            إجمالي التقييمات
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <p className="font-num text-xl font-bold text-emerald-700">
            {reviewStats.visible}
          </p>
          <p className="text-[11px] text-ink-muted mt-0.5">
            ظاهرة بالمتجر
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-card border border-border">
          <p className="font-num text-xl font-bold text-gold inline-flex items-center justify-center gap-1">
            <span>{reviewStats.avg}</span>
            <Star className="w-4 h-4 fill-current" />
          </p>
          <p className="text-[11px] text-ink-muted mt-0.5">
            متوسط التقييم
          </p>
        </div>
      </div>

      {/* Add Review Form */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-burgundy" />
            <h2 className="text-sm font-bold text-ink">
              إضافة رأي عميلة جديد
            </h2>
          </div>
          <span className="text-[11px] text-ink-muted">
            يظهر في الصفحة الرئيسية (يُفضل الإدخال بالإنجليزية)
          </span>
        </div>

        <form
          onSubmit={handleAddReview}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div>
            <label className="text-[10px] text-ink-muted block mb-1">
              اسم العميلة *
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Sara Ahmed"
              className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border text-left focus:outline-none focus:border-burgundy"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted block mb-1">
              المنتج *
            </label>
            <AdminProductPicker
              ariaLabel="اختيار المنتج"
              value={revProductId}
              onChange={setRevProductId}
              placeholder="اختر المنتج"
              products={products}
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted block mb-1">
              التقييم
            </label>
            <div
              role="radiogroup"
              aria-label="اختيار عدد النجوم"
              className="flex items-center gap-1 h-10 px-2 rounded-xl bg-cream/60 border border-border"
            >
              {[1, 2, 3, 4, 5].map((n) => {
                const selected = n <= revRating;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={revRating === n}
                    aria-label={`${n} من 5 نجوم`}
                    onClick={() => setRevRating(n)}
                    className="p-0.5 leading-none cursor-pointer transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-5 h-5 transition-colors ${
                        selected ? "text-gold fill-current" : "text-ink-muted/35"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="font-num text-[11px] font-semibold text-ink-muted mr-auto pl-1">
                {revRating}/5
              </span>
            </div>
          </div>

          <div className="sm:col-span-2">
            <textarea
              rows={2}
              required
              dir="ltr"
              value={revQuote}
              onChange={(e) => setRevQuote(e.target.value)}
              placeholder="Customer review text..."
              className="w-full p-3 rounded-xl bg-cream/60 border border-border text-left focus:outline-none focus:border-burgundy"
            />
          </div>
          <div className="flex items-stretch">
            <button
              type="submit"
              className="w-full h-10 sm:h-auto rounded-xl bg-burgundy text-cream font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-burgundy-deep transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة التقييم</span>
            </button>
          </div>
        </form>
      </div>

      {/* Reviews Grid */}
      {reviews.length === 0 ? (
        <div className="p-10 rounded-2xl bg-card border border-dashed border-border text-center space-y-2">
          <Star className="w-7 h-7 text-gold/70 mx-auto" />
          <p className="font-semibold text-ink">
            لا توجد تقييمات مضافة بعد
          </p>
          <p className="text-[11px] text-ink-muted">
            أضف أول رأي عميلة حقيقية ليظهر تلقائياً في الصفحة الرئيسية.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition ${
                r.active
                  ? "bg-card border-border"
                  : "bg-card/60 border-border/70 opacity-75"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-gold">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(r.rating || 5)
                            ? "fill-current"
                            : "opacity-25"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={r.active}
                      ariaLabel={`إظهار تقييم ${r.name}`}
                      onChange={(next) => saveReview({ ...r, active: next })}
                    />
                    <button
                      type="button"
                      onClick={() => setPendingDeleteReview(r)}
                      aria-label="حذف التقييم"
                      className="w-7 h-7 rounded-full border border-border bg-cream text-ink-muted hover:bg-red-600 hover:text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p
                  dir="ltr"
                  className="text-ink leading-relaxed text-left text-[13px]"
                >
                  &ldquo;{r.quote}&rdquo;
                </p>
              </div>

              <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px]">
                <span className="font-bold text-ink" dir="ltr">
                  {r.name}
                </span>
                <span className="text-burgundy font-medium truncate max-w-[160px]">
                  {r.piece}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteReview)}
        title="حذف التقييم"
        description={`هل أنت متأكد من حذف تقييم "${pendingDeleteReview?.name ?? ""}"؟`}
        confirmLabel="حذف التقييم"
        onCancel={() => setPendingDeleteReview(null)}
        onConfirm={() => {
          if (pendingDeleteReview) deleteReview(pendingDeleteReview.id);
          setPendingDeleteReview(null);
        }}
      />
    </div>
  );
}
