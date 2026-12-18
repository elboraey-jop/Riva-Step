"use client";

import React, { useState } from "react";
import {
  Check,
  Cloud,
  Loader2,
  Mail,
  MailOpen,
  MessageCircle,
  Plus,
  RotateCcw,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type {
  ContactMessage,
  Coupon,
  CustomerReview,
  SiteSettings,
} from "@/types/store";

export default function AdminSettingsPage() {
  const {
    settings,
    updateSiteSettings,
    coupons,
    saveCoupon,
    deleteCoupon,
    reviews,
    saveReview,
    deleteReview,
    messages,
    markMessageRead,
    deleteMessage,
    seedCloudDatabase,
    resetDemoData,
    showToast,
  } = useRivaStore();

  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [seeding, setSeeding] = useState(false);
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [prevSettingsRef, setPrevSettingsRef] = useState<SiteSettings>(settings);

  if (settings !== prevSettingsRef) {
    setPrevSettingsRef(settings);
    setDraft(settings);
  }

  // Coupon form state
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponValue, setCouponValue] = useState<number>(10);
  const [couponMinOrder, setCouponMinOrder] = useState<number>(0);
  const [couponMaxUses, setCouponMaxUses] = useState<number>(0);
  const [couponExpiry, setCouponExpiry] = useState("");
  const [pendingDeleteCoupon, setPendingDeleteCoupon] = useState<string | null>(
    null
  );

  // Review form state
  const [revName, setRevName] = useState("");
  const [revCity, setRevCity] = useState("Cairo");
  const [revPiece, setRevPiece] = useState("");
  const [revRating, setRevRating] = useState<number>(5);
  const [revQuote, setRevQuote] = useState("");
  const [pendingDeleteReview, setPendingDeleteReview] =
    useState<CustomerReview | null>(null);

  // Messages delete state
  const [pendingDeleteMessage, setPendingDeleteMessage] =
    useState<ContactMessage | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSiteSettings(draft);
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponCode.trim().toUpperCase();
    if (!clean || couponValue <= 0) return;

    const newCoupon: Coupon = {
      code: clean,
      type: couponType,
      value: Number(couponValue) || 0,
      minOrder: Math.max(0, Number(couponMinOrder) || 0),
      maxUses: Math.max(0, Number(couponMaxUses) || 0),
      usedCount: 0,
      ...(couponExpiry ? { expiresAt: new Date(couponExpiry).toISOString() } : {}),
      active: true,
    };
    saveCoupon(newCoupon);
    setCouponCode("");
    setCouponValue(10);
    setCouponMinOrder(0);
    setCouponMaxUses(0);
    setCouponExpiry("");
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revQuote.trim()) return;
    const newReview: CustomerReview = {
      id: `rev-${Date.now()}`,
      name: revName.trim(),
      city: revCity.trim() || "Cairo",
      piece: revPiece.trim() || "Riva Step Piece",
      rating: Math.max(1, Math.min(5, Number(revRating) || 5)),
      quote: revQuote.trim(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    saveReview(newReview);
    setRevName("");
    setRevCity("Cairo");
    setRevPiece("");
    setRevRating(5);
    setRevQuote("");
  };

  const handleSeedCloud = async () => {
    setSeedConfirmOpen(false);
    setSeeding(true);
    try {
      await seedCloudDatabase();
    } catch (err: unknown) {
      console.error("Firestore seed error:", err);
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? ` (${String((err as { code?: string }).code)})`
          : "";
      showToast(`تعذر رفع البيانات للسحابة${code}`);
    } finally {
      setSeeding(false);
    }
  };

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div className="space-y-5">
      {/* Main Settings Form (no nested forms inside) */}
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <div>
            <p className="text-[11px] text-gold font-medium">إعدادات المتجر</p>
            <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
              الدفع والتواصل
            </h1>
          </div>

          <button
            type="submit"
            className="h-9 px-5 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep transition"
          >
            <Check className="w-3.5 h-3.5" />
            <span>حفظ الإعدادات</span>
          </button>
        </div>

        {/* Payment Methods */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
          <h2 className="text-sm font-bold text-burgundy">وسائل الدفع</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-cream/60 border border-border cursor-pointer">
              <span className="font-semibold">الدفع عند الاستلام</span>
              <input
                type="checkbox"
                checked={draft.codEnabled}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, codEnabled: e.target.checked }))
                }
                className="w-4.5 h-4.5 accent-[#6B0F24]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-cream/60 border border-border cursor-pointer">
              <span className="font-semibold">تفعيل إنستاباي</span>
              <input
                type="checkbox"
                checked={draft.instapayEnabled}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, instapayEnabled: e.target.checked }))
                }
                className="w-4.5 h-4.5 accent-[#6B0F24]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-cream/60 border border-border cursor-pointer">
              <span className="font-semibold">تفعيل المحفظة الإلكترونية</span>
              <input
                type="checkbox"
                checked={draft.walletEnabled}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, walletEnabled: e.target.checked }))
                }
                className="w-4.5 h-4.5 accent-[#6B0F24]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1.5">حساب إنستاباي</label>
              <input
                type="text"
                dir="ltr"
                value={draft.instapayAccount}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, instapayAccount: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">
                اسم صاحب حساب إنستاباي
              </label>
              <input
                type="text"
                value={draft.instapayName}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, instapayName: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">
                رقم المحفظة الإلكترونية
              </label>
              <input
                type="text"
                dir="ltr"
                value={draft.walletNumber}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, walletNumber: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">
                نوع المحفظة الإلكترونية
              </label>
              <input
                type="text"
                value={draft.walletProvider}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, walletProvider: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border"
              />
            </div>
          </div>
        </div>

        {/* Contact & Social Media */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
          <h2 className="text-sm font-bold text-burgundy">
            التواصل والسوشيال ميديا
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1.5">رقم الهاتف</label>
              <input
                type="text"
                dir="ltr"
                value={draft.phone}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, phone: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">
                رقم الواتساب الدولي
              </label>
              <input
                type="text"
                dir="ltr"
                value={draft.whatsapp}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, whatsapp: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">رابط إنستجرام</label>
              <input
                type="url"
                dir="ltr"
                value={draft.instagram}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, instagram: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">رابط تيك توك</label>
              <input
                type="url"
                dir="ltr"
                value={draft.tiktok}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, tiktok: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">رابط فيسبوك</label>
              <input
                type="url"
                dir="ltr"
                value={draft.facebook}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, facebook: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1.5">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                dir="ltr"
                value={draft.email}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, email: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
          </div>
        </div>

        {/* Announcement & Default Promo Code */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
          <h2 className="text-sm font-bold text-burgundy">
            الشريط العلوي وكود الخصم الافتراضي
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="md:col-span-3">
              <label className="font-semibold block mb-1.5">
                نص الشريط العلوي
              </label>
              <input
                type="text"
                value={draft.announcementText}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, announcementText: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1.5">كود الخصم</label>
              <input
                type="text"
                dir="ltr"
                value={draft.promoCode}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, promoCode: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num uppercase text-left"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1.5">نسبة الخصم %</label>
              <input
                type="number"
                min={0}
                max={90}
                dir="ltr"
                value={draft.promoDiscountPercent}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    promoDiscountPercent: Number(e.target.value) || 0,
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-cream/60 border border-border mt-auto cursor-pointer">
              <span className="font-semibold">تفعيل الكود</span>
              <input
                type="checkbox"
                checked={draft.promoActive}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, promoActive: e.target.checked }))
                }
                className="w-4.5 h-4.5 accent-[#6B0F24]"
              />
            </label>
          </div>
        </div>
      </form>

      {/* Coupons Management */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-burgundy" />
          <h2 className="text-sm font-bold text-burgundy">أكواد الخصم المتقدمة</h2>
        </div>

        <form
          onSubmit={handleAddCoupon}
          className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-3.5 rounded-xl bg-cream/60 border border-border"
        >
          <input
            type="text"
            required
            dir="ltr"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="RIVA15"
            className="h-9 px-3 rounded-lg bg-card border border-border font-num uppercase text-left"
          />
          <select
            value={couponType}
            onChange={(e) =>
              setCouponType(e.target.value as "percent" | "fixed")
            }
            className="h-9 px-2.5 rounded-lg bg-card border border-border font-semibold"
          >
            <option value="percent">نسبة %</option>
            <option value="fixed">مبلغ ثابت EGP</option>
          </select>
          <input
            type="number"
            min={1}
            dir="ltr"
            value={couponValue}
            onChange={(e) => setCouponValue(Number(e.target.value))}
            placeholder="القيمة"
            className="h-9 px-3 rounded-lg bg-card border border-border font-num text-left"
          />
          <input
            type="number"
            min={0}
            dir="ltr"
            value={couponMinOrder}
            onChange={(e) => setCouponMinOrder(Number(e.target.value))}
            placeholder="حد أدنى EGP"
            className="h-9 px-3 rounded-lg bg-card border border-border font-num text-left"
          />
          <input
            type="number"
            min={0}
            dir="ltr"
            value={couponMaxUses}
            onChange={(e) => setCouponMaxUses(Number(e.target.value))}
            placeholder="أقصى استخدام"
            className="h-9 px-3 rounded-lg bg-card border border-border font-num text-left"
          />
          <div className="flex gap-1.5 col-span-2 sm:col-span-1">
            <button
              type="submit"
              className="flex-1 h-9 rounded-lg bg-burgundy text-cream font-semibold inline-flex items-center justify-center gap-1 hover:bg-burgundy-deep transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة</span>
            </button>
          </div>
          <div className="col-span-2 sm:col-span-6 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
            <span>تاريخ الانتهاء (اختياري):</span>
            <input
              type="date"
              dir="ltr"
              value={couponExpiry}
              onChange={(e) => setCouponExpiry(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-card border border-border font-num text-left"
            />
            <span>(اترك الحد الأدنى أو الاستخدام 0 لبدون قيود)</span>
          </div>
        </form>

        <div className="space-y-2">
          {coupons.map((c) => (
            <div
              key={c.code}
              className="p-3 rounded-xl bg-cream/40 border border-border flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  dir="ltr"
                  className="font-num font-bold text-burgundy text-sm"
                >
                  {c.code}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-card border border-border font-num text-[11px]">
                  {c.type === "fixed" ? `${c.value} EGP` : `${c.value}%`}
                </span>
                {c.minOrder > 0 && (
                  <span className="text-[11px] text-ink-muted">
                    حد أدنى:{" "}
                    <span dir="ltr" className="font-num">
                      {c.minOrder} EGP
                    </span>
                  </span>
                )}
                <span className="text-[11px] text-ink-muted">
                  الاستخدام:{" "}
                  <span dir="ltr" className="font-num">
                    {c.usedCount || 0}
                    {c.maxUses > 0 ? ` / ${c.maxUses}` : ""}
                  </span>
                </span>
                {c.expiresAt && (
                  <span className="text-[11px] text-ink-muted font-num">
                    ينتهي: {c.expiresAt.slice(0, 10)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveCoupon({ ...c, active: !c.active })}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition ${
                    c.active
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-card text-ink-muted border-border"
                  }`}
                >
                  {c.active ? "مفعل" : "متوقف"}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteCoupon(c.code)}
                  aria-label="حذف الكوبون"
                  className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted hover:bg-red-600 hover:text-white flex items-center justify-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Reviews Management */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-burgundy" />
            <h2 className="text-sm font-bold text-burgundy">آراء العميلات</h2>
          </div>
          <span className="text-[11px] text-ink-muted">
            تظهر في الصفحة الرئيسية (يُفضل الإدخال بالإنجليزية)
          </span>
        </div>

        <form
          onSubmit={handleAddReview}
          className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-cream/60 border border-border"
        >
          <input
            type="text"
            required
            dir="ltr"
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            placeholder="Name (e.g. Salma T.)"
            className="h-9 px-3 rounded-lg bg-card border border-border text-left"
          />
          <input
            type="text"
            dir="ltr"
            value={revCity}
            onChange={(e) => setRevCity(e.target.value)}
            placeholder="City (e.g. Cairo)"
            className="h-9 px-3 rounded-lg bg-card border border-border text-left"
          />
          <input
            type="text"
            dir="ltr"
            value={revPiece}
            onChange={(e) => setRevPiece(e.target.value)}
            placeholder="Piece name"
            className="h-9 px-3 rounded-lg bg-card border border-border text-left"
          />
          <select
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            className="h-9 px-3 rounded-lg bg-card border border-border font-num font-semibold"
          >
            {[5, 4, 3].map((r) => (
              <option key={r} value={r}>
                {r} Stars
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            required
            dir="ltr"
            value={revQuote}
            onChange={(e) => setRevQuote(e.target.value)}
            placeholder="Customer review text..."
            className="sm:col-span-3 p-2.5 rounded-lg bg-card border border-border text-left"
          />
          <button
            type="submit"
            className="h-10 sm:h-auto rounded-lg bg-burgundy text-cream font-semibold inline-flex items-center justify-center gap-1 hover:bg-burgundy-deep transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة تقييم</span>
          </button>
        </form>

        <div className="space-y-2">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="p-3 rounded-xl bg-cream/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span dir="ltr" className="font-bold text-ink">
                    {r.name}
                  </span>
                  <span className="text-ink-muted">· {r.city}</span>
                  <span className="text-gold font-num font-bold">
                    {r.rating}/5
                  </span>
                  <span className="text-[11px] text-burgundy">{r.piece}</span>
                </div>
                <p dir="ltr" className="text-ink-muted text-left leading-relaxed">
                  &ldquo;{r.quote}&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => saveReview({ ...r, active: !r.active })}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition ${
                    r.active
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-card text-ink-muted border-border"
                  }`}
                >
                  {r.active ? "ظاهر" : "مخفي"}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteReview(r)}
                  aria-label="حذف التقييم"
                  className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted hover:bg-red-600 hover:text-white flex items-center justify-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact Messages Inbox */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-burgundy" />
            <h2 className="text-sm font-bold text-burgundy">رسائل التواصل</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-burgundy text-cream font-num text-[11px] font-bold">
                {unreadCount}
              </span>
            )}
          </div>
          <span className="text-[11px] text-ink-muted font-num">
            {messages.length} رسالة
          </span>
        </div>

        {messages.length === 0 ? (
          <p className="text-center text-ink-muted py-5 bg-cream/40 rounded-xl border border-border/70">
            لا توجد رسائل واردة حالياً.
          </p>
        ) : (
          <div className="space-y-2.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  m.read
                    ? "bg-cream/30 border-border"
                    : "bg-blush/30 border-burgundy/30"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-ink">{m.name}</span>
                    <span dir="ltr" className="font-num text-burgundy font-semibold">
                      {m.phone}
                    </span>
                    <span className="text-[10px] text-ink-muted font-num">
                      {m.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`https://wa.me/2${m.phone.replace(/^0/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-full border border-emerald-600/30 bg-emerald-600/10 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-emerald-600 hover:text-white transition"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>واتساب</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => markMessageRead(m.id, !m.read)}
                      title={m.read ? "تحديد كغير مقروءة" : "تحديد كمقروءة"}
                      className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted hover:text-burgundy"
                    >
                      {m.read ? (
                        <Mail className="w-3.5 h-3.5" />
                      ) : (
                        <MailOpen className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteMessage(m)}
                      aria-label="حذف الرسالة"
                      className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted hover:bg-red-600 hover:text-white flex items-center justify-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-ink leading-relaxed">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cloud Services Status & Maintenance */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-burgundy">الربط السحابي</h2>
          {isFirebaseConfigured ? (
            <button
              type="button"
              disabled={seeding}
              onClick={() => setSeedConfirmOpen(true)}
              className="px-4 py-2 rounded-full bg-burgundy text-cream font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep disabled:opacity-60 transition"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              <span>مزامنة البيانات لقاعدة البيانات</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => resetDemoData()}
              className="px-4 py-2 rounded-full border border-border text-ink font-semibold flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة البيانات الافتراضية</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              label: "المصادقة (فايربيز)",
              connected: isFirebaseConfigured,
            },
            {
              label: "قاعدة البيانات (فايرستور)",
              connected: isFirebaseConfigured,
            },
            {
              label: "الصور (كلاوديناري)",
              connected: isCloudinaryConfigured,
            },
          ].map((svc) => (
            <div
              key={svc.label}
              className="p-3 rounded-xl bg-cream/60 border border-border flex items-center justify-between"
            >
              <span className="font-semibold text-ink">{svc.label}</span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  svc.connected ? "text-emerald-700" : "text-ink-muted"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    svc.connected ? "bg-emerald-600" : "bg-gold"
                  }`}
                />
                <span>{svc.connected ? "متصل" : "غير مُعد بعد"}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-cream/70 border border-gold/40 text-ink-muted leading-relaxed">
          <strong className="text-ink">ملاحظة تشغيلية:</strong> إضافة المتغير{" "}
          <span dir="ltr" className="font-num font-semibold text-burgundy">
            FIREBASE_SERVICE_ACCOUNT_JSON
          </span>{" "}
          في إعدادات Vercel تُفعّل تلقائياً خصم المخزون الذري من السيرفر ومنع
          البيع بالسالب وتتبع الطلبات عبر أي جهاز.
        </div>
      </div>

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={seedConfirmOpen}
        title="تأكيد مزامنة البيانات"
        description="سيتم رفع البيانات الحالية (المنتجات والإعدادات والكوبونات والتقييمات) إلى قاعدة بيانات Firestore وقد يستبدل ذلك بعض السجلات الموجودة."
        confirmLabel="مزامنة الآن"
        danger={false}
        loading={seeding}
        onCancel={() => setSeedConfirmOpen(false)}
        onConfirm={() => void handleSeedCloud()}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteCoupon)}
        title="حذف كود الخصم"
        description={`هل أنت متأكد من حذف كود الخصم ${pendingDeleteCoupon ?? ""}؟`}
        confirmLabel="حذف الكود"
        onCancel={() => setPendingDeleteCoupon(null)}
        onConfirm={() => {
          if (pendingDeleteCoupon) deleteCoupon(pendingDeleteCoupon);
          setPendingDeleteCoupon(null);
        }}
      />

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

      <ConfirmDialog
        open={Boolean(pendingDeleteMessage)}
        title="حذف الرسالة"
        description={`هل أنت متأكد من حذف رسالة "${pendingDeleteMessage?.name ?? ""}"؟`}
        confirmLabel="حذف الرسالة"
        onCancel={() => setPendingDeleteMessage(null)}
        onConfirm={() => {
          if (pendingDeleteMessage) deleteMessage(pendingDeleteMessage.id);
          setPendingDeleteMessage(null);
        }}
      />
    </div>
  );
}
