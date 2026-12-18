import React from "react";

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-6">
      <div className="text-center">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
          Privacy
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-burgundy mt-1">
          Privacy Policy
        </h1>
      </div>
      <div className="p-6 bg-card border border-border space-y-4 text-xs sm:text-sm text-ink-muted leading-relaxed">
        <p>
          Riva Step respects your privacy. Personal details (name, phone number, and delivery address) are used solely to fulfill and deliver your orders across Egypt.
        </p>
        <p>
          We never sell or share client information with third-party advertisers.
        </p>
      </div>
    </div>
  );
}
