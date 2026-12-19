import React from "react";
import { Eye, MessageCircle, RefreshCw } from "lucide-react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      eyebrow="Client Care"
      title="Returns & Exchange Policy"
      intro="Shop with confidence — inspect your piece before paying, and exchange it with ease if the size or model isn’t quite right."
      footnote="Exchanges are subject to the piece being unworn and in its original packaging. Message us on WhatsApp with your order code to arrange a courier swap."
      sections={[
        {
          icon: Eye,
          title: "Inspect Before Payment",
          body: "You may inspect your handbag or footwear thoroughly with the courier before completing payment.",
        },
        {
          icon: RefreshCw,
          title: "14-Day Exchange",
          body: "Size or model exchanges are accepted within 14 days of delivery, provided the piece is unworn and in its original packaging.",
        },
        {
          icon: MessageCircle,
          title: "Quick Assistance",
          body: "Message us directly on WhatsApp with your order code to arrange a courier swap.",
        },
      ]}
    />
  );
}
