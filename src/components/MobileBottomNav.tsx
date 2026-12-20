"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Footprints, Heart, Home, ShoppingBag, Briefcase } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, wishlist, cartOpen, setCartOpen } = useRivaStore();

  const items = [
    {
      key: "home",
      href: "/",
      label: "Home",
      icon: Home,
      active: pathname === "/",
    },
    {
      key: "bags",
      href: "/shop/bags",
      label: "Bags",
      icon: Briefcase,
      active: pathname.startsWith("/shop/bags"),
    },
    {
      key: "shoes",
      href: "/shop/shoes",
      label: "Shoes",
      icon: Footprints,
      active: pathname.startsWith("/shop/shoes"),
    },
    {
      key: "wishlist",
      href: "/wishlist",
      label: "Saved",
      icon: Heart,
      badge: wishlist.length,
      active: pathname.startsWith("/wishlist"),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      suppressHydrationWarning
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-cream/95 backdrop-blur-lg border-t border-border no-print"
    >
      <div className="h-14 px-2 flex items-center justify-around">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link
              key={it.key}
              href={it.href}
              className={`relative flex flex-col items-center justify-center min-w-[56px] py-1 transition-colors ${
                it.active ? "text-burgundy" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="w-[18px] h-[18px] stroke-[1.6]" />
              <span className="text-[10px] mt-0.5 font-medium tracking-wide">
                {it.label}
              </span>
              {it.active && (
                <span className="w-1 h-1 rounded-full bg-burgundy mt-0.5" />
              )}
              {typeof it.badge === "number" && it.badge > 0 && (
                <span className="absolute top-0.5 right-3 text-[9px] font-num font-bold text-burgundy">
                  {it.badge}
                </span>
              )}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setCartOpen(!cartOpen)}
          className={`relative flex flex-col items-center justify-center min-w-[56px] py-1 transition ${
            cartOpen ? "text-burgundy" : "text-ink-muted hover:text-burgundy"
          }`}
        >
          <ShoppingBag className="w-[18px] h-[18px] stroke-[1.6]" />
          <span className="text-[10px] mt-0.5 font-medium tracking-wide">
            Bag
          </span>
          {cartCount > 0 && (
            <span className="absolute top-0.5 right-3 text-[9px] font-num font-bold text-burgundy">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
