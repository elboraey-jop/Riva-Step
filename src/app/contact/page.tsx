"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { isValidEgyptPhone, normalizeEgyptPhone } from "@/lib/validation";

export default function ContactPage() {
  const { settings, showToast } = useRivaStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSent(false);

    const cleanPhone = normalizeEgyptPhone(phone);
    if (!isValidEgyptPhone(cleanPhone)) {
      setError(
        "Please enter a valid Egyptian mobile number (e.g. 010xxxxxxxx)."
      );
      return;
    }

    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken) {
      setError("Please complete the verification check before sending.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: cleanPhone,
          message: msg.trim(),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to send your message right now.");
        return;
      }
      setSent(true);
      showToast("Message received. Our team will reach out shortly.");
      setName("");
      setPhone("");
      setMsg("");
    } catch {
      setError("Network error. Please try again or reach us via WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-10">
      <div className="text-center space-y-2">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold font-semibold">
          Client Care
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-ink">
          Contact Riva Step
        </h1>
        <p className="text-xs text-ink-muted">
          Daily online support from 10:00 AM to 12:00 AM
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-3">
          <a
            href={`https://wa.me/${settings.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3.5 p-4 bg-card border border-border hover:border-burgundy transition"
          >
            <MessageCircle className="w-5 h-5 text-burgundy stroke-[1.6]" />
            <div>
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                WhatsApp
              </span>
              <span className="font-num text-sm font-semibold text-ink">
                {settings.phone}
              </span>
            </div>
          </a>

          <a
            href={`tel:${settings.phone}`}
            className="flex items-center gap-3.5 p-4 bg-card border border-border hover:border-burgundy transition"
          >
            <Phone className="w-5 h-5 text-burgundy stroke-[1.6]" />
            <div>
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Phone
              </span>
              <span className="font-num text-sm font-semibold text-ink">
                {settings.phone}
              </span>
            </div>
          </a>

          <a
            href={settings.instagram}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3.5 p-4 bg-card border border-border hover:border-burgundy transition"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="w-5 h-5 text-burgundy"
              aria-hidden="true"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Instagram
              </span>
              <span className="font-num text-sm font-semibold text-ink">
                @riva_step
              </span>
            </div>
          </a>

          <div className="flex items-center gap-3.5 p-4 bg-card border border-border">
            <Mail className="w-5 h-5 text-burgundy stroke-[1.6]" />
            <div>
              <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                Email
              </span>
              <span className="font-num text-sm font-semibold text-ink">
                {settings.email}
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="md:col-span-7 p-6 sm:p-8 bg-card border border-border space-y-4"
        >
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Send an Inquiry
          </h2>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {sent && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Thank you! Your inquiry has been saved and our care team will
                contact you soon.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number (010...)"
              className="h-11 px-3.5 bg-cream border border-border text-sm font-num focus:outline-none focus:border-burgundy"
            />
          </div>
          <textarea
            rows={4}
            required
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            placeholder="Ask about sizing, colors, or order status..."
            className="w-full p-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
          />
          <TurnstileWidget onToken={setTurnstileToken} />
          <button
            type="submit"
            disabled={submitting}
            className="h-11 px-6 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold flex items-center gap-2 hover:bg-burgundy-deep disabled:opacity-60 transition"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{submitting ? "Sending..." : "Send Message"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
