"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { loginCustomer, shipping } = useRivaStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gov, setGov] = useState(shipping.governorates[0]?.nameAr || "القاهرة");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    loginCustomer(name.trim(), phone.trim(), gov);
    router.push("/profile");
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-card border border-border p-7 sm:p-9 space-y-5">
        <div className="text-center space-y-1.5">
          <User className="w-7 h-7 text-burgundy stroke-[1.5] mx-auto" />
          <h1 className="font-editorial text-3xl font-semibold text-ink">
            Client Sign In
          </h1>
          <p className="text-xs text-ink-muted">
            Save your details for faster checkout and order tracking.
          </p>
        </div>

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
              placeholder="01xxxxxxxxx"
              className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num focus:outline-none focus:border-burgundy"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-ink block mb-1">
              Governorate
            </label>
            <select
              value={gov}
              onChange={(e) => setGov(e.target.value)}
              className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-arabic focus:outline-none focus:border-burgundy"
            >
              {shipping.governorates.map((g) => (
                <option key={g.id} value={g.nameAr}>
                  {g.nameAr}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold hover:bg-burgundy-deep transition"
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}
