"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MessageCircle, PackageCheck } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

function CheckoutSuccessInner() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order") || "";
  const { orders, settings } = useRivaStore();

  const order = orders.find((o) => o.id === orderId) ?? orders[0];

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="font-editorial text-2xl text-ink">Order Confirmed</p>
      </div>
    );
  }

  const waMessage = encodeURIComponent(
    `Hello Riva Step, I placed order ${order.id}\nName: ${order.customerName}\nTotal: ${formatEGP(order.total)}`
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
          Order Confirmed · <span className="font-num font-bold">{order.id}</span>
        </div>

        <div className="p-6 space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 bg-card border border-border">
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Recipient
              </span>
              <span className="font-semibold text-ink">{order.customerName}</span>
            </div>
            <div className="p-3.5 bg-card border border-border">
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Phone
              </span>
              <span className="font-num font-semibold text-ink">
                {order.customerPhone}
              </span>
            </div>
            <div className="sm:col-span-2 p-3.5 bg-card border border-border">
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Destination
              </span>
              <span className="font-medium text-ink font-arabic">
                {order.governorate} — {order.city}, {order.address}
              </span>
            </div>
          </div>

          <div className="p-4 bg-card border border-burgundy/30 flex items-center justify-between">
            <span className="font-semibold text-burgundy">Order Total</span>
            <span className="text-lg font-num font-bold text-burgundy">
              {formatEGP(order.total)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/track?q=${order.id}`}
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
