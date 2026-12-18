"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { reportError } from "@/lib/monitoring";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void reportError(error, { digest: error.digest, boundary: "app/error" });
  }, [error]);

  return (
    <div className="min-h-[65vh] bg-cream flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-card border border-border p-8 text-center space-y-5">
        <p className="text-[11px] uppercase tracking-[0.26em] text-gold font-semibold">
          Riva Step
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-burgundy">
          Something Went Wrong
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
          We encountered an unexpected interruption while loading this page.
          Please try again or return to the boutique.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="h-11 px-6 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-2 hover:bg-burgundy-deep transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="h-11 px-6 rounded-full border border-border bg-cream text-ink text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center hover:border-burgundy hover:text-burgundy transition"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
