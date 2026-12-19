"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpLeft,
  ChartColumnBig,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Package,
  ScrollText,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Truck,
  Users,
  X,
} from "lucide-react";
import { RivaLogo } from "@/components/RivaLogo";
import { AdminLoginView } from "@/components/admin/AdminLoginView";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useRivaStore } from "@/context/RivaStoreContext";

const ADMIN_NAV = [
  { href: "/admin", label: "الرئيسية", icon: LayoutDashboard },
  { href: "/admin/orders", label: "الأوردرات", icon: ShoppingBag },
  { href: "/admin/products", label: "المنتجات", icon: Package },
  { href: "/admin/customers", label: "العملاء", icon: Users },
  { href: "/admin/messages", label: "الرسائل", icon: Mail },
  { href: "/admin/analytics", label: "الإحصائيات", icon: ChartColumnBig },
  { href: "/admin/coupons", label: "الكوبونات", icon: Tag },
  { href: "/admin/reviews", label: "آراء العملاء", icon: Star },
  { href: "/admin/shipping", label: "الشحن", icon: Truck },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings },
  { href: "/admin/audit", label: "سجل النشاط", icon: ScrollText },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, logout } = useAdminAuth();
  const { orders, messages, showToast } = useRivaStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-cream flex flex-col items-center justify-center gap-3 font-arabic"
      >
        <Loader2 className="w-6 h-6 text-burgundy animate-spin" />
        <p className="text-xs text-ink-muted">جاري التحميل...</p>
      </div>
    );
  }

  if (!user) {
    return <AdminLoginView />;
  }

  const newOrdersCount = orders.filter((o) => o.status === "new").length;
  const unreadMessagesCount = messages.filter((m) => !m.read).length;

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const renderNavItems = (onNavigate?: () => void) => (
    <nav className="space-y-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        const badgeCount =
          item.href === "/admin/orders"
            ? newOrdersCount
            : item.href === "/admin/messages"
              ? unreadMessagesCount
              : 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] transition ${
              active
                ? "bg-burgundy text-cream font-semibold"
                : "text-ink-muted hover:bg-cream hover:text-ink font-medium"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                className={`w-4 h-4 ${
                  active ? "text-cream" : "text-ink-muted"
                }`}
              />
              <span>{item.label}</span>
            </span>
            {badgeCount > 0 && (
              <span
                dir="ltr"
                className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-num font-bold flex items-center justify-center ${
                  active
                    ? "bg-cream text-burgundy"
                    : "bg-burgundy/10 text-burgundy"
                }`}
              >
                {badgeCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = (onNavigate?: () => void) => (
    <div className="space-y-3 pt-4 border-t border-border">
      <div className="flex flex-col gap-1.5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-center gap-1.5 w-full h-9 rounded-full border border-border bg-cream/70 hover:border-burgundy hover:text-burgundy text-xs font-semibold text-ink transition"
        >
          <span>معاينة المتجر</span>
          <ArrowUpLeft className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void logout().then(() => showToast("تم تسجيل الخروج"));
          }}
          className="flex items-center justify-center gap-1.5 w-full h-9 rounded-full text-xs font-medium text-ink-muted hover:text-burgundy hover:bg-burgundy/5 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-cream flex flex-col lg:flex-row font-arabic text-ink"
    >
      {/* Desktop Clean Airy Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:right-0 bg-card border-l border-border p-5 justify-between z-30 no-print">
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <RivaLogo variant="burgundy" compact />
            <span className="text-[11px] text-gold font-semibold">الإدارة</span>
          </div>
          {renderNavItems()}
        </div>

        {renderSidebarFooter()}
      </aside>

      {/* Mobile Sticky Top Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-cream/95 backdrop-blur-md px-3 flex items-center justify-between border-b border-border no-print">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="قائمة الإدارة"
            className="w-9 h-9 rounded-full border border-border bg-card flex items-center justify-center text-ink"
          >
            <Menu className="w-4 h-4" />
          </button>
          <RivaLogo variant="burgundy" compact />
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="h-8 px-3 rounded-full border border-border bg-card text-ink text-[11px] font-semibold flex items-center gap-1"
          >
            <span>المتجر</span>
            <ArrowUpLeft className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="تسجيل الخروج"
            className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted hover:text-burgundy"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-ink/40 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed top-0 right-0 bottom-0 w-[78vw] max-w-xs bg-card text-ink border-l border-border p-5 flex flex-col justify-between z-10 overflow-y-auto"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-border">
                  <RivaLogo variant="burgundy" compact />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="إغلاق"
                    className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-ink-muted"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {renderNavItems(() => setMobileMenuOpen(false))}
              </div>

              {renderSidebarFooter(() => setMobileMenuOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 lg:mr-64 min-w-0 pb-20 lg:pb-10">
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Clean Storefront-Matched Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-cream/95 backdrop-blur-md border-t border-border px-2 flex items-center justify-around no-print">
        {[
          { href: "/admin", label: "الرئيسية", icon: LayoutDashboard },
          {
            href: "/admin/analytics",
            label: "الإحصائيات",
            icon: ChartColumnBig,
          },
          {
            href: "/admin/orders",
            label: "الأوردرات",
            icon: ShoppingBag,
            badge: newOrdersCount,
          },
          { href: "/admin/products", label: "المنتجات", icon: Package },
          {
            href: "/admin/messages",
            label: "الرسائل",
            icon: Mail,
            badge: unreadMessagesCount,
          },
          { href: "/admin/settings", label: "الإعدادات", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center px-1.5 py-1 text-[10px] transition ${
                active ? "text-burgundy font-semibold" : "text-ink-muted"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="mt-1 leading-none">{item.label}</span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span
                  dir="ltr"
                  className="absolute top-0.5 left-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-burgundy text-cream text-[9px] font-num font-bold flex items-center justify-center"
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
