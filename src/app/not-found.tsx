import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[65vh] bg-cream flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center space-y-5">
        <p className="text-[11px] uppercase tracking-[0.28em] text-gold font-semibold">
          Error 404
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-burgundy">
          Page Not Found
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
          The piece or page you are looking for may have moved or is no longer
          available in the boutique.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/shop"
            className="h-11 px-7 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center hover:bg-burgundy-deep transition"
          >
            Explore Boutique
          </Link>
          <Link
            href="/"
            className="h-11 px-6 rounded-full border border-border bg-card text-ink text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
