"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { RivaLogo } from "@/components/RivaLogo";
import { useRivaStore } from "@/context/RivaStoreContext";

const NAV_LINKS = [
  { href: "/shop/bags", label: "Bags" },
  { href: "/shop/shoes", label: "Shoes" },
  { href: "/shop", label: "Shop All" },
  { href: "/track", label: "Track" },
];

export function Navbar() {
  const pathname = usePathname();
  const { settings, cartCount, wishlist, customer, cartOpen, setCartOpen, setSearchOpen } =
    useRivaStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <div className="sticky top-0 z-40 no-print">
        {/* Burgundy Announcement Marquee */}
        <div className="bg-burgundy text-cream h-9 overflow-hidden flex items-center border-b border-burgundy-deep">
          <div className="animate-announcement-marquee">
            {[0, 1].map((half) => (
              <div
                key={half}
                aria-hidden={half === 1 || undefined}
                className="flex shrink-0 items-center"
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <span
                    key={`${half}-${i}`}
                    className="inline-flex shrink-0 items-center text-[11px] sm:text-xs tracking-[0.16em] uppercase font-medium whitespace-nowrap"
                  >
                    <span>{settings.announcementText}</span>
                    <span className="mx-7 text-gold-light/70">•</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Minimalist Sticky Cream Header */}
        <header className="bg-cream/92 backdrop-blur-md border-b border-border/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Left: Mobile Menu / Desktop Nav */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Menu"
              className="lg:hidden w-10 h-10 -ml-2 flex items-center justify-center text-ink hover:text-burgundy transition"
            >
              <Menu className="w-5 h-5 stroke-[1.6]" />
            </button>

            <nav className="hidden lg:flex items-center gap-7">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === "/shop"
                    ? pathname === "/shop"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative py-1 text-xs tracking-[0.14em] uppercase transition-colors ${
                      active
                        ? "text-burgundy font-semibold"
                        : "text-ink/75 hover:text-burgundy"
                    }`}
                  >
                    {link.label}
                    {active && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-burgundy"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Center: Brand Wordmark */}
          <Link
            href="/"
            className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center hover:opacity-85 transition"
            aria-label="Riva Step Home"
          >
            <RivaLogo variant="burgundy" compact />
          </Link>

          {/* Right: Clean Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="w-9 h-9 flex items-center justify-center text-ink/80 hover:text-burgundy transition"
            >
              <Search className="w-[18px] h-[18px] stroke-[1.6]" />
            </button>

            <Link
              href="/wishlist"
              aria-label="Saved"
              className="hidden sm:flex items-center gap-1 px-1.5 h-9 text-ink/80 hover:text-burgundy transition"
            >
              <Heart className="w-[18px] h-[18px] stroke-[1.6]" />
              {wishlist.length > 0 && (
                <span className="text-[10px] font-num font-semibold text-burgundy">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href={customer ? "/profile" : "/login"}
              aria-label="Account"
              className="hidden sm:flex w-9 h-9 items-center justify-center text-ink/80 hover:text-burgundy transition"
            >
              <User className="w-[18px] h-[18px] stroke-[1.6]" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(!cartOpen)}
              aria-label="Shopping Bag"
              className="flex items-center gap-1.5 h-9 pl-2 pr-1 sm:px-2.5 text-ink hover:text-burgundy transition"
            >
              <ShoppingBag className="w-[18px] h-[18px] stroke-[1.6]" />
              <span className="text-xs font-num font-semibold text-burgundy">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>
      </div>

      {/* Minimal Mobile Slide-Out Drawer (LTR from Left) */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-ink/40 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed top-0 left-0 bottom-0 w-[82vw] max-w-xs bg-cream border-r border-border shadow-2xl flex flex-col justify-between p-6 z-10 overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-border">
                  <RivaLogo variant="burgundy" compact />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close"
                    className="w-9 h-9 flex items-center justify-center text-ink"
                  >
                    <X className="w-5 h-5 stroke-[1.6]" />
                  </button>
                </div>

                <div className="mt-6 flex flex-col divide-y divide-border/70">
                  {[
                    ...NAV_LINKS,
                    { href: "/about", label: "Our Story" },
                    { href: "/contact", label: "Contact" },
                    { href: customer ? "/profile" : "/login", label: customer ? customer.name : "Account" },
                  ].map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setDrawerOpen(false)}
                      className="py-3.5 text-sm tracking-[0.08em] uppercase font-medium text-ink hover:text-burgundy transition"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-border">
                <p className="text-[10px] text-ink-muted font-editorial tracking-[0.24em] uppercase">
                  {settings.taglineEn}
                </p>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
