"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Search, X } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { getProductHref } from "@/lib/slug";

export function QuickSearchModal() {
  const { searchOpen, setSearchOpen, products } = useRivaStore();
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState<"all" | "bags" | "shoes">("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter((p) => (dept === "all" ? true : p.department === dept))
      .filter((p) => {
        if (!q) return true;
        return (
          p.nameEn.toLowerCase().includes(q) ||
          p.nameAr.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [products, query, dept]);

  return (
    <AnimatePresence>
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-20">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative z-10 w-full max-w-xl bg-cream border border-border shadow-2xl overflow-hidden"
          >
            <div className="p-4 border-b border-border flex items-center gap-3 bg-card">
              <Search className="w-4 h-4 text-burgundy shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bags, Samba, New Balance..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2.5 bg-cream border-b border-border flex items-center gap-4">
              {[
                { key: "all", label: "All" },
                { key: "bags", label: "Bags" },
                { key: "shoes", label: "Shoes" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setDept(t.key as "all" | "bags" | "shoes")}
                  className={`text-xs tracking-[0.12em] uppercase transition ${
                    dept === t.key
                      ? "text-burgundy font-semibold underline underline-offset-4"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="max-h-[58vh] overflow-y-auto divide-y divide-border/60">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-muted">
                  No matching pieces found.
                </div>
              ) : (
                results.map((item) => (
                  <Link
                    key={item.id}
                    href={getProductHref(item)}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between gap-3 p-3.5 hover:bg-card transition group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative w-12 h-14 bg-studio overflow-hidden shrink-0">
                        <Image
                          src={item.images[0]}
                          alt={item.nameEn}
                          fill
                          sizes="48px"
                          unoptimized={
                            !item.images[0].startsWith("/") &&
                            !item.images[0].includes("res.cloudinary.com")
                          }
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                          {item.department === "bags" ? "Handbag" : "Footwear"} · {item.brand}
                        </p>
                        <h4 className="text-sm font-medium text-ink truncate group-hover:text-burgundy transition">
                          {item.nameEn}
                        </h4>
                        <div className="mt-0.5 flex items-center gap-2 font-num">
                          <span className="text-xs text-burgundy font-semibold">
                            {formatEGP(item.price)}
                          </span>
                          {item.compareAtPrice &&
                            item.compareAtPrice > item.price && (
                              <>
                                <span className="text-[11px] line-through text-ink-muted">
                                  {formatEGP(item.compareAtPrice)}
                                </span>
                                <span className="text-[10px] font-semibold text-burgundy bg-burgundy/10 px-1.5 py-0.5">
                                  -
                                  {Math.round(
                                    ((item.compareAtPrice - item.price) /
                                      item.compareAtPrice) *
                                      100
                                  )}
                                  %
                                </span>
                              </>
                            )}
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-burgundy shrink-0" />
                  </Link>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
