"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Check, Loader2, Package, Search, Truck } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import { normalizeEgyptPhone } from "@/lib/validation";
import type { OrderItem, OrderStatus, PaymentMethod } from "@/types/store";

const TRACK_STEPS = [
  "New",
  "Confirmed",
  "Preparing",
  "In Transit",
  "Delivered",
];

const STATUS_LABELS_EN: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  preparing: "Preparing",
  shipping: "In Transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

interface TrackedOrder {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  governorate: string;
  city: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  items: OrderItem[];
}

function TrackInner() {
  const searchParams = useSearchParams();
  const { orders, customer } = useRivaStore();

  const [orderId, setOrderId] = useState(searchParams.get("q") || "");
  const [phone, setPhone] = useState(customer?.phone || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [searched, setSearched] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);

    const cleanId = orderId.trim().toUpperCase();
    const cleanPhone = normalizeEgyptPhone(phone);

    if (!cleanId || cleanPhone.length < 8) {
      setError(
        "Please enter both your order code and registered mobile number."
      );
      return;
    }

    setLoading(true);
    setSearched(true);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: cleanId, phone: cleanPhone }),
      });

      const data = (await res.json()) as {
        found?: boolean;
        mode?: string;
        order?: TrackedOrder;
        error?: string;
      };

      if (res.ok && data.found && data.order) {
        setResult(data.order);
        return;
      }

      if (res.ok && data.mode === "local_fallback") {
        const local = orders.find(
          (o) =>
            o.id.toUpperCase() === cleanId &&
            normalizeEgyptPhone(o.customerPhone) === cleanPhone
        );
        if (local) {
          setResult({
            id: local.id,
            createdAt: local.createdAt,
            status: local.status,
            customerName: local.customerName.split(" ")[0] || local.customerName,
            governorate: local.governorate,
            city: local.city,
            paymentMethod: local.paymentMethod,
            subtotal: local.subtotal,
            discountAmount: local.discountAmount,
            shippingFee: local.shippingFee,
            total: local.total,
            items: local.items,
          });
        } else {
          setError(
            "No matching order found. Please verify your order code and mobile number."
          );
        }
        return;
      }

      setError(
        data.error ||
          "No matching order found. Please verify your order code and mobile number."
      );
    } catch {
      setError("Unable to look up your order right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
          Order Tracking
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-ink">
          Track Your Parcel
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted">
          Enter your order code and registered mobile number to check live
          status securely.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleTrack(e)}
        className="bg-card border border-border p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-medium text-ink block mb-1.5">
              Order Code *
            </label>
            <input
              type="text"
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="RV-XXXXXX"
              className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num uppercase focus:outline-none focus:border-burgundy"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-ink block mb-1.5">
              Mobile Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01023456789"
              className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num focus:outline-none focus:border-burgundy"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto h-11 px-8 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2 hover:bg-burgundy-deep disabled:opacity-60 transition"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>{loading ? "Checking..." : "Track Order"}</span>
        </button>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
      </form>

      {result ? (
        <div className="bg-card border border-border p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Order Code
              </span>
              <h2 className="text-lg font-num font-bold text-burgundy">
                {result.id}
              </h2>
            </div>
            <span
              className={`px-3.5 py-1 rounded-full text-[11px] font-semibold border uppercase tracking-wider ${ORDER_STATUS_META[result.status].badgeClass}`}
            >
              {STATUS_LABELS_EN[result.status]}
            </span>
          </div>

          {result.status !== "cancelled" && (
            <div className="grid grid-cols-5 gap-2">
              {TRACK_STEPS.map((label, idx) => {
                const done = idx <= ORDER_STATUS_META[result.status].stepIndex;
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
                {result.customerName}
              </span>
            </div>
            <div>
              <span className="text-ink-muted block text-[10px] uppercase">
                Destination
              </span>
              <span className="font-semibold text-ink font-arabic">
                {result.governorate} — {result.city}
              </span>
            </div>
            <div>
              <span className="text-ink-muted block text-[10px] uppercase">
                Total
              </span>
              <span className="font-num font-bold text-burgundy">
                {formatEGP(result.total)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs uppercase tracking-wider font-semibold text-ink flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-burgundy" />
              <span>Pieces</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {result.items.map((it, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-2.5 bg-cream/60 border border-border/60"
                >
                  <Image
                    src={it.image}
                    alt={it.nameEn}
                    width={48}
                    height={56}
                    unoptimized={
                      !it.image.startsWith("/") &&
                      !it.image.includes("res.cloudinary.com")
                    }
                    className="w-12 h-14 object-cover bg-studio shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink truncate">
                      {it.nameEn}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {it.variantLabel ? `${it.variantLabel} · ` : ""}Qty:{" "}
                      {it.qty}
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
      ) : (
        searched &&
        !loading &&
        !error && (
          <div className="bg-card border border-border p-10 text-center text-xs text-ink-muted">
            No matching order found.
          </div>
        )
      )}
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
