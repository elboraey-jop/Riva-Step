"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, User } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { StorefrontSelect } from "@/components/StorefrontSelect";
import { getGovernorateEnFromAr } from "@/lib/locations";
import { isValidEgyptPhone, normalizeEgyptPhone } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const { loginCustomer, shipping } = useRivaStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gov, setGov] = useState(shipping.governorates[0]?.nameAr || "القاهرة");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanPhone = normalizeEgyptPhone(phone);
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!isValidEgyptPhone(cleanPhone)) {
      setError(
        "Please enter a valid Egyptian mobile number (e.g. 010xxxxxxxx)."
      );
      return;
    }
    loginCustomer(name.trim(), cleanPhone, gov);
    router.push("/profile");
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20 space-y-4">
      <div className="bg-card border border-border p-7 sm:p-9 space-y-5">
        <div className="text-center space-y-1.5">
          <User className="w-7 h-7 text-burgundy stroke-[1.5] mx-auto" />
          <h1 className="font-editorial text-3xl font-semibold text-ink">
            Saved Checkout Details
          </h1>
          <p className="text-xs text-ink-muted leading-relaxed">
            Stored locally on this device only to pre-fill your name and mobile
            number for faster guest checkout.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-ink block mb-1">
              Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Salma Tarek"
              className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-ink block mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010xxxxxxxx"
              className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num focus:outline-none focus:border-burgundy"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-ink block mb-1">
              Governorate
            </label>
            <StorefrontSelect
              ariaLabel="Governorate"
              value={gov}
              searchPlaceholder="Search governorate..."
              onChange={setGov}
              options={shipping.governorates.map((g) => ({
                value: g.nameAr,
                label: `${getGovernorateEnFromAr(g.nameAr)} — ${g.nameAr}`,
                searchTerms: `${getGovernorateEnFromAr(g.nameAr)} ${g.nameAr}`,
              }))}
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold hover:bg-burgundy-deep transition"
          >
            Save Details
          </button>
        </form>

        <div className="pt-3 border-t border-border text-center">
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy hover:underline"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Track Live Order Status</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
