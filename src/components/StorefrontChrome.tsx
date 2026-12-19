"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { CartDrawer } from "@/components/CartDrawer";
import { QuickSearchModal } from "@/components/QuickSearchModal";
import { HeroQuickInspectModal } from "@/components/HeroQuickInspectModal";
import { ToastBanner } from "@/components/ToastBanner";

export function StorefrontChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  // Always start a newly opened page from the very top.
  useEffect(() => {
    if (!pathname || window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);

  if (isAdmin) {
    return (
      <>
        {children}
        <ToastBanner />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 w-full">{children}</main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
      <QuickSearchModal />
      <HeroQuickInspectModal />
      <ToastBanner />
    </>
  );
}
