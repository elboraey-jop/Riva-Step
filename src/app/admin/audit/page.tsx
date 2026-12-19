"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, ScrollText, ShieldCheck } from "lucide-react";
import { getFirebaseAuth } from "@/lib/firebase";

interface AuditLogEntry {
  id: string;
  action: string;
  target: string;
  meta?: Record<string, unknown>;
  adminUid: string;
  adminEmail: string;
  createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  "order.status": "تحديث حالة أوردر",
  "order.save": "حفظ أوردر",
  "order.delete": "حذف أوردر",
  "product.save": "حفظ منتج",
  "product.update": "تعديل منتج",
  "product.delete": "حذف منتج",
  "product.reorder": "ترتيب منتجات",
  "coupon.save": "حفظ كوبون",
  "coupon.delete": "حذف كوبون",
  "review.save": "حفظ تقييم",
  "review.delete": "حذف تقييم",
  "message.read": "تحديد رسالة كمقروءة",
  "message.delete": "حذف رسالة",
  "config.save": "حفظ الإعدادات",
  "database.seed": "مزامنة البيانات الافتراضية",
};

const dateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : dateFmt.format(d);
}

async function fetchAuditLogs(): Promise<{
  logs?: AuditLogEntry[];
  error?: string;
}> {
  try {
    const token = await getFirebaseAuth()?.currentUser?.getIdToken();
    if (!token) {
      return { error: "يجب تسجيل الدخول مرة أخرى لعرض سجل النشاط." };
    }
    const res = await fetch("/api/admin/audit", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const data = (await res.json()) as {
      logs?: AuditLogEntry[];
      error?: string;
    };
    if (!res.ok) {
      return { error: data.error || "تعذر جلب سجل النشاط." };
    }
    return { logs: data.logs ?? [] };
  } catch {
    return { error: "تعذر جلب سجل النشاط حالياً." };
  }
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await fetchAuditLogs();
    if (result.error) {
      setError(result.error);
    } else {
      setLogs(result.logs ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAuditLogs().then((result) => {
      if (!active) return;
      if (result.error) {
        setError(result.error);
      } else {
        setLogs(result.logs ?? []);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
            <ScrollText className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-ink">
              سجل النشاط
            </h1>
            <p className="text-[11px] text-ink-muted">
              آخر 100 عملية إدارية مسجّلة على المتجر
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadLogs()}
          disabled={loading}
          className="h-9 px-4 rounded-full border border-border bg-card text-xs font-semibold text-ink hover:border-burgundy hover:text-burgundy inline-flex items-center gap-1.5 disabled:opacity-60 transition"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span>تحديث</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-burgundy/8 border border-burgundy/20 text-xs text-burgundy">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center gap-2 text-ink-muted">
          <Loader2 className="w-5 h-5 animate-spin text-burgundy" />
          <span className="text-xs">جاري تحميل السجل...</span>
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-ink-muted/60 mx-auto" />
          <p className="text-sm font-semibold text-ink">لا توجد نشاطات مسجلة بعد</p>
          <p className="text-xs text-ink-muted">
            ستظهر هنا أي تعديلات تتم من لوحة التحكم على الأوردرات والمنتجات والإعدادات.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-cream/70 text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">الإجراء</th>
                  <th className="px-4 py-3 font-semibold">العنصر</th>
                  <th className="px-4 py-3 font-semibold">المسؤول</th>
                  <th className="px-4 py-3 font-semibold">الوقت</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-t border-border/70 hover:bg-cream/40 transition"
                  >
                    <td className="px-4 py-3">
                      <span className="font-semibold text-ink">
                        {ACTION_LABELS[log.action] || log.action}
                      </span>
                      {log.meta && Object.keys(log.meta).length > 0 && (
                        <p
                          dir="ltr"
                          className="text-[10px] text-ink-muted mt-0.5 font-num text-left break-all"
                        >
                          {JSON.stringify(log.meta)}
                        </p>
                      )}
                    </td>
                    <td
                      dir="ltr"
                      className="px-4 py-3 font-num text-ink-muted text-left whitespace-nowrap"
                    >
                      {log.target || "—"}
                    </td>
                    <td className="px-4 py-3 text-ink-muted whitespace-nowrap">
                      {log.adminEmail || log.adminUid || "—"}
                    </td>
                    <td className="px-4 py-3 text-ink-muted whitespace-nowrap">
                      {formatDate(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
