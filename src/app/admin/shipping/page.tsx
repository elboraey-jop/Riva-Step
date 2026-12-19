"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Layers,
  MapPin,
  Search,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { getGovernorateEnFromAr } from "@/lib/locations";
import type { EgyptRegion, ShippingConfig } from "@/types/store";

type ShippingTab = "overview" | "regions" | "governorates";

const REGIONS: EgyptRegion[] = [
  "القاهرة الكبرى",
  "الدلتا",
  "الإسكندرية والقناة",
  "الصعيد",
  "مدن ساحلية وحدودية",
];

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
  size = "md",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
  size?: "sm" | "md";
}) {
  const isSm = size === "sm";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative rounded-full transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-burgundy/25 ${
        isSm ? "w-9 h-5" : "w-11 h-6"
      } ${checked ? "bg-burgundy" : "bg-stone-300"}`}
    >
      <span
        className={`block rounded-full bg-white shadow-sm transition-transform duration-200 ${
          isSm ? "w-3.5 h-3.5" : "w-4.5 h-4.5"
        } ${
          checked
            ? isSm
              ? "-translate-x-4.5"
              : "-translate-x-5.5"
            : "-translate-x-1"
        }`}
      />
    </button>
  );
}

export default function AdminShippingPage() {
  const { shipping, updateShippingConfig, showToast } = useRivaStore();
  const [activeTab, setActiveTab] = useState<ShippingTab>("overview");
  const [draft, setDraft] = useState<ShippingConfig>(shipping);
  const [prevShippingRef, setPrevShippingRef] =
    useState<ShippingConfig>(shipping);
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState<"all" | EgyptRegion>("all");
  const [regionFees, setRegionFees] = useState<Record<EgyptRegion, number>>({
    "القاهرة الكبرى": 100,
    الدلتا: 100,
    "الإسكندرية والقناة": 100,
    الصعيد: 150,
    "مدن ساحلية وحدودية": 150,
  });

  if (shipping !== prevShippingRef) {
    setPrevShippingRef(shipping);
    setDraft(shipping);
  }

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(shipping),
    [draft, shipping]
  );

  const stats = useMemo(() => {
    const activeGovs = draft.governorates.filter((g) => g.active);
    const fees = activeGovs.map((g) => g.fee);
    const minFee = fees.length > 0 ? Math.min(...fees) : 0;
    const maxFee = fees.length > 0 ? Math.max(...fees) : 0;
    return {
      total: draft.governorates.length,
      activeCount: activeGovs.length,
      minFee,
      maxFee,
    };
  }, [draft.governorates]);

  const visibleGovs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return draft.governorates.filter((g) => {
      if (regionFilter !== "all" && g.region !== regionFilter) return false;
      if (!q) return true;
      const en = getGovernorateEnFromAr(g.nameAr).toLowerCase();
      return (
        g.nameAr.includes(search.trim()) ||
        g.region.includes(search.trim()) ||
        en.includes(q)
      );
    });
  }, [draft.governorates, regionFilter, search]);

  const applyRegionFee = (region: EgyptRegion, fee: number) => {
    setDraft((prev) => ({
      ...prev,
      governorates: prev.governorates.map((g) =>
        g.region === region ? { ...g, fee } : g
      ),
    }));
    showToast(`تم تطبيق سعر ${fee} EGP على ${region} (اضغط حفظ للتأكيد)`);
  };

  const toggleRegionActive = (region: EgyptRegion, active: boolean) => {
    setDraft((prev) => ({
      ...prev,
      governorates: prev.governorates.map((g) =>
        g.region === region ? { ...g, active } : g
      ),
    }));
    showToast(
      active
        ? `تم تفعيل التوصيل لمنطقة ${region}`
        : `تم إيقاف التوصيل لمنطقة ${region}`
    );
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateShippingConfig(draft);
  };

  const handleDiscard = () => {
    setDraft(shipping);
    showToast("تم التراجع عن التغييرات غير المحفوظة");
  };

  const tabs: Array<{
    id: ShippingTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "الإعدادات والشحن المجاني", icon: Sparkles },
    {
      id: "regions",
      label: "المناطق والتعديل الجماعي",
      icon: Layers,
      badge: REGIONS.length,
    },
    {
      id: "governorates",
      label: "المحافظات",
      icon: MapPin,
      badge: stats.activeCount,
    },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-5 pb-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">
            التوصيل والمحافظات
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            أسعار الشحن
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="h-9 px-3.5 rounded-full bg-card border border-border text-ink-muted text-xs font-semibold inline-flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
          )}
          <button
            type="submit"
            disabled={!isDirty}
            className={`h-9 px-5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              isDirty
                ? "bg-burgundy text-cream hover:bg-burgundy-deep shadow-sm cursor-pointer"
                : "bg-burgundy/15 text-burgundy/60 cursor-default"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isDirty ? "حفظ التغييرات" : "كل شيء محفوظ"}</span>
          </button>
        </div>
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
              className={`h-10 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition cursor-pointer ${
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

      {/* Unsaved Changes Banner */}
      <AnimatePresence>
        {isDirty && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="px-4 py-2.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <span className="font-medium">
              لديك تعديلات غير محفوظة على أسعار الشحن — اضغط «حفظ التغييرات» لتطبيقها في المتجر.
            </span>
            <button
              type="submit"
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
          {/* ==================== TAB 1: OVERVIEW & FREE SHIPPING ==================== */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
                <div className="p-4 rounded-2xl bg-card border border-border">
                  <p className="font-num text-xl font-bold text-burgundy">
                    {stats.activeCount} / {stats.total}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    محافظات مفعّلة
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border">
                  <p dir="ltr" className="font-num text-xl font-bold text-ink">
                    {stats.minFee} EGP
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    أقل سعر شحن
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border">
                  <p dir="ltr" className="font-num text-xl font-bold text-ink">
                    {stats.maxFee} EGP
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    أعلى سعر شحن
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-border">
                  <p
                    dir="ltr"
                    className={`font-num text-xl font-bold ${
                      draft.freeShippingEnabled
                        ? "text-emerald-700"
                        : "text-ink-muted"
                    }`}
                  >
                    {draft.freeShippingEnabled
                      ? `${draft.freeShippingThreshold.toLocaleString("en-US")} EGP`
                      : "معطّل"}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    حد الشحن المجاني
                  </p>
                </div>
              </div>

              {/* Free Shipping Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-5 rounded-2xl bg-card border border-border flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition ${
                        draft.freeShippingEnabled
                          ? "bg-burgundy text-cream"
                          : "bg-cream border border-border text-ink-muted"
                      }`}
                    >
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <ToggleSwitch
                      checked={draft.freeShippingEnabled}
                      ariaLabel="تفعيل الشحن المجاني"
                      onChange={(next) =>
                        setDraft((p) => ({ ...p, freeShippingEnabled: next }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-ink">
                        الشحن المجاني التلقائي
                      </h2>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          draft.freeShippingEnabled
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-stone-100 text-stone-500 border border-stone-200"
                        }`}
                      >
                        {draft.freeShippingEnabled ? "مفعل" : "معطل"}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted leading-relaxed">
                      يُطبّق الشحن المجاني تلقائياً في صفحة الدفع عندما يتجاوز إجمالي الطلب بعد الخصم الحد المحدد.
                    </p>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-card border border-border flex flex-col justify-center gap-2.5">
                  <label className="text-sm font-bold text-ink block">
                    حد الشحن المجاني (<span className="font-num">EGP</span>)
                  </label>
                  <p className="text-[11px] text-ink-muted">
                    أي طلب يساوي أو يتجاوز هذا المبلغ سيحصل على شحن مجاني تلقائياً.
                  </p>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    disabled={!draft.freeShippingEnabled}
                    value={draft.freeShippingThreshold}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        freeShippingThreshold: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-cream/60 border border-border font-num text-base font-bold text-burgundy text-left focus:outline-none focus:border-burgundy disabled:opacity-50 transition mt-1"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: REGIONS & BULK PRICING ==================== */}
          {activeTab === "regions" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {REGIONS.map((region) => {
                const regionGovs = draft.governorates.filter(
                  (g) => g.region === region
                );
                const activeInRegion = regionGovs.filter((g) => g.active).length;
                const allActive =
                  regionGovs.length > 0 && activeInRegion === regionGovs.length;
                const fees = regionGovs.map((g) => g.fee);
                const minFee = fees.length > 0 ? Math.min(...fees) : 0;
                const maxFee = fees.length > 0 ? Math.max(...fees) : 0;
                const rangeLabel =
                  minFee === maxFee ? `${minFee} EGP` : `${minFee}–${maxFee} EGP`;

                return (
                  <div
                    key={region}
                    className="p-5 rounded-2xl bg-card border border-border space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-ink">
                              {region}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-cream border border-border font-num text-[10px] font-semibold text-ink-muted">
                              {activeInRegion}/{regionGovs.length}
                            </span>
                          </div>
                          <p
                            dir="ltr"
                            className="text-xs font-num font-bold text-burgundy text-right mt-1"
                          >
                            {rangeLabel}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-ink-muted">
                            {allActive ? "مفعّلة" : "جزئي/متوقف"}
                          </span>
                          <ToggleSwitch
                            size="sm"
                            checked={allActive}
                            ariaLabel={`تفعيل منطقة ${region}`}
                            onChange={(next) =>
                              toggleRegionActive(region, next)
                            }
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {regionGovs.map((g) => (
                          <span
                            key={g.id}
                            className={`px-2.5 py-1 rounded-full text-[11px] border ${
                              g.active
                                ? "bg-cream/80 text-ink border-border/80"
                                : "bg-stone-100 text-stone-400 border-stone-200 line-through"
                            }`}
                          >
                            {g.nameAr}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/70 flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        dir="ltr"
                        value={regionFees[region]}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setRegionFees((prev) => ({
                            ...prev,
                            [region]: val,
                          }));
                        }}
                        className="w-24 h-9 px-3 rounded-xl bg-cream/60 border border-border font-num font-bold text-center focus:outline-none focus:border-burgundy"
                      />
                      <span className="font-num text-[11px] text-ink-muted">
                        EGP
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          applyRegionFee(region, regionFees[region])
                        }
                        className="mr-auto h-9 px-4 rounded-full bg-burgundy text-cream font-semibold hover:bg-burgundy-deep transition cursor-pointer"
                      >
                        تطبيق السعر
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== TAB 3: ALL 27 GOVERNORATES ==================== */}
          {activeTab === "governorates" && (
            <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
              {/* Search & Region Filter Pills */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-border/70">
                <div className="relative w-full lg:max-w-xs">
                  <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="بحث بالعربي أو الإنجليزي (مثال: Cairo)..."
                    className="w-full h-10 pr-10 pl-3 rounded-xl bg-cream/60 border border-border focus:outline-none focus:border-burgundy transition"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setRegionFilter("all")}
                    className={`h-8 px-3 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 transition cursor-pointer ${
                      regionFilter === "all"
                        ? "bg-burgundy text-cream border-burgundy"
                        : "bg-cream text-ink-muted border-border hover:text-ink"
                    }`}
                  >
                    الكل ({draft.governorates.length})
                  </button>
                  {REGIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRegionFilter(r)}
                      className={`h-8 px-3 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 transition cursor-pointer ${
                        regionFilter === r
                          ? "bg-burgundy text-cream border-burgundy"
                          : "bg-cream text-ink-muted border-border hover:text-ink"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {visibleGovs.length === 0 ? (
                <div className="py-10 text-center text-ink-muted bg-cream/40 rounded-xl border border-dashed border-border">
                  لا توجد محافظات مطابقة للبحث.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {visibleGovs.map((g) => (
                    <div
                      key={g.id}
                      className={`p-3.5 rounded-xl border space-y-3 transition ${
                        g.active
                          ? "bg-cream/45 border-border hover:border-burgundy/35"
                          : "bg-stone-50 border-border/70 opacity-70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-ink text-sm truncate">
                            {g.nameAr}
                          </p>
                          <p className="text-[10px] text-ink-muted mt-0.5 truncate">
                            {getGovernorateEnFromAr(g.nameAr)} · {g.region}
                          </p>
                        </div>
                        <ToggleSwitch
                          size="sm"
                          checked={g.active}
                          ariaLabel={`تفعيل التوصيل لمحافظة ${g.nameAr}`}
                          onChange={(active) => {
                            setDraft((prev) => ({
                              ...prev,
                              governorates: prev.governorates.map((x) =>
                                x.id === g.id ? { ...x, active } : x
                              ),
                            }));
                          }}
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="number"
                            min={0}
                            dir="ltr"
                            value={g.fee}
                            onChange={(e) => {
                              const fee = Number(e.target.value) || 0;
                              setDraft((prev) => ({
                                ...prev,
                                governorates: prev.governorates.map((x) =>
                                  x.id === g.id ? { ...x, fee } : x
                                ),
                              }));
                            }}
                            className="w-20 h-8 px-2 rounded-lg bg-card border border-border text-center font-num font-bold text-burgundy focus:outline-none focus:border-burgundy"
                          />
                          <span className="font-num text-[10px] text-ink-muted">
                            EGP
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] text-ink-muted">
                          <Clock className="w-3 h-3 text-gold shrink-0" />
                          <input
                            type="text"
                            value={g.estimatedDays || ""}
                            onChange={(e) => {
                              const estimatedDays = e.target.value;
                              setDraft((prev) => ({
                                ...prev,
                                governorates: prev.governorates.map((x) =>
                                  x.id === g.id ? { ...x, estimatedDays } : x
                                ),
                              }));
                            }}
                            placeholder="2-4 أيام"
                            className="w-20 h-8 px-2 rounded-lg bg-card border border-border text-center text-[11px] text-ink focus:outline-none focus:border-burgundy"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </form>
  );
}
