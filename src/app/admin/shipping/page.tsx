"use client";

import React, { useState } from "react";
import { Check, Search, Truck } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import type { EgyptRegion, ShippingConfig } from "@/types/store";

const REGIONS: EgyptRegion[] = [
  "القاهرة الكبرى",
  "الدلتا",
  "الإسكندرية والقناة",
  "الصعيد",
  "مدن ساحلية وحدودية",
];

export default function AdminShippingPage() {
  const { shipping, updateShippingConfig } = useRivaStore();
  const [draft, setDraft] = useState<ShippingConfig>(shipping);
  const [prevShippingRef, setPrevShippingRef] = useState<ShippingConfig>(shipping);
  const [search, setSearch] = useState("");
  const [bulkRegion, setBulkRegion] = useState<EgyptRegion>("القاهرة الكبرى");
  const [bulkFee, setBulkFee] = useState<number>(65);

  if (shipping !== prevShippingRef) {
    setPrevShippingRef(shipping);
    setDraft(shipping);
  }

  const visibleGovs = draft.governorates.filter((g) =>
    g.nameAr.includes(search.trim())
  );

  const applyBulkRegionFee = () => {
    setDraft((prev) => ({
      ...prev,
      governorates: prev.governorates.map((g) =>
        g.region === bulkRegion ? { ...g, fee: bulkFee } : g
      ),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateShippingConfig(draft);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">التوصيل والمحافظات</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            أسعار الشحن
          </h1>
        </div>
        <button
          type="submit"
          className="h-9 px-5 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep transition"
        >
          <Check className="w-3.5 h-3.5" />
          <span>حفظ التغييرات</span>
        </button>
      </div>

      {/* Global Free Shipping Settings */}
      <div className="p-5 rounded-2xl bg-card border border-border grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <label className="flex items-center justify-between p-3.5 rounded-xl bg-cream/60 border border-border cursor-pointer">
          <span className="font-semibold text-ink">تفعيل الشحن المجاني</span>
          <input
            type="checkbox"
            checked={draft.freeShippingEnabled}
            onChange={(e) =>
              setDraft((p) => ({ ...p, freeShippingEnabled: e.target.checked }))
            }
            className="w-4.5 h-4.5 accent-[#6B0F24]"
          />
        </label>

        <div>
          <label className="font-semibold text-ink block mb-1.5">
            حد الشحن المجاني (<span className="font-num">EGP</span>)
          </label>
          <input
            type="number"
            min={0}
            dir="ltr"
            value={draft.freeShippingThreshold}
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                freeShippingThreshold: Number(e.target.value) || 0,
              }))
            }
            className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num font-semibold text-left"
          />
        </div>

        <div>
          <label className="font-semibold text-ink block mb-1.5">
            سعر الشحن الافتراضي (<span className="font-num">EGP</span>)
          </label>
          <input
            type="number"
            min={0}
            dir="ltr"
            value={draft.defaultFee}
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                defaultFee: Number(e.target.value) || 0,
              }))
            }
            className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num font-semibold text-left"
          />
        </div>

        <div className="md:col-span-3">
          <label className="font-semibold text-ink block mb-1.5">
            مدة التوصيل المتوقعة
          </label>
          <input
            type="text"
            value={draft.estimatedDaysText}
            onChange={(e) =>
              setDraft((p) => ({ ...p, estimatedDaysText: e.target.value }))
            }
            className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border"
          />
        </div>
      </div>

      {/* Bulk Region Updater */}
      <div className="p-4 rounded-2xl bg-card border border-border flex flex-wrap items-center gap-3 text-xs">
        <span className="font-semibold text-burgundy flex items-center gap-1.5">
          <Truck className="w-4 h-4" />
          <span>تعديل جماعي حسب المنطقة:</span>
        </span>
        <select
          value={bulkRegion}
          onChange={(e) => setBulkRegion(e.target.value as EgyptRegion)}
          className="h-9 px-3 rounded-xl bg-cream/60 border border-border font-semibold"
        >
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            dir="ltr"
            value={bulkFee}
            onChange={(e) => setBulkFee(Number(e.target.value) || 0)}
            className="w-20 h-9 px-2.5 rounded-xl bg-cream/60 border border-border font-num font-semibold text-center"
          />
          <span className="font-num text-[11px] text-ink-muted">EGP</span>
        </div>
        <button
          type="button"
          onClick={applyBulkRegionFee}
          className="h-9 px-4 rounded-full bg-burgundy text-cream font-semibold hover:bg-burgundy-deep transition"
        >
          تطبيق
        </button>
      </div>

      {/* All Governorates */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-4">
        <div className="relative max-w-xs">
          <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث عن محافظة..."
            className="w-full h-9 pr-10 pl-3 rounded-xl bg-cream/60 border border-border text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleGovs.map((g) => (
            <div
              key={g.id}
              className="p-3 rounded-xl bg-cream/55 border border-border/80 flex items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-semibold text-ink block">{g.nameAr}</span>
                <span className="text-[10px] text-ink-muted">{g.region}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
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
                    className="w-16 h-8 px-2 rounded-lg bg-card border border-border text-center font-num font-bold text-burgundy"
                  />
                  <span className="font-num text-[10px] text-ink-muted">EGP</span>
                </div>
                <input
                  type="checkbox"
                  checked={g.active}
                  onChange={(e) => {
                    const active = e.target.checked;
                    setDraft((prev) => ({
                      ...prev,
                      governorates: prev.governorates.map((x) =>
                        x.id === g.id ? { ...x, active } : x
                      ),
                    }));
                  }}
                  title="تفعيل التوصيل"
                  className="w-4 h-4 accent-[#6B0F24]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
