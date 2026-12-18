import React from "react";

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-6">
      <div className="text-center">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
          Legal
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-burgundy mt-1">
          Terms of Service
        </h1>
      </div>
      <div className="p-6 bg-card border border-border space-y-4 text-xs sm:text-sm text-ink-muted leading-relaxed">
        <p>
          1. All listed prices are in Egyptian Pounds (EGP). Governorate delivery fees apply unless the order qualifies for complimentary shipping.
        </p>
        <p>
          2. Standard delivery takes 2–4 business days across Egypt.
        </p>
        <p>
          3. Orders may be confirmed via phone or WhatsApp prior to courier dispatch.
        </p>
      </div>
    </div>
  );
}
