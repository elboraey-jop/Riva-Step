"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Banknote,
  Check,
  Cloud,
  Copy,
  CreditCard,
  ExternalLink,
  Layers,
  Loader2,
  Phone,
  RotateCcw,
  Share2,
  Smartphone,
  Undo2,
  Wallet,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MerchandisingPanel } from "@/components/admin/MerchandisingPanel";
import type { SiteSettings } from "@/types/store";

type SettingsTab = "merchandising" | "payments" | "contact" | "system";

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

export default function AdminSettingsPage() {
  const {
    settings,
    updateSiteSettings,
    seedCloudDatabase,
    resetDemoData,
    showToast,
  } = useRivaStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>("payments");
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [seeding, setSeeding] = useState(false);
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [prevSettingsRef, setPrevSettingsRef] = useState<SiteSettings>(settings);

  if (settings !== prevSettingsRef) {
    setPrevSettingsRef(settings);
    setDraft(settings);
  }

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings),
    [draft, settings]
  );

  const handleSaveSettings = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateSiteSettings(draft);
  };

  const handleDiscard = () => {
    setDraft(settings);
    showToast("تم التراجع عن التغييرات غير المحفوظة");
  };

  const copyValue = (val: string, label: string) => {
    if (!val.trim()) return;
    navigator.clipboard?.writeText(val);
    showToast(`تم نسخ ${label}`);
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

  const tabs: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "payments", label: "الدفع", icon: CreditCard },
    { id: "contact", label: "التواصل والسوشيال", icon: Share2 },
    { id: "merchandising", label: "الترتيب والعرض", icon: Layers },
  ];

  const showSaveBar = activeTab === "payments" || activeTab === "contact";

  return (
    <div className="space-y-5 pb-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">إدارة المتجر</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            الإعدادات
          </h1>
        </div>

        {showSaveBar && (
          <div className="flex items-center gap-2">
            {isDirty && (
              <button
                type="button"
                onClick={handleDiscard}
                className="h-9 px-3.5 rounded-full bg-card border border-border text-ink-muted text-xs font-semibold inline-flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>تراجع</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSaveSettings()}
              disabled={!isDirty}
              className={`h-9 px-5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                isDirty
                  ? "bg-burgundy text-cream hover:bg-burgundy-deep shadow-sm"
                  : "bg-burgundy/15 text-burgundy/60 cursor-default"
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isDirty ? "حفظ التغييرات" : "كل شيء محفوظ"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Editorial Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative h-10 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition cursor-pointer ${
                isActive
                  ? "bg-burgundy text-cream border-burgundy shadow-sm"
                  : "bg-card text-ink-muted border-border hover:border-burgundy/40 hover:text-ink"
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  isActive ? "text-gold-light" : "text-ink-muted"
                }`}
              />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  dir="ltr"
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-num font-bold inline-flex items-center justify-center ${
                    isActive
                      ? "bg-cream text-burgundy"
                      : "bg-cream border border-border text-ink-muted"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Unsaved Changes Subtle Notice */}
      <AnimatePresence>
        {showSaveBar && isDirty && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="px-4 py-2.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <span className="font-medium">
              لديك تغييرات غير محفوظة في الإعدادات — اضغط «حفظ التغييرات» لتطبيقها على المتجر.
            </span>
            <button
              type="button"
              onClick={() => handleSaveSettings()}
              className="text-xs font-bold text-burgundy underline underline-offset-4 cursor-pointer"
            >
              حفظ الآن
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {/* ==================== TAB 0: MERCHANDISING ==================== */}
          {activeTab === "merchandising" && <MerchandisingPanel />}

          {/* ==================== TAB 1: PAYMENTS ==================== */}
          {activeTab === "payments" && (
            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Toggle Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {[
                  {
                    key: "codEnabled" as const,
                    title: "الدفع عند الاستلام",
                    desc: "الدفع نقداً للمندوب بعد معاينة الطلب",
                    icon: Banknote,
                    enabled: draft.codEnabled,
                  },
                  {
                    key: "instapayEnabled" as const,
                    title: "إنستاباي (InstaPay)",
                    desc: "تحويل فوري على عنوان أو رقم إنستاباي",
                    icon: Smartphone,
                    enabled: draft.instapayEnabled,
                  },
                  {
                    key: "walletEnabled" as const,
                    title: "المحفظة الإلكترونية",
                    desc: "فودافون كاش أو أورانج كاش مع رفع الإيصال",
                    icon: Wallet,
                    enabled: draft.walletEnabled,
                  },
                ].map((method) => {
                  const Icon = method.icon;
                  return (
                    <div
                      key={method.key}
                      className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                        method.enabled
                          ? "bg-card border-burgundy/35 shadow-xs"
                          : "bg-card/60 border-border opacity-80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${
                            method.enabled
                              ? "bg-burgundy text-cream"
                              : "bg-cream border border-border text-ink-muted"
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <ToggleSwitch
                          checked={method.enabled}
                          ariaLabel={method.title}
                          onChange={(next) =>
                            setDraft((p) => ({ ...p, [method.key]: next }))
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-ink">
                            {method.title}
                          </h3>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              method.enabled
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-stone-100 text-stone-500 border border-stone-200"
                            }`}
                          >
                            {method.enabled ? "مفعل" : "معطل"}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-muted leading-relaxed">
                          {method.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Payment Accounts Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* InstaPay Card */}
                <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border/70">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-burgundy" />
                      <h2 className="text-sm font-bold text-ink">
                        بيانات حساب إنستاباي
                      </h2>
                    </div>
                    {draft.instapayAccount && (
                      <button
                        type="button"
                        onClick={() =>
                          copyValue(draft.instapayAccount, "حساب إنستاباي")
                        }
                        className="text-[11px] font-semibold text-burgundy inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>نسخ</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="font-semibold text-ink block mb-1.5">
                        عنوان / حساب إنستاباي
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={draft.instapayAccount}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            instapayAccount: e.target.value,
                          }))
                        }
                        placeholder="rivastep@instapay"
                        className="w-full h-10 px-3.5 rounded-xl bg-cream/60 border border-border font-num text-left focus:outline-none focus:border-burgundy transition"
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Wallet Card */}
                <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border/70">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-burgundy" />
                      <h2 className="text-sm font-bold text-ink">
                        بيانات المحفظة الإلكترونية
                      </h2>
                    </div>
                    {draft.walletNumber && (
                      <button
                        type="button"
                        onClick={() =>
                          copyValue(draft.walletNumber, "رقم المحفظة")
                        }
                        className="text-[11px] font-semibold text-burgundy inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>نسخ</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="font-semibold text-ink block mb-1.5">
                        رقم المحفظة
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={draft.walletNumber}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            walletNumber: e.target.value,
                          }))
                        }
                        placeholder="01xxxxxxxxx"
                        className="w-full h-10 px-3.5 rounded-xl bg-cream/60 border border-border font-num text-left focus:outline-none focus:border-burgundy transition"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* ==================== TAB 2: CONTACT & SOCIAL ==================== */}
          {activeTab === "contact" && (
            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Direct Contact Card */}
              <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-border/70">
                  <Phone className="w-4 h-4 text-burgundy" />
                  <h2 className="text-sm font-bold text-ink">
                    بيانات التواصل المباشر
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="font-semibold text-ink block mb-1.5">
                      رقم الهاتف
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.phone}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, phone: e.target.value }))
                      }
                      placeholder="01277184459"
                      className="w-full h-10 px-3.5 rounded-xl bg-cream/60 border border-border font-num text-left focus:outline-none focus:border-burgundy transition"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-ink block mb-1.5">
                      رقم الواتساب
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.whatsapp}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, whatsapp: e.target.value }))
                      }
                      placeholder="201277184459"
                      className="w-full h-10 px-3.5 rounded-xl bg-cream/60 border border-border font-num text-left focus:outline-none focus:border-burgundy transition"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-ink block mb-1.5">
                      البريد الإلكتروني
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={draft.email}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="support@rivastep.eg"
                      className="w-full h-10 px-3.5 rounded-xl bg-cream/60 border border-border font-num text-left focus:outline-none focus:border-burgundy transition"
                    />
                  </div>

                </div>
              </div>

              {/* Social Media Cards */}
              <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-border/70">
                  <Share2 className="w-4 h-4 text-burgundy" />
                  <h2 className="text-sm font-bold text-ink">
                    حسابات السوشيال ميديا
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3.5 text-xs">
                  {[
                    {
                      key: "instagram" as const,
                      label: "إنستجرام (Instagram)",
                      placeholder: "https://www.instagram.com/riva_step",
                      badge: "IG",
                      badgeClass: "bg-pink-50 text-pink-700 border-pink-200",
                    },
                    {
                      key: "tiktok" as const,
                      label: "تيك توك (TikTok)",
                      placeholder: "https://www.tiktok.com/@riva_step",
                      badge: "TT",
                      badgeClass: "bg-stone-100 text-stone-800 border-stone-300",
                    },
                    {
                      key: "facebook" as const,
                      label: "فيسبوك (Facebook)",
                      placeholder: "https://www.facebook.com/...",
                      badge: "FB",
                      badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
                    },
                  ].map((social) => (
                    <div
                      key={social.key}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl bg-cream/50 border border-border"
                    >
                      <div className="flex items-center gap-2.5 sm:w-44 shrink-0">
                        <span
                          className={`w-8 h-8 rounded-lg border font-num text-[11px] font-bold flex items-center justify-center shrink-0 ${social.badgeClass}`}
                        >
                          {social.key === "instagram" && (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              className="w-4 h-4"
                              aria-hidden="true"
                            >
                              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                            </svg>
                          )}
                          {social.key === "tiktok" && (
                            <svg
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-4 h-4"
                              aria-hidden="true"
                            >
                              <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                            </svg>
                          )}
                          {social.key === "facebook" && (
                            <svg
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-4 h-4"
                              aria-hidden="true"
                            >
                              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                            </svg>
                          )}
                        </span>
                        <span className="font-semibold text-ink">
                          {social.label}
                        </span>
                      </div>

                      <input
                        type="url"
                        dir="ltr"
                        value={draft[social.key]}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            [social.key]: e.target.value,
                          }))
                        }
                        placeholder={social.placeholder}
                        className="flex-1 h-9 px-3 rounded-lg bg-card border border-border font-num text-left focus:outline-none focus:border-burgundy transition"
                      />

                      {draft[social.key] && (
                        <a
                          href={draft[social.key]}
                          target="_blank"
                          rel="noreferrer"
                          className="h-9 px-3 rounded-lg border border-border bg-card text-ink-muted hover:text-burgundy hover:border-burgundy inline-flex items-center justify-center gap-1.5 font-semibold shrink-0 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>فتح</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* ==================== TAB 6: CLOUD & SYSTEM ==================== */}
          {activeTab === "system" && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {[
                  {
                    label: "المصادقة",
                    sub: "Firebase Authentication",
                    connected: isFirebaseConfigured,
                  },
                  {
                    label: "قاعدة البيانات",
                    sub: "Cloud Firestore",
                    connected: isFirebaseConfigured,
                  },
                  {
                    label: "تخزين الصور",
                    sub: "Cloudinary CDN",
                    connected: isCloudinaryConfigured,
                  },
                ].map((svc) => (
                  <div
                    key={svc.label}
                    className="p-4 rounded-2xl bg-card border border-border space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          svc.connected
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            svc.connected ? "bg-emerald-600" : "bg-amber-500"
                          }`}
                        />
                        <span>{svc.connected ? "متصل" : "غير مُعد"}</span>
                      </span>
                      <Cloud className="w-4 h-4 text-ink-muted" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-ink">{svc.label}</p>
                      <p
                        dir="ltr"
                        className="text-[11px] text-ink-muted font-num text-right mt-0.5"
                      >
                        {svc.sub}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-md">
                  <h2 className="text-sm font-bold text-ink">
                    مزامنة وصيانة البيانات
                  </h2>
                  <p className="text-[11px] text-ink-muted leading-relaxed">
                    يمكنك رفع ومزامنة الحالة الحالية إلى Firestore أو استعادة الإعدادات الافتراضية في وضع المعاينة المحلي.
                  </p>
                </div>

                {isFirebaseConfigured ? (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => setSeedConfirmOpen(true)}
                    className="h-10 px-5 rounded-full bg-burgundy text-cream font-semibold inline-flex items-center gap-2 hover:bg-burgundy-deep disabled:opacity-60 transition cursor-pointer"
                  >
                    {seeding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Cloud className="w-4 h-4" />
                    )}
                    <span>مزامنة البيانات للسحابة</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => resetDemoData()}
                    className="h-10 px-5 rounded-full border border-border bg-cream text-ink font-semibold inline-flex items-center gap-2 hover:border-burgundy hover:text-burgundy transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>استعادة البيانات الافتراضية</span>
                  </button>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-cream/70 border border-gold/40 text-ink-muted leading-relaxed">
                <strong className="text-ink">ملاحظة تشغيلية:</strong> إضافة المتغير{" "}
                <span
                  dir="ltr"
                  className="font-num font-semibold text-burgundy"
                >
                  FIREBASE_SERVICE_ACCOUNT_JSON
                </span>{" "}
                في إعدادات Vercel تُفعّل تلقائياً خصم المخزون الذري من السيرفر ومنع البيع بالسالب وترقيم الأوردرات المتسلسل (`RV-A001`).
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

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


    </div>
  );
}
