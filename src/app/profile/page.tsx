"use client";

import React from "react";
import Link from "next/link";
import { LogOut, Package, Search, User } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP, ORDER_STATUS_META } from "@/data/seed";
import { normalizeEgyptPhone } from "@/lib/validation";

export default function ProfilePage() {
  const { customer, logoutCustomer, orders } = useRivaStore();

  if (!customer) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-editorial text-2xl text-ink">
          Saved Checkout Details
        </h1>
        <p className="text-xs text-ink-muted">
          Save your name and mobile number on this device for faster checkout,
          or track any order directly with your order code.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="inline-block px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
          >
            Save Details
          </Link>
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full border border-burgundy text-burgundy text-xs uppercase tracking-wider font-semibold"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Track Live Order</span>
          </Link>
        </div>
      </div>
    );
  }

  const myOrders = orders.filter(
    (o) =>
      normalizeEgyptPhone(o.customerPhone) ===
      normalizeEgyptPhone(customer.phone)
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
      <div className="p-6 bg-card border border-border flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-burgundy text-cream flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-gold font-semibold">
              Saved Checkout Details (This Device)
            </p>
            <h1 className="font-editorial text-2xl font-semibold text-ink">
              {customer.name}
            </h1>
            <p className="text-xs text-ink-muted font-num">
              {customer.phone} ·{" "}
              <span className="font-arabic">{customer.governorate}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logoutCustomer}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-border text-xs font-medium text-ink-muted hover:text-burgundy"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Clear Saved Details</span>
        </button>
      </div>

      <div className="p-5 bg-blush/35 border border-burgundy/20 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink">
          Looking for an order placed on another device? Check its real-time
          status using your order code and mobile number.
        </p>
        <Link
          href="/track"
          className="px-5 py-2.5 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-1.5"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Track Live Order Status</span>
        </Link>
      </div>

      <div className="space-y-3">
        <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink flex items-center gap-2">
          <Package className="w-4 h-4 text-burgundy" />
          <span>Recent Orders on This Device ({myOrders.length})</span>
        </h2>

        {myOrders.length === 0 ? (
          <div className="p-8 bg-card border border-border text-center text-xs text-ink-muted">
            No orders saved on this device for this mobile number yet.
          </div>
        ) : (
          myOrders.map((o) => (
            <div
              key={o.id}
              className="p-4 bg-card border border-border flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-num font-bold text-burgundy text-sm">
                  {o.id}
                </p>
                <p className="text-xs text-ink-muted">
                  {o.items.length} pieces · {formatEGP(o.total)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border font-arabic ${ORDER_STATUS_META[o.status].badgeClass}`}
                >
                  {ORDER_STATUS_META[o.status].labelAr}
                </span>
                <Link
                  href={`/track?q=${o.id}`}
                  className="text-xs font-semibold text-burgundy underline"
                >
                  Track
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
