"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Package, Search, Truck } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";

const TRACK_STEPS = [
  "New",
  "Confirmed",
  "Preparing",
  "In Transit",
  "Delivered",
];

function TrackInner() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "RV-1041";
  const [query, setQuery] = useState(initialQuery);
  const { findOrders } = useRivaStore();

  const matches = findOrders(query);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
          Order Tracking
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-ink">
          Track Your Parcel
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted">
          Enter your order code (e.g. RV-1041) or registered phone number.
        </p>
      </div>

      <div className="max-w-md mx-auto relative">
        <Search className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="RV-1041 or 010..."
          className="w-full h-11 pl-11 pr-4 rounded-full bg-card border border-border text-sm focus:outline-none focus:border-burgundy"
        />
      </div>

      <div className="space-y-6">
        {matches.length === 0 ? (
          <div className="bg-card border border-border p-10 text-center text-xs text-ink-muted">
            No matching orders found. Check your order code or mobile number.
          </div>
        ) : (
          matches.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            return (
              <div
                key={order.id}
                className="bg-card border border-border p-6 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                      Order Code
                    </span>
                    <h2 className="text-lg font-num font-bold text-burgundy">
                      {order.id}
                    </h2>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border font-arabic ${meta.badgeClass}`}
                  >
                    {meta.labelAr}
                  </span>
                </div>

                {order.status !== "cancelled" && (
                  <div className="grid grid-cols-5 gap-2">
                    {TRACK_STEPS.map((label, idx) => {
                      const done = idx <= meta.stepIndex;
                      return (
                        <div
                          key={label}
                          className="flex flex-col items-center text-center"
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border ${
                              done
                                ? "bg-burgundy text-cream border-burgundy"
                                : "bg-cream text-ink-muted border-border"
                            }`}
                          >
                            {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[10px] mt-1.5 font-medium ${
                              done ? "text-burgundy" : "text-ink-muted"
                            }`}
                          >
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-cream p-4 border border-border/70">
                  <div>
                    <span className="text-ink-muted block text-[10px] uppercase">
                      Recipient
                    </span>
                    <span className="font-semibold text-ink font-arabic">
                      {order.customerName}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[10px] uppercase">
                      Destination
                    </span>
                    <span className="font-semibold text-ink font-arabic">
                      {order.governorate} — {order.city}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[10px] uppercase">
                      Total
                    </span>
                    <span className="font-num font-bold text-burgundy">
                      {formatEGP(order.total)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-ink flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-burgundy" />
                    <span>Pieces</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {order.items.map((it, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 p-2.5 bg-cream/60 border border-border/60"
                      >
                        <img
                          src={it.image}
                          alt={it.nameEn}
                          className="w-12 h-14 object-cover bg-studio"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ink truncate">
                            {it.nameEn}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {it.variantLabel ? `${it.variantLabel} · ` : ""}Qty: {it.qty}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-ink-muted pt-3 border-t border-border/70">
                  <Truck className="w-3.5 h-3.5 text-burgundy" />
                  <span>Estimated delivery: 2–4 business days across Egypt</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto p-12 text-center text-sm text-ink-muted">
          Loading...
        </div>
      }
    >
      <TrackInner />
    </Suspense>
  );
}
