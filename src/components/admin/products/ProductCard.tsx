"use client";

import React from "react";
import Image from "next/image";
import { Edit3, Eye, EyeOff } from "lucide-react";
import { formatEGP } from "@/data/seed";
import type { Product } from "@/types/store";

export function ProductCard({
  product: p,
  onView,
  onToggleActive,
  onEdit,
}: {
  product: Product;
  onView: (p: Product) => void;
  onToggleActive: (id: string) => void;
  onEdit: (p: Product) => void;
}) {
  return (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => onView(p)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onView(p);
                }
              }}
              title="عرض بيانات المنتج"
              className={`p-4 rounded-2xl bg-card border transition flex flex-col justify-between gap-3 cursor-pointer hover:border-burgundy/50 ${
                p.active
                  ? "border-border"
                  : "border-border/60 opacity-65 bg-cream/40"
              }`}
            >
              <div className="flex gap-3">
                <Image
                  src={p.images[0]}
                  alt={p.nameEn || p.nameAr}
                  width={80}
                  height={96}
                  unoptimized={
                    !p.images[0].startsWith("/") &&
                    !p.images[0].includes("res.cloudinary.com")
                  }
                  className="w-20 h-24 rounded-xl object-cover bg-studio shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1 text-[11px] text-ink-muted">
                    <span>{p.department === "bags" ? "شنطة" : "شوز"}</span>
                    <span className="font-num">#{p.shopOrder}</span>
                  </div>
                  <h3 className="text-sm font-bold text-ink truncate">
                    {p.nameEn || p.nameAr}
                  </h3>
                  <div className="flex items-center gap-2 font-num text-xs">
                    <span dir="ltr" className="font-bold text-burgundy">
                      {formatEGP(p.price)}
                    </span>
                    {p.compareAtPrice && p.compareAtPrice > p.price && (
                      <span
                        dir="ltr"
                        className="text-[11px] line-through text-ink-muted"
                      >
                        {formatEGP(p.compareAtPrice)}
                      </span>
                    )}
                  </div>
                  {p.department === "shoes" && p.shoeSpecs?.sizes?.length ? (
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      {p.shoeSpecs.sizes.map((s) => (
                        <span
                          key={s.size}
                          dir="ltr"
                          title={`مقاس ${s.size}: ${s.stock} قطعة`}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-num ${
                            s.stock > 0
                              ? "bg-cream/70 border-border text-ink"
                              : "bg-cream/40 border-border/60 text-ink-muted/60"
                          }`}
                        >
                          <span className="font-semibold">{s.size}</span>
                          <span className="opacity-60">·</span>
                          <span>{s.stock}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-ink-muted font-num">
                      المخزون: {p.stock} قطعة
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-border/70">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleActive(p.id);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                    p.active
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-cream text-ink-muted border-border"
                  }`}
                >
                  {p.active ? (
                    <>
                      <Eye className="w-3 h-3" /> <span>منشور</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" /> <span>مخفي</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(p);
                    }}
                    className="px-3 py-1 rounded-full border border-border bg-cream/70 text-ink text-xs font-semibold flex items-center gap-1 hover:border-burgundy hover:text-burgundy transition"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>تعديل</span>
                  </button>
                </div>
              </div>
            </div>
  );
}
