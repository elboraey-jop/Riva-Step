"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUp,
  Footprints,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

type MerchTab =
  | "shop-bags"
  | "shop-shoes"
  | "hero-rail"
  | "shoes-stage"
  | "home-sections";

export function MerchandisingPanel() {
  const {
    products,
    merchandising,
    updateMerchandising,
    updateDepartmentShopOrder,
  } = useRivaStore();

  const [tab, setTab] = useState<MerchTab>("shop-bags");
  const [homeSubSection, setHomeSubSection] = useState<
    "bestSellerIds" | "newArrivalIds" | "editorsPickIds"
  >("bestSellerIds");

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const orderedBags = useMemo(
    () =>
      products
        .filter((p) => p.department === "bags")
        .sort((a, b) => a.shopOrder - b.shopOrder),
    [products]
  );

  const orderedShoes = useMemo(
    () =>
      products
        .filter((p) => p.department === "shoes")
        .sort((a, b) => a.shopOrder - b.shopOrder),
    [products]
  );

  const moveInArray = (arr: string[], from: number, to: number) => {
    if (to < 0 || to >= arr.length) return arr;
    const copy = [...arr];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    return copy;
  };

  const renderOrderedIdsEditor = (
    ids: string[],
    onUpdateIds: (next: string[]) => void,
    candidateFilter: (dept: "bags" | "shoes") => boolean
  ) => {
    const selectedProducts = ids
      .map((id) => productById.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const availableToAdd = products.filter(
      (p) => candidateFilter(p.department) && !ids.includes(p.id)
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3">
          <h3 className="text-sm font-bold text-ink">
            القطع المعروضة بالترتيب (
            <span className="font-num">{selectedProducts.length}</span>)
          </h3>
          {selectedProducts.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              لا توجد قطع مضافة بعد. اختر من القائمة المقابلة.
            </p>
          ) : (
            <div className="divide-y divide-border/70">
              {selectedProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-burgundy text-cream text-[11px] font-num font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <Image
                      src={p.images[0]}
                      alt={p.nameEn || p.nameAr}
                      width={40}
                      height={44}
                      unoptimized={
                        !p.images[0].startsWith("/") &&
                        !p.images[0].includes("res.cloudinary.com")
                      }
                      className="w-10 h-11 rounded-lg object-cover bg-studio shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {p.nameEn || p.nameAr}
                      </p>
                      <p
                        dir="ltr"
                        className="text-[11px] font-num text-burgundy font-semibold text-right"
                      >
                        {formatEGP(p.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateIds(moveInArray(ids, idx, 0))}
                      title="تثبيت في البداية"
                      className="w-7 h-7 rounded-full border border-border bg-cream/70 flex items-center justify-center text-ink hover:bg-burgundy hover:text-cream transition"
                    >
                      <ChevronsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIds(moveInArray(ids, idx, idx - 1))
                      }
                      disabled={idx === 0}
                      className="w-7 h-7 rounded-full border border-border bg-cream/70 flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIds(moveInArray(ids, idx, idx + 1))
                      }
                      disabled={idx === selectedProducts.length - 1}
                      className="w-7 h-7 rounded-full border border-border bg-cream/70 flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIds(ids.filter((x) => x !== p.id))
                      }
                      aria-label="إزالة"
                      className="w-7 h-7 rounded-full border border-border bg-cream/70 text-ink-muted hover:bg-red-600 hover:text-white hover:border-red-600 flex items-center justify-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3">
          <h3 className="text-sm font-bold text-ink">إضافة منتجات</h3>
          <div className="divide-y divide-border/70 max-h-[420px] overflow-y-auto">
            {availableToAdd.map((p) => (
              <div
                key={p.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Image
                    src={p.images[0]}
                    alt={p.nameEn || p.nameAr}
                    width={40}
                    height={44}
                    unoptimized={
                      !p.images[0].startsWith("/") &&
                      !p.images[0].includes("res.cloudinary.com")
                    }
                    className="w-10 h-11 rounded-lg object-cover bg-studio shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {p.nameEn || p.nameAr}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {p.department === "bags" ? "شنطة" : "شوز"} ·{" "}
                      <span
                        dir="ltr"
                        className="font-num font-semibold text-burgundy inline-block"
                      >
                        {formatEGP(p.price)}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateIds([...ids, p.id])}
                  className="px-3 py-1 rounded-full bg-burgundy text-cream text-[11px] font-semibold flex items-center gap-1 shrink-0 hover:bg-burgundy-deep transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>إضافة</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderDepartmentOrderList = (
    dept: "bags" | "shoes",
    list: typeof orderedBags
  ) => (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3">
      <div className="flex items-center gap-2 text-burgundy font-bold text-sm">
        {dept === "bags" ? (
          <ShoppingBag className="w-4 h-4 text-gold" />
        ) : (
          <Footprints className="w-4 h-4 text-gold" />
        )}
        <span>
          {dept === "bags"
            ? "الترتيب الافتراضي لقسم الشنط"
            : "الترتيب الافتراضي لقسم الشوزات"}
        </span>
      </div>
      <div className="divide-y divide-border/70">
        {list.map((p, idx) => (
          <div
            key={p.id}
            className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-6 h-6 rounded-full bg-burgundy text-cream text-[11px] font-num font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <Image
                src={p.images[0]}
                alt={p.nameEn || p.nameAr}
                width={40}
                height={44}
                unoptimized={
                  !p.images[0].startsWith("/") &&
                  !p.images[0].includes("res.cloudinary.com")
                }
                className="w-10 h-11 rounded-lg object-cover bg-studio shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                  {p.nameEn || p.nameAr}
                </p>
                <p
                  dir="ltr"
                  className="text-[11px] font-num text-burgundy font-semibold text-right"
                >
                  {formatEGP(p.price)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  updateDepartmentShopOrder(
                    dept,
                    moveInArray(
                      list.map((x) => x.id),
                      idx,
                      0
                    )
                  )
                }
                className="w-7 h-7 rounded-full border border-border bg-cream/70 flex items-center justify-center text-ink hover:bg-burgundy hover:text-cream transition"
                title="تثبيت في البداية"
              >
                <ChevronsUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  updateDepartmentShopOrder(
                    dept,
                    moveInArray(
                      list.map((x) => x.id),
                      idx,
                      idx - 1
                    )
                  )
                }
                className="w-7 h-7 rounded-full border border-border bg-cream/70 flex items-center justify-center disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === list.length - 1}
                onClick={() =>
                  updateDepartmentShopOrder(
                    dept,
                    moveInArray(
                      list.map((x) => x.id),
                      idx,
                      idx + 1
                    )
                  )
                }
                className="w-7 h-7 rounded-full border border-border bg-cream/70 flex items-center justify-center disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Clean Underlined Tabs */}
      <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-border pb-2.5 text-xs">
        {[
          { key: "shop-bags", label: "الشوب — شنط" },
          { key: "shop-shoes", label: "الشوب — شوزات" },
          { key: "hero-rail", label: "هيرو الشنط" },
          { key: "shoes-stage", label: "عرض الشوزات" },
          { key: "home-sections", label: "أقسام الرئيسية" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as MerchTab)}
            className={`shrink-0 pb-1 transition ${
              tab === t.key
                ? "text-burgundy font-bold border-b-2 border-burgundy"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "shop-bags" && renderDepartmentOrderList("bags", orderedBags)}
      {tab === "shop-shoes" && renderDepartmentOrderList("shoes", orderedShoes)}

      {tab === "hero-rail" &&
        renderOrderedIdsEditor(
          merchandising.heroRailProductIds,
          (next) =>
            updateMerchandising({ ...merchandising, heroRailProductIds: next }),
          (d) => d === "bags"
        )}

      {tab === "shoes-stage" &&
        renderOrderedIdsEditor(
          merchandising.shoesStageProductIds,
          (next) =>
            updateMerchandising({
              ...merchandising,
              shoesStageProductIds: next,
            }),
          (d) => d === "shoes"
        )}

      {tab === "home-sections" && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 text-xs">
            {[
              { key: "bestSellerIds", label: "الأكثر مبيعاً" },
              { key: "newArrivalIds", label: "وصل حديثاً" },
              { key: "editorsPickIds", label: "مختارات ريفا" },
            ].map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() =>
                  setHomeSubSection(
                    s.key as "bestSellerIds" | "newArrivalIds" | "editorsPickIds"
                  )
                }
                className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition ${
                  homeSubSection === s.key
                    ? "bg-burgundy text-cream border-burgundy"
                    : "bg-card text-ink-muted border-border hover:text-ink"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {renderOrderedIdsEditor(
            merchandising[homeSubSection],
            (next) =>
              updateMerchandising({
                ...merchandising,
                [homeSubSection]: next,
              }),
            () => true
          )}
        </div>
      )}
    </div>
  );
}
