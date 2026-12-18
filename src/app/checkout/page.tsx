"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, ShieldCheck, Truck } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import type { PaymentMethod } from "@/types/store";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    subtotal,
    discountAmount,
    shipping,
    settings,
    customer,
    calculateShipping,
    placeOrder,
    showToast,
  } = useRivaStore();

  const activeGovs = shipping.governorates.filter((g) => g.active);

  const [customerName, setCustomerName] = useState(customer?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? "");
  const [altPhone, setAltPhone] = useState("");
  const [governorate, setGovernorate] = useState(
    customer?.governorate || activeGovs[0]?.nameAr || "القاهرة"
  );
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [error, setError] = useState("");

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = calculateShipping(governorate, afterDiscount);
  const total = afterDiscount + shippingFee;

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    showToast(`Copied ${label}: ${val}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !city.trim() || !address.trim()) {
      setError("Please complete name, phone, area, and full delivery address.");
      return;
    }
    const order = placeOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      altPhone: altPhone.trim() || undefined,
      governorate,
      city: city.trim(),
      address: address.trim(),
      notes: notes.trim() || undefined,
      paymentMethod,
      source: "website",
    });
    router.push(`/checkout/success?order=${order.id}`);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-editorial text-2xl text-ink">Your bag is empty</h1>
        <Link
          href="/shop"
          className="inline-block px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="mb-8 text-center">
        <p className="text-[10px] tracking-[0.24em] uppercase text-gold font-semibold">
          Riva Step Checkout
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink mt-1">
          Shipping &amp; Payment
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 bg-card border border-border space-y-4">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink">
              Recipient Details
            </h2>
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Salma Ahmed"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink block mb-1.5">
                  Mobile / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5">
                  Governorate *
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-arabic focus:outline-none focus:border-burgundy"
                >
                  {activeGovs.map((g) => (
                    <option key={g.id} value={g.nameAr}>
                      {g.nameAr} — {formatEGP(g.fee)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-ink block mb-1.5">
                  City / Area *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Nasr City / Smouha"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink block mb-1.5">
                Street Address *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, building, floor, landmark"
                className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5">
                  Alternate Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num focus:outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5">
                  Delivery Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred call hours"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>
          </div>

          {/* Payment */}
          <div className="p-6 bg-card border border-border space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink">
              Payment Method
            </h2>

            {settings.codEnabled && (
              <label
                className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                  paymentMethod === "cod"
                    ? "border-burgundy bg-blush/40"
                    : "border-border bg-cream"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 accent-[#6B0F24]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-ink text-sm block">
                    Cash on Delivery (Inspect First)
                  </span>
                  <span className="text-ink-muted">
                    Check material &amp; sizing with the courier before paying.
                  </span>
                </div>
              </label>
            )}

            {settings.instapayEnabled && (
              <label
                className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                  paymentMethod === "instapay"
                    ? "border-burgundy bg-blush/40"
                    : "border-border bg-cream"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "instapay"}
                  onChange={() => setPaymentMethod("instapay")}
                  className="mt-1 accent-[#6B0F24]"
                />
                <div className="flex-1 text-xs space-y-1.5">
                  <span className="font-semibold text-ink text-sm block">
                    InstaPay Transfer
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 bg-card border border-border font-num font-bold text-burgundy">
                      {settings.instapayAccount}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(settings.instapayAccount, "InstaPay")
                      }
                      className="inline-flex items-center gap-1 text-burgundy font-semibold hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <p className="text-ink-muted">{settings.instapayName}</p>
                </div>
              </label>
            )}

            {settings.walletEnabled && (
              <label
                className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                  paymentMethod === "wallet"
                    ? "border-burgundy bg-blush/40"
                    : "border-border bg-cream"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "wallet"}
                  onChange={() => setPaymentMethod("wallet")}
                  className="mt-1 accent-[#6B0F24]"
                />
                <div className="flex-1 text-xs space-y-1.5">
                  <span className="font-semibold text-ink text-sm block">
                    Mobile Wallet ({settings.walletProvider})
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 bg-card border border-border font-num font-bold text-burgundy">
                      {settings.walletNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(settings.walletNumber, "Wallet Number")
                      }
                      className="inline-flex items-center gap-1 text-burgundy font-semibold hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              </label>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 p-6 bg-card border border-border space-y-4 sticky top-24">
          <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink">
            Order Summary
          </h2>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantLabel}`}
                className="flex items-center gap-3 pb-2.5 border-b border-border/60"
              >
                <img
                  src={item.image}
                  alt={item.nameEn}
                  className="w-12 h-14 object-cover bg-studio shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-ink truncate">
                    {item.nameEn}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {item.variantLabel ? `${item.variantLabel} × ` : "Qty: "}
                    <span className="font-num">{item.qty}</span>
                  </p>
                </div>
                <span className="text-xs font-num font-semibold text-burgundy">
                  {formatEGP(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-2">
            <div className="flex justify-between text-ink-muted">
              <span>Subtotal</span>
              <span className="font-num font-semibold text-ink">
                {formatEGP(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount</span>
                <span className="font-num">-{formatEGP(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>Shipping ({governorate})</span>
              <span className="font-num font-semibold text-ink">
                {shippingFee === 0 ? "Complimentary" : formatEGP(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-ink pt-3 border-t border-border">
              <span>Total</span>
              <span className="font-num text-burgundy">{formatEGP(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-2 hover:bg-burgundy-deep transition"
          >
            <Check className="w-4 h-4" />
            <span>Place Order</span>
          </button>

          <div className="flex items-center justify-center gap-4 text-[11px] text-ink-muted pt-1">
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-burgundy" /> 2–4 Days
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-burgundy" /> Inspect First
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
