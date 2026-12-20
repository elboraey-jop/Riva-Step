"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { ProductCard } from "@/components/ProductCard";

type CollectionTab = "best" | "new" | "picks";
type DeptFilter = "all" | "bags" | "shoes";

export function BurgundyShowcaseBand() {
  const { products, merchandising } = useRivaStore();
  const [tab, setTab] = useState<CollectionTab>("best");
  const [dept, setDept] = useState<DeptFilter>("all");
  const rowRef = useRef<HTMLDivElement>(null);

  const scrollRow = (direction: "prev" | "next") => {
    const el = rowRef.current;
    if (!el) return;
    const step = el.clientWidth;
    el.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (rowRef.current) {
      rowRef.current.scrollLeft = 0;
    }
  }, [tab, dept]);

  const displayed = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const ids =
      tab === "best"
        ? merchandising.bestSellerIds
        : tab === "new"
          ? merchandising.newArrivalIds
          : merchandising.editorsPickIds;

    const curated = ids
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.active));

    const extras = products.filter(
      (p) => p.active && !curated.some((f) => f.id === p.id)
    );

    const ordered = [...curated, ...extras];

    if (dept === "all") {
      const bags = ordered.filter((p) => p.department === "bags");
      const shoes = ordered.filter((p) => p.department === "shoes");
      const interleaved: typeof ordered = [];
      const maxLen = Math.max(bags.length, shoes.length);
      for (let i = 0; i < maxLen && interleaved.length < 8; i++) {
        if (i < bags.length) interleaved.push(bags[i]);
        if (interleaved.length >= 8) break;
        if (i < shoes.length) interleaved.push(shoes[i]);
      }
      return interleaved;
    }

    return ordered.filter((p) => p.department === dept).slice(0, 8);
  }, [products, merchandising, tab, dept]);

  return (
    <section className="w-full bg-burgundy text-cream py-10 sm:py-16 overflow-x-clip">
      <div className="max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-8">
        {/* Centered Header & Clean Underlined Tabs */}
        <div className="flex flex-col items-center text-center gap-3.5 pb-5 border-b border-cream/15 mb-6 sm:mb-8">
          <div className="flex items-center justify-center flex-wrap gap-5 sm:gap-8">
            {[
              { key: "best", label: "Bestsellers" },
              { key: "new", label: "New Arrivals" },
              { key: "picks", label: "Curated" },
            ].map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key as CollectionTab)}
                  className={`shrink-0 font-editorial text-xl sm:text-3xl transition-colors pb-1 ${
                    active
                      ? "text-cream font-semibold border-b border-gold-light"
                      : "text-cream/55 hover:text-cream"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-6 text-[11px] tracking-[0.16em] uppercase">
            {[
              { key: "all", label: "All" },
              { key: "bags", label: "Bags" },
              { key: "shoes", label: "Shoes" },
            ].map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setDept(d.key as DeptFilter)}
                className={`transition ${
                  dept === d.key
                    ? "text-gold-light font-semibold underline underline-offset-4"
                    : "text-cream/60 hover:text-cream"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Horizontal Swipeable LazyRow on Mobile & Desktop */}
        <div className="relative group/row">
          <button
            type="button"
            onClick={() => scrollRow("prev")}
            aria-label="Previous products"
            className="hidden lg:flex absolute -left-4 top-[38%] -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-cream/95 text-burgundy border border-gold-light/40 shadow-lg items-center justify-center opacity-0 group-hover/row:opacity-100 focus:opacity-100 transition hover:bg-gold-light hover:text-burgundy"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            ref={rowRef}
            className="flex gap-3.5 lg:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0 pb-1 scroll-smooth"
          >
            {displayed.map((product) => (
              <div
                key={product.id}
                className="snap-start shrink-0 w-[58vw] max-w-[230px] sm:w-[38vw] sm:max-w-[250px] lg:w-[calc((100%-60px)/4)] lg:max-w-none"
              >
                <ProductCard product={product} darkSurface />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollRow("next")}
            aria-label="Next products"
            className="hidden lg:flex absolute -right-4 top-[38%] -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-cream/95 text-burgundy border border-gold-light/40 shadow-lg items-center justify-center opacity-0 group-hover/row:opacity-100 focus:opacity-100 transition hover:bg-gold-light hover:text-burgundy"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-7 sm:mt-9 flex justify-center">
          <Link
            href={
              dept === "bags"
                ? "/shop/bags"
                : dept === "shoes"
                  ? "/shop/shoes"
                  : "/shop"
            }
            className="inline-flex items-center gap-2 text-[11px] sm:text-xs tracking-[0.16em] uppercase font-semibold text-gold-light hover:text-cream transition"
          >
            <span>Explore Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
