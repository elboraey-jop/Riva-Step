import React from "react";
import { Banknote, Phone, Truck } from "lucide-react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function TermsPage() {
  return (
    <LegalPageLayout
      eyebrow="Legal"
      title="Terms of Service"
      intro="Clear, simple guidelines that keep every Riva Step order transparent from checkout to doorstep."
      footnote="By placing an order with Riva Step you agree to the terms above. For any question before ordering, our client care team is always happy to help."
      sections={[
        {
          icon: Banknote,
          title: "Pricing in Egyptian Pounds",
          body: "All listed prices are in Egyptian Pounds (EGP). Governorate delivery fees apply unless the order qualifies for complimentary shipping.",
        },
        {
          icon: Truck,
          title: "Nationwide Delivery",
          body: "Standard delivery takes 2–4 business days across Egypt.",
        },
        {
          icon: Phone,
          title: "Order Confirmation",
          body: "Orders may be confirmed via phone or WhatsApp prior to courier dispatch.",
        },
      ]}
    />
  );
}
