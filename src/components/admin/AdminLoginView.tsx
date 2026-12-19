"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { RivaLogo } from "@/components/RivaLogo";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useRivaStore } from "@/context/RivaStoreContext";

export function AdminLoginView() {
  const { login, loginPreviewQuick, authMode, previewEnabled } =
    useAdminAuth();
  const { showToast } = useRivaStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      showToast("تم تسجيل الدخول بنجاح");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "تعذر تسجيل الدخول، حاول مرة أخرى"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-cream flex flex-col items-center justify-center p-4 font-arabic"
    >
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <RivaLogo variant="burgundy" />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-ink">تسجيل دخول الإدارة</h1>
            <p className="text-xs text-ink-muted">
              أدخل بيانات حساب الإدارة للمتابعة
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-card border border-border rounded-2xl p-6 sm:p-7 space-y-4 shadow-xs"
        >
          <div className="space-y-1.5 text-xs">
            <label className="font-semibold text-ink block">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@rivastep.eg"
              className="w-full h-11 px-3.5 rounded-xl bg-cream/60 border border-border text-sm font-num text-left focus:outline-none focus:border-burgundy transition"
            />
          </div>

          <div className="space-y-1.5 text-xs">
            <label className="font-semibold text-ink block">كلمة المرور</label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-cream/60 border border-border text-sm font-num text-left focus:outline-none focus:border-burgundy transition"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label={showPass ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-burgundy/8 border border-burgundy/25 text-xs text-burgundy font-medium text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-burgundy text-cream text-xs font-bold flex items-center justify-center gap-2 hover:bg-burgundy-deep disabled:opacity-60 transition"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>{submitting ? "جاري التحقق..." : "تسجيل الدخول"}</span>
          </button>

          {authMode === "preview" && previewEnabled && (
            <div className="pt-3 border-t border-border/80 space-y-2.5 text-center">
              <p className="text-[11px] text-ink-muted leading-relaxed">
                وضع المعاينة المحلي — لربط حساب حقيقي أضف إعدادات المصادقة في ملف البيئة
              </p>
              <button
                type="button"
                onClick={() => {
                  loginPreviewQuick();
                  showToast("تم الدخول لوضع المعاينة");
                }}
                className="w-full h-10 rounded-full border border-border bg-cream/60 text-xs font-semibold text-ink hover:border-burgundy hover:text-burgundy transition"
              >
                دخول سريع للمعاينة
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
