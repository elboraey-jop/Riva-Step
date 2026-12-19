import type { Order } from "@/types/store";
import { formatEGP } from "@/data/seed";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function notifyNewOrder(order: Order): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
  const telegramChatId = process.env.TELEGRAM_CHAT_ID;
  if (telegramToken && telegramChatId) {
    const itemsText = order.items
      .map(
        (it) =>
          `• ${it.nameEn}${it.variantLabel ? ` (${it.variantLabel})` : ""} × ${it.qty}`
      )
      .join("\n");

    const text = [
      `🛍️ New Riva Step Order: ${order.id}`,
      `👤 ${order.customerName} (${order.customerPhone})`,
      `📍 ${order.governorate} - ${order.city}`,
      `💳 ${order.paymentMethod.toUpperCase()}${order.paymentReference ? ` | Ref: ${order.paymentReference}` : ""}`,
      `💰 Total: ${formatEGP(order.total)}`,
      ``,
      itemsText,
    ].join("\n");

    tasks.push(
      fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: telegramChatId, text }),
      }).catch(() => undefined)
    );
  }

  const resendKey = process.env.RESEND_API_KEY;
  const adminEmail = process.env.ADMIN_NOTIFY_EMAIL;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Riva Step <orders@rivastep.eg>";
  if (resendKey && adminEmail) {
    const safe = {
      id: escapeHtml(order.id),
      name: escapeHtml(order.customerName),
      phone: escapeHtml(order.customerPhone),
      governorate: escapeHtml(order.governorate),
      city: escapeHtml(order.city),
      address: escapeHtml(order.address),
      paymentMethod: escapeHtml(order.paymentMethod.toUpperCase()),
      paymentReference: escapeHtml(order.paymentReference || ""),
    };
    const html = `
      <div style="font-family:sans-serif;max-width:560px;margin:auto;color:#221115">
        <h2 style="color:#6B0F24">New Order ${safe.id}</h2>
        <p><strong>Client:</strong> ${safe.name} (${safe.phone})</p>
        <p><strong>Address:</strong> ${safe.governorate} — ${safe.city}, ${safe.address}</p>
        <p><strong>Payment:</strong> ${safe.paymentMethod} ${order.paymentReference ? `(Ref: ${safe.paymentReference})` : ""}</p>
        <ul>
          ${order.items
            .map(
              (it) =>
                `<li>${escapeHtml(it.nameEn)} ${it.variantLabel ? `(${escapeHtml(it.variantLabel)})` : ""} × ${it.qty} — ${formatEGP(it.price * it.qty)}</li>`
            )
            .join("")}
        </ul>
        <h3>Total: ${formatEGP(order.total)}</h3>
      </div>
    `;

    tasks.push(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          subject: `New Riva Step Order ${order.id} — ${formatEGP(order.total)}`,
          html,
        }),
      }).catch(() => undefined)
    );
  }

  // Optional Meta Conversions API (Server-side Purchase event)
  const metaPixelId = process.env.META_PIXEL_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const metaToken = process.env.META_CONVERSIONS_API_ACCESS_TOKEN;
  if (metaPixelId && metaToken) {
    tasks.push(
      fetch(
        `https://graph.facebook.com/v23.0/${encodeURIComponent(metaPixelId)}/events?access_token=${encodeURIComponent(metaToken)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: [
              {
                event_name: "Purchase",
                event_time: Math.floor(Date.now() / 1000),
                event_id: order.id,
                action_source: "website",
                custom_data: {
                  currency: "EGP",
                  value: order.total,
                  content_ids: order.items.map((i) => i.productId),
                  content_type: "product",
                  num_items: order.items.reduce((s, i) => s + i.qty, 0),
                },
              },
            ],
          }),
        }
      ).catch(() => undefined)
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

export async function notifyContactMessage(payload: {
  name: string;
  phone: string;
  message: string;
}): Promise<void> {
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
  const telegramChatId = process.env.TELEGRAM_CHAT_ID;
  if (telegramToken && telegramChatId) {
    await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: telegramChatId,
        text: `📩 New Contact Message\n👤 ${payload.name} (${payload.phone})\n💬 ${payload.message}`,
      }),
    }).catch(() => undefined);
  }
}
