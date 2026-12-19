"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";
import type { Department, Product } from "@/types/store";

type ProductFilter = "all" | Department;

const FILTERS: Array<{ key: ProductFilter; label: string }> = [
  { key: "all", label: "الكل" },
  { key: "shoes", label: "شوز" },
  { key: "bags", label: "شنط" },
];

function productLabel(p: Product) {
  return p.nameEn?.trim() || p.nameAr?.trim() || p.sku;
}

function productImage(p: Product) {
  return p.images?.[0] || p.cutoutImage || "";
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  flipUp: boolean;
}

export function AdminProductPicker({
  value,
  onChange,
  products,
  placeholder = "اختر المنتج",
  ariaLabel = "اختيار المنتج",
}: {
  value: string;
  onChange: (next: string) => void;
  products: Product[];
  placeholder?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = products.find((p) => p.id === value);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const desiredWidth = Math.max(rect.width, 340);
    const width = Math.min(desiredWidth, window.innerWidth - 16);

    let left = rect.right - width;
    if (left < 8) left = 8;
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - width - 8);
    }

    const estimatedHeight = 392;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const flipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    setCoords({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      flipUp,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScroll = (e: Event) => {
      if (
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onResize = () => setOpen(false);

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setFilter("all");
  };

  const q = query.trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (filter !== "all" && p.department !== filter) return false;
    if (!q) return true;
    return (
      (p.nameEn || "").toLowerCase().includes(q) ||
      (p.nameAr || "").toLowerCase().includes(q) ||
      (p.sku || "").toLowerCase().includes(q)
    );
  });

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : setOpen(true))}
        className={`w-full h-10 px-2.5 rounded-xl bg-cream/60 border text-xs font-medium text-ink flex items-center justify-between gap-2 transition cursor-pointer hover:border-burgundy/50 focus:outline-none ${
          open ? "border-burgundy ring-2 ring-burgundy/10" : "border-border"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected && productImage(selected) && (
            <Image
              src={productImage(selected)}
              alt=""
              width={24}
              height={28}
              unoptimized={
                !productImage(selected).startsWith("/") &&
                !productImage(selected).includes("res.cloudinary.com")
              }
              className="w-6 h-7 rounded-md object-cover bg-studio shrink-0"
            />
          )}
          <span className="truncate">
            {selected ? productLabel(selected) : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-ink-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                ref={menuRef}
                role="listbox"
                dir="rtl"
                initial={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipUp ? 4 : -4, scale: 0.97 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  transformOrigin: coords.flipUp
                    ? "bottom center"
                    : "top center",
                }}
                className={`z-[140] rounded-2xl bg-card border border-border/90 shadow-[0_18px_40px_rgba(34,17,21,0.16)] p-2 font-arabic ${
                  coords.flipUp ? "-translate-y-full" : ""
                }`}
              >
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ابحث باسم المنتج أو الكود..."
                    className="w-full h-9 pr-9 pl-3 rounded-xl bg-cream/70 border border-border text-xs text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-burgundy"
                  />
                </div>

                <div className="flex items-center gap-1.5 pt-2">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFilter(f.key)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        filter === f.key
                          ? "bg-burgundy text-cream border-burgundy"
                          : "bg-cream text-ink-muted border-border hover:text-ink"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <span className="font-num text-[10px] text-ink-muted mr-auto">
                    {filtered.length}
                  </span>
                </div>

                <div className="mt-2 max-h-60 overflow-y-auto no-scrollbar space-y-0.5">
                  {filtered.length === 0 ? (
                    <div className="py-8 text-center space-y-1.5">
                      <Search className="w-5 h-5 text-ink-muted/50 mx-auto" />
                      <p className="text-[11px] text-ink-muted">
                        مفيش منتجات مطابقة
                      </p>
                    </div>
                  ) : (
                    filtered.map((p) => {
                      const isSelected = p.id === value;
                      const img = productImage(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onChange(p.id);
                            close();
                          }}
                          className={`w-full px-2 py-1.5 rounded-xl flex items-center gap-2.5 text-right transition cursor-pointer ${
                            isSelected
                              ? "bg-burgundy/10 text-burgundy"
                              : "text-ink hover:bg-cream"
                          }`}
                        >
                          {img ? (
                            <Image
                              src={img}
                              alt=""
                              width={32}
                              height={38}
                              unoptimized={
                                !img.startsWith("/") &&
                                !img.includes("res.cloudinary.com")
                              }
                              className="w-8 h-9 rounded-lg object-cover bg-studio shrink-0"
                            />
                          ) : (
                            <span className="w-8 h-9 rounded-lg bg-cream border border-border shrink-0" />
                          )}

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold">
                              {productLabel(p)}
                            </span>
                            <span className="block text-[10px] text-ink-muted font-num">
                              {p.department === "shoes" ? "شوز" : "شنطة"}
                              {p.sku ? ` · ${p.sku}` : ""}
                            </span>
                          </span>

                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-burgundy shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
