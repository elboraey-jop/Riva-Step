"use client";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track?: (event: string, payload?: Record<string, unknown>) => void };
    gtag?: (...args: unknown[]) => void;
  }
}

export type AnalyticsEventName =
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase";

export interface AnalyticsPayload {
  content_name?: string;
  content_ids?: string[];
  value?: number;
  currency?: string;
  num_items?: number;
  order_id?: string;
}

export function trackEvent(
  event: AnalyticsEventName,
  payload: AnalyticsPayload = {}
): void {
  if (typeof window === "undefined") return;
  const data = {
    currency: "EGP",
    ...payload,
  };

  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", event, data);
    }
    if (typeof window.ttq?.track === "function") {
      const ttEvent = event === "Purchase" ? "CompletePayment" : event;
      window.ttq.track(ttEvent, data);
    }
    if (typeof window.gtag === "function") {
      const gaMap: Record<AnalyticsEventName, string> = {
        ViewContent: "view_item",
        AddToCart: "add_to_cart",
        InitiateCheckout: "begin_checkout",
        Purchase: "purchase",
      };
      window.gtag("event", gaMap[event], {
        currency: data.currency,
        value: data.value,
        transaction_id: data.order_id,
      });
    }
  } catch {
    // never block storefront UX on analytics
  }
}
