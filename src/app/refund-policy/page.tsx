import React from "react";

export default function RefundPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-6">
      <div className="text-center">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
          Client Care
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-burgundy mt-1">
          Returns &amp; Exchange Policy
        </h1>
      </div>
      <div className="p-6 bg-card border border-border space-y-4 text-xs sm:text-sm text-ink-muted leading-relaxed">
        <p>
          <strong className="text-ink">1. Inspect Before Payment:</strong> You may inspect your handbag or footwear thoroughly with the courier before completing payment.
        </p>
        <p>
          <strong className="text-ink">2. 14-Day Exchange:</strong> Size or model exchanges are accepted within 14 days of delivery, provided the piece is unworn and in its original packaging.
        </p>
        <p>
          <strong className="text-ink">3. Quick Assistance:</strong> Message us directly on WhatsApp with your order code to arrange a courier swap.
        </p>
      </div>
    </div>
  );
}
