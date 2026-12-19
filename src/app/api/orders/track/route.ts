import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { normalizeEgyptPhone } from "@/lib/validation";
import type { Order } from "@/types/store";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit(`order-track:${ip}`, 15, 300);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many tracking attempts. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const body = (await req.json()) as { orderId?: string; phone?: string };
    const cleanId = String(body.orderId || "").trim().toUpperCase();
    const cleanPhone = normalizeEgyptPhone(String(body.phone || ""));

    if (!cleanId || cleanPhone.length < 8) {
      return NextResponse.json(
        { error: "Please enter both your order code and registered mobile number." },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();
    if (!adminDb) {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Unable to look up your order right now." },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { found: false, mode: "local_fallback" },
        { status: 200 }
      );
    }

    const snap = await adminDb.doc(`orders/${cleanId}`).get();
    if (!snap.exists) {
      return NextResponse.json(
        { error: "No matching order found. Please verify your order code and mobile number." },
        { status: 404 }
      );
    }

    const order = snap.data() as Order;
    const storedPhone = normalizeEgyptPhone(order.customerPhone || "");
    if (storedPhone !== cleanPhone) {
      return NextResponse.json(
        { error: "No matching order found. Please verify your order code and mobile number." },
        { status: 404 }
      );
    }

    // Return sanitized tracking view (NO full street address or internal notes)
    return NextResponse.json({
      found: true,
      order: {
        id: order.id,
        createdAt: order.createdAt,
        status: order.status,
        customerName: order.customerName.split(" ")[0] || order.customerName,
        governorate: order.governorate,
        city: order.city,
        paymentMethod: order.paymentMethod,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        shippingFee: order.shippingFee,
        total: order.total,
        items: order.items,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to look up your order right now." },
      { status: 500 }
    );
  }
}
