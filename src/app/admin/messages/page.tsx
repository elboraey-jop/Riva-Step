"use client";

import React, { useMemo, useState } from "react";
import {
  Mail,
  MailOpen,
  MessageCircle,
  Trash2,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type { ContactMessage } from "@/types/store";

export default function AdminMessagesPage() {
  const { messages, markMessageRead, deleteMessage } = useRivaStore();

  const [msgFilter, setMsgFilter] = useState<"all" | "unread" | "read">("all");
  const [pendingDeleteMessage, setPendingDeleteMessage] =
    useState<ContactMessage | null>(null);

  const unreadCount = useMemo(
    () => messages.filter((m) => !m.read).length,
    [messages]
  );

  const filteredMessages = useMemo(() => {
    if (msgFilter === "unread") return messages.filter((m) => !m.read);
    if (msgFilter === "read") return messages.filter((m) => m.read);
    return messages;
  }, [messages, msgFilter]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">إدارة التواصل</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            الرسائل
          </h1>
        </div>

        {unreadCount > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-burgundy text-cream font-num text-[11px] font-bold">
            {unreadCount} جديدة
          </span>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-card border border-border space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-burgundy" />
            <h2 className="text-sm font-bold text-ink">
              صندوق رسائل التواصل
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { key: "all", label: `الكل (${messages.length})` },
                { key: "unread", label: `غير مقروءة (${unreadCount})` },
                {
                  key: "read",
                  label: `مقروءة (${messages.length - unreadCount})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setMsgFilter(f.key)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  msgFilter === f.key
                    ? "bg-burgundy text-cream border-burgundy"
                    : "bg-cream text-ink-muted border-border hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredMessages.length === 0 ? (
          <div className="py-10 text-center space-y-2 bg-cream/40 rounded-xl border border-dashed border-border">
            <MailOpen className="w-7 h-7 text-ink-muted/60 mx-auto" />
            <p className="font-semibold text-ink">
              لا توجد رسائل في هذا التصنيف حالياً
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMessages.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-xl border space-y-2.5 transition ${
                  m.read
                    ? "bg-cream/30 border-border"
                    : "bg-blush/35 border-burgundy/35 shadow-xs"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {!m.read && (
                      <span className="w-2 h-2 rounded-full bg-burgundy shrink-0" />
                    )}
                    <span className="font-bold text-ink text-sm">
                      {m.name}
                    </span>
                    <span
                      dir="ltr"
                      className="font-num text-burgundy font-semibold"
                    >
                      {m.phone}
                    </span>
                    <span className="text-[10px] text-ink-muted font-num">
                      {m.createdAt.slice(0, 10)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={`https://wa.me/2${m.phone.replace(/^0/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 rounded-full border border-emerald-600/30 bg-emerald-600/10 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-emerald-600 hover:text-white transition"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>واتساب</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => markMessageRead(m.id, !m.read)}
                      title={
                        m.read ? "تحديد كغير مقروءة" : "تحديد كمقروءة"
                      }
                      className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted hover:text-burgundy cursor-pointer"
                    >
                      {m.read ? (
                        <Mail className="w-3.5 h-3.5" />
                      ) : (
                        <MailOpen className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteMessage(m)}
                      aria-label="حذف الرسالة"
                      className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted hover:bg-red-600 hover:text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-ink leading-relaxed text-[13px]">
                  {m.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteMessage)}
        title="حذف الرسالة"
        description={`هل أنت متأكد من حذف رسالة "${pendingDeleteMessage?.name ?? ""}"؟`}
        confirmLabel="حذف الرسالة"
        onCancel={() => setPendingDeleteMessage(null)}
        onConfirm={() => {
          if (pendingDeleteMessage) deleteMessage(pendingDeleteMessage.id);
          setPendingDeleteMessage(null);
        }}
      />
    </div>
  );
}
