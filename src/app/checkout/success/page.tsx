"use client";

import React, { Suspense, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  PackageCheck,
  Search,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import { normalizeEgyptPhone } from "@/lib/validation";
import type { Order, OrderItem, OrderStatus, PaymentMethod } from "@/types/store";

interface TrackedOrderSummary {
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

function CheckoutSuccessInner() {
  const searchParams = useSearchParams();
  const orderId = (searchParams.get("order") || "").trim().toUpperCase();
  const { orders, settings } = useRivaStore();

  const contextOrder = orderId
    ? orders.find((o) => o.id.toUpperCase() === orderId)
    : undefined;

  const rawSessionOrder = useSyncExternalStore(
    () => () => {},
    () => {
      if (!orderId) return null;
      try {
        return sessionStorage.getItem(`riva_last_order_${orderId}`);
      } catch {
        return null;
      }
    },
    () => null
  );

  const sessionOrder = useMemo<Order | null>(() => {
    if (!rawSessionOrder || !orderId) return null;
    try {
      const parsed = JSON.parse(rawSessionOrder) as Order;
      return parsed && parsed.id?.toUpperCase() === orderId ? parsed : null;
    } catch {
      return null;
    }
  }, [rawSessionOrder, orderId]);

  const [trackedOrder, setTrackedOrder] = useState<TrackedOrderSummary | null>(
    null
  );
  const [phoneInput, setPhoneInput] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const localOrder = contextOrder ?? sessionOrder;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError("");
    const cleanPhone = normalizeEgyptPhone(phoneInput);
    if (cleanPhone.length < 8) {
      setLookupError("Please enter the mobile number used for this order.");
      return;
    }
    setLookupLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, phone: cleanPhone }),
      });
      const data = (await res.json()) as {
        found?: boolean;
        order?: TrackedOrderSummary;
        error?: string;
      };
      if (!res.ok || !data.found || !data.order) {
        setLookupError(
          data.error ||
            "No matching order found. Please verify your mobile number."
        );
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setLookupError("Unable to load order details right now. Please try again.");
    } finally {
      setLookupLoading(false);
    }
  };

  if (!orderId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-ink">Order Confirmed</h1>
        <p className="text-xs text-ink-muted">
          Track your order anytime with your order code and mobile number.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/track"
            className="px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
          >
            Track Order
          </Link>
          <Link
            href="/shop"
            className="px-6 py-3 rounded-full border border-burgundy text-burgundy text-xs uppercase tracking-wider font-semibold"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const displayTotal = localOrder?.total ?? trackedOrder?.total;
  const waMessage = encodeURIComponent(
    localOrder
      ? `Hello Riva Step, I placed order ${localOrder.id}\nName: ${localOrder.customerName}\nTotal: ${formatEGP(localOrder.total)}`
      : trackedOrder
        ? `Hello Riva Step, I placed order ${trackedOrder.id}\nName: ${trackedOrder.customerName}\nTotal: ${formatEGP(trackedOrder.total)}`
        : `Hello Riva Step, I would like to confirm order ${orderId}`
  );

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="bg-cream border-2 border-burgundy shadow-xl overflow-hidden">
        <div className="bg-burgundy text-cream p-6 text-center space-y-1">
          <CheckCircle2 className="w-9 h-9 text-gold-light mx-auto mb-1" />
          <span className="font-editorial italic text-3xl font-semibold block">
            Riva Step
          </span>
          <span className="text-[10px] tracking-[0.3em] uppercase text-gold-light block">
            {settings.taglineEn}
          </span>
        </div>

        <div className="bg-burgundy-deep text-cream text-xs font-medium text-center py-2.5 px-4 tracking-wider uppercase">
          Order Confirmed ·{" "}
          <span className="font-num font-bold">{orderId}</span>
        </div>

        <div className="p-6 space-y-4 text-xs sm:text-sm">
          {localOrder ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 bg-card border border-border">
                <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                  Recipient
                </span>
                <span className="font-semibold text-ink">
                  {localOrder.customerName}
                </span>
              </div>
              <div className="p-3.5 bg-card border border-border">
                <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                  Phone
                </span>
                <span className="font-num font-semibold text-ink">
                  {localOrder.customerPhone}
                </span>
              </div>
              <div className="sm:col-span-2 p-3.5 bg-card border border-border">
                <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                  Destination
                </span>
                <span className="font-medium text-ink font-arabic">
                  {localOrder.governorate} — {localOrder.city},{" "}
                  {localOrder.address}
                </span>
              </div>
            </div>
          ) : trackedOrder ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 bg-card border border-border">
                <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                  Recipient
                </span>
                <span className="font-semibold text-ink">
                  {trackedOrder.customerName}
                </span>
              </div>
              <div className="p-3.5 bg-card border border-border">
                <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                  Status
                </span>
                <span
                  className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border font-arabic ${ORDER_STATUS_META[trackedOrder.status].badgeClass}`}
                >
                  {ORDER_STATUS_META[trackedOrder.status].labelAr}
                </span>
              </div>
              <div className="sm:col-span-2 p-3.5 bg-card border border-border">
                <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                  Destination
                </span>
                <span className="font-medium text-ink font-arabic">
                  {trackedOrder.governorate} — {trackedOrder.city}
                </span>
              </div>
              {trackedOrder.items.length > 0 && (
                <div className="sm:col-span-2 p-3.5 bg-card border border-border space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                    Pieces
                  </span>
                  {trackedOrder.items.map((it, idx) => (
                    <div
                      key={`${it.productId}-${idx}`}
                      className="flex items-center justify-between text-xs gap-2"
                    >
                      <span className="text-ink truncate">
                        {it.nameEn}
                        {it.variantLabel ? ` (${it.variantLabel})` : ""} ×{" "}
                        <span className="font-num">{it.qty}</span>
                      </span>
                      <span className="font-num font-semibold text-burgundy shrink-0">
                        {formatEGP(it.price * it.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleLookup(e)}
              className="p-4 bg-card border border-border space-y-3"
            >
              <p className="text-xs text-ink-muted leading-relaxed">
                Opened this link on another device or refreshed the page? Enter
                your registered mobile number to view your live order summary.
              </p>
              {lookupError && (
                <p className="text-[11px] text-red-700">{lookupError}</p>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Mobile Number (e.g. 010xxxxxxxx)"
                  className="flex-1 h-10 px-3 bg-cream border border-border text-xs font-num focus:outline-none focus:border-burgundy"
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="h-10 px-4 rounded-full bg-burgundy text-cream text-[11px] uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-burgundy-deep disabled:opacity-60 transition shrink-0"
                >
                  {lookupLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>View Summary</span>
                </button>
              </div>
            </form>
          )}

          {typeof displayTotal === "number" && (
            <div className="p-4 bg-card border border-burgundy/30 flex items-center justify-between">
              <span className="font-semibold text-burgundy">Order Total</span>
              <span className="text-lg font-num font-bold text-burgundy">
                {formatEGP(displayTotal)}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/track?q=${orderId}`}
              className="flex-1 py-3.5 rounded-full bg-burgundy text-cream font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Track Order</span>
            </Link>
            <a
              href={`https://wa.me/${settings.whatsapp}?text=${waMessage}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-3.5 rounded-full border border-burgundy text-burgundy font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-burgundy hover:text-cream transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Confirm on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto p-12 text-center text-sm text-ink-muted">
          Loading order details...
        </div>
      }
    >
      <CheckoutSuccessInner />
    </Suspense>
  );
}
