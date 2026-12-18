"use client";

import React, { useEffect, useState } from "react";
import { Check, Cloud, Loader2, RotateCcw } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import type { SiteSettings } from "@/types/store";

export default function AdminSettingsPage() {
  const {
    settings,
    updateSiteSettings,
    seedCloudDatabase,
    resetDemoData,
    showToast,
  } = useRivaStore();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSiteSettings(draft);
  };

  const handleSeedCloud = async () => {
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

  return (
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

      {/* Announcement & Promo Code */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
        <h2 className="text-sm font-bold text-burgundy">
          الشريط العلوي وكود الخصم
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

      {/* Cloud Services Status & Maintenance */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-burgundy">الربط السحابي</h2>
          {isFirebaseConfigured ? (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedCloud()}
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
      </div>
    </form>
  );
}
