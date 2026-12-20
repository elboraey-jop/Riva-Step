"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { ProductCard } from "@/components/ProductCard";
import type { Department, Product } from "@/types/store";

interface ShopCatalogClientProps {
  initialDepartment?: "all" | Department;
}

type SortOption = "default" | "price-asc" | "price-desc" | "newest";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "default", label: "Curated Order" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

const getShoeAvailability = (product: Product) => {
  const sizes = product.shoeSpecs?.sizes ?? [];
  let availableSizes = 0;
  let totalStock = 0;
  for (const s of sizes) {
    if (s.stock > 0) {
      availableSizes += 1;
      totalStock += s.stock;
    }
  }
  if (sizes.length === 0 && product.stock > 0) {
    totalStock = product.stock;
  }
  return { availableSizes, totalStock };
};

export function ShopCatalogClient({
  initialDepartment = "all",
}: ShopCatalogClientProps) {
  const { products } = useRivaStore();

  const [dept, setDept] = useState<"all" | Department>(initialDepartment);
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [sizeFilter, setSizeFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [sortOpen, setSortOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const shoeBrands = useMemo(() => {
    const set = new Set(
      products
        .filter((p) => p.active && p.department === "shoes")
        .map((p) => p.brand)
    );
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.active);

    if (dept !== "all") {
      list = list.filter((p) => p.department === dept);
    }

    if (dept === "shoes" && brandFilter !== "all") {
      list = list.filter((p) => p.brand === brandFilter);
    }

    if (dept === "shoes" && sizeFilter !== null) {
      list = list.filter((p) =>
        p.shoeSpecs?.sizes.some((s) => s.size === sizeFilter && s.stock > 0)
      );
    }

    const sorted = [...list];
    if (sortBy === "default") {
      sorted.sort((a, b) => {
        if (a.department !== b.department) {
          return a.department === "bags" ? -1 : 1;
        }
        if (a.department === "shoes") {
          const avA = getShoeAvailability(a);
          const avB = getShoeAvailability(b);
          if (avA.availableSizes !== avB.availableSizes) {
            return avB.availableSizes - avA.availableSizes;
          }
          if (avA.totalStock !== avB.totalStock) {
            return avB.totalStock - avA.totalStock;
          }
        }
        return a.shopOrder - b.shopOrder;
      });
    } else if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return sorted;
  }, [products, dept, brandFilter, sizeFilter, sortBy]);

  const resetFilters = () => {
    setBrandFilter("all");
    setSizeFilter(null);
    setSortBy("default");
  };

  const activeSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? "Curated Order";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* Minimal Editorial Header */}
      <div className="pb-6 border-b border-border flex flex-col items-center text-center gap-4 mb-6">
        <div>
          <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
            {dept === "bags"
              ? "Handbags Atelier"
              : dept === "shoes"
                ? "Women's Footwear"
                : "Full Collection"}
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-ink mt-1">
            {dept === "bags"
              ? "Handbags"
              : dept === "shoes"
                ? "Footwear"
                : "All Pieces"}
          </h1>
        </div>

        <div className="flex items-center justify-center gap-6 text-xs tracking-[0.14em] uppercase">
          {[
            { key: "all", label: "All" },
            { key: "bags", label: "Bags" },
            { key: "shoes", label: "Shoes" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setDept(tab.key as "all" | Department);
                setBrandFilter("all");
                setSizeFilter(null);
              }}
              className={`pb-1 transition ${
                dept === tab.key
                  ? "text-burgundy font-semibold border-b border-burgundy"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter & Custom Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          {dept === "shoes" && (
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden h-9 px-3.5 border border-border bg-card text-xs font-medium text-ink flex items-center gap-1.5 hover:border-burgundy/60 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-burgundy" />
              <span>Filter</span>
            </button>
          )}

          <span className="text-xs text-ink-muted font-num">
            {filteredProducts.length} pieces
          </span>
        </div>

        {/* Custom Luxury Sort Dropdown (Desktop Popover + Mobile Sheet) */}
        <div ref={sortRef} className="relative">
          <button
            type="button"
            onClick={() => setSortOpen((o) => !o)}
            aria-expanded={sortOpen}
            aria-haspopup="listbox"
            className={`h-9 px-3.5 bg-card border text-xs font-medium text-ink flex items-center gap-2 transition ${
              sortOpen
                ? "border-burgundy text-burgundy"
                : "border-border hover:border-burgundy/60"
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-burgundy" />
            <span>{activeSortLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-200 ${
                sortOpen ? "rotate-180 text-burgundy" : ""
              }`}
            />
          </button>

          {/* Desktop Custom Popover */}
          <AnimatePresence>
            {sortOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                role="listbox"
                className="hidden sm:block absolute right-0 mt-1.5 w-52 bg-cream border border-border shadow-[0_16px_36px_rgba(34,17,21,0.12)] py-1.5 z-30"
              >
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setSortBy(opt.value);
                        setSortOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between transition ${
                        active
                          ? "bg-blush/60 text-burgundy font-semibold"
                          : "text-ink hover:bg-card"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-burgundy" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile Custom Sort Bottom Sheet */}
      <AnimatePresence>
        {sortOpen && (
          <div className="fixed inset-0 z-50 sm:hidden flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSortOpen(false)}
              className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 w-full bg-cream rounded-t-2xl border-t border-border p-5 pb-7 space-y-3"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <span className="text-xs uppercase tracking-[0.18em] font-semibold text-ink">
                  Sort By
                </span>
                <button
                  type="button"
                  onClick={() => setSortOpen(false)}
                  aria-label="Close sort"
                  className="w-8 h-8 flex items-center justify-center text-ink-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-border/70">
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.value);
                        setSortOpen(false);
                      }}
                      className={`w-full py-3.5 text-left text-sm flex items-center justify-between transition ${
                        active
                          ? "text-burgundy font-semibold"
                          : "text-ink"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-4 h-4 text-burgundy" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Filters (Shoes) */}
        {dept === "shoes" && (
          <aside className="hidden lg:block lg:col-span-3 space-y-6 sticky top-24">
            <div className="pb-4 border-b border-border flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink">
                Refine
              </h3>
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] text-burgundy hover:underline"
              >
                Reset
              </button>
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider text-ink-muted block mb-2.5">
                Brand
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setBrandFilter("all")}
                  className={`px-3 py-1 rounded-full text-xs border ${
                    brandFilter === "all"
                      ? "bg-burgundy text-cream border-burgundy"
                      : "bg-card text-ink border-border"
                  }`}
                >
                  All
                </button>
                {shoeBrands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBrandFilter(b)}
                    className={`px-3 py-1 rounded-full text-xs border ${
                      brandFilter === b
                        ? "bg-burgundy text-cream border-burgundy"
                        : "bg-card text-ink border-border"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider text-ink-muted block mb-2.5">
                EU Size
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[36, 37, 38, 39, 40, 41].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      setSizeFilter((prev) => (prev === sz ? null : sz))
                    }
                    className={`py-2 text-xs font-num font-semibold border transition ${
                      sizeFilter === sz
                        ? "bg-burgundy text-cream border-burgundy"
                        : "bg-card text-ink border-border hover:border-burgundy"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* Clean Product Grid */}
        <div className={dept === "shoes" ? "lg:col-span-9" : "lg:col-span-12"}>
          {filteredProducts.length === 0 ? (
            <div className="border border-border bg-card p-12 text-center space-y-3">
              <p className="text-sm font-medium text-ink">
                No pieces match your current filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-full bg-burgundy text-cream text-xs font-semibold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div
              className={`grid grid-cols-2 ${
                dept === "shoes"
                  ? "sm:grid-cols-3 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9"
                  : "sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9"
              }`}
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer (Shoes) */}
      <AnimatePresence>
        {mobileFilterOpen && dept === "shoes" && (
          <div className="fixed inset-0 z-50 lg:hidden flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 w-full bg-cream rounded-t-2xl border-t border-border p-5 space-y-5 max-h-[82vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h3 className="text-sm uppercase tracking-wider font-semibold text-ink">
                  Filter Footwear
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="w-8 h-8 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <span className="text-xs font-semibold text-ink block mb-2">
                  Brand
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBrandFilter("all")}
                    className={`px-3 py-1.5 rounded-full text-xs border ${
                      brandFilter === "all"
                        ? "bg-burgundy text-cream border-burgundy"
                        : "bg-card text-ink border-border"
                    }`}
                  >
                    All
                  </button>
                  {shoeBrands.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBrandFilter(b)}
                      className={`px-3 py-1.5 rounded-full text-xs border ${
                        brandFilter === b
                          ? "bg-burgundy text-cream border-burgundy"
                          : "bg-card text-ink border-border"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-ink block mb-2">
                  EU Size
                </span>
                <div className="grid grid-cols-6 gap-1.5">
                  {[36, 37, 38, 39, 40, 41].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setSizeFilter((prev) => (prev === sz ? null : sz))
                      }
                      className={`py-2 text-xs font-num font-semibold border ${
                        sizeFilter === sz
                          ? "bg-burgundy text-cream border-burgundy"
                          : "bg-card text-ink border-border"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="flex-1 py-3 rounded-full border border-border text-xs font-semibold"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 py-3 rounded-full bg-burgundy text-cream text-xs font-semibold"
                >
                  Show ({filteredProducts.length})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
