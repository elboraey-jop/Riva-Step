"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { products, wishlist } = useRivaStore();
  const [filter, setFilter] = useState<"all" | "bags" | "shoes">("all");

  const items = useMemo(() => {
    const wishSet = new Set(wishlist);
    return products
      .filter((p) => wishSet.has(p.id) && p.active)
      .filter((p) => (filter === "all" ? true : p.department === filter));
  }, [products, wishlist, filter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col items-center text-center gap-4 pb-6 border-b border-border mb-8">
        <div>
          <p className="text-[10px] tracking-[0.24em] uppercase text-gold font-semibold">
            Saved Pieces
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Wishlist
          </h1>
        </div>

        <div className="flex items-center justify-center gap-5 text-xs tracking-[0.14em] uppercase">
          {[
            { key: "all", label: "All" },
            { key: "bags", label: "Bags" },
            { key: "shoes", label: "Shoes" },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key as "all" | "bags" | "shoes")}
              className={`pb-1 transition ${
                filter === t.key
                  ? "text-burgundy font-semibold border-b border-burgundy"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-card border border-border p-14 text-center space-y-4">
          <Heart className="w-8 h-8 text-ink-muted stroke-[1.4] mx-auto" />
          <h2 className="font-editorial text-2xl text-ink">No saved pieces yet</h2>
          <p className="text-xs text-ink-muted">
            Tap the heart icon on any handbag or shoe to save it here.
          </p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
