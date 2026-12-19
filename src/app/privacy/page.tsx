import React from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="Your personal details stay between you and Riva Step — handled with care and used only to serve your order."
      footnote="Riva Step respects your privacy. For any request regarding your personal data, please reach out through our contact page."
      sections={[
        {
          icon: Lock,
          title: "Information We Use",
          body: "Riva Step respects your privacy. Personal details (name, phone number, and delivery address) are used solely to fulfill and deliver your orders across Egypt.",
        },
        {
          icon: ShieldCheck,
          title: "Your Trust, Protected",
          body: "We never sell or share client information with third-party advertisers.",
        },
      ]}
    />
  );
}
