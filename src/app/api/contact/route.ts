import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import {
  checkRateLimit,
  getClientIp,
  verifyTurnstileToken,
} from "@/lib/rateLimit";
import { isValidEgyptPhone, normalizeEgyptPhone } from "@/lib/validation";
import { notifyContactMessage } from "@/lib/notifications";
import { reportError } from "@/lib/monitoring";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit(`contact:${ip}`, 5, 600);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many messages. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      message?: string;
      turnstileToken?: string;
    };

    const okTurnstile = await verifyTurnstileToken(body.turnstileToken, ip);
    if (!okTurnstile) {
      return NextResponse.json(
        { error: "Verification failed. Please try again." },
        { status: 400 }
      );
    }

    const name = String(body.name || "").trim();
    const phone = normalizeEgyptPhone(String(body.phone || ""));
    const message = String(body.message || "").trim();

    if (name.length < 2 || name.length > 120) {
      return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }
    if (!isValidEgyptPhone(phone)) {
      return NextResponse.json(
        { error: "Please enter a valid Egyptian mobile number." },
        { status: 400 }
      );
    }
    if (message.length < 3 || message.length > 2000) {
      return NextResponse.json(
        { error: "Please enter a message (at least 3 characters)." },
        { status: 400 }
      );
    }

    const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const payload = {
      id,
      name,
      phone,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };

    const adminDb = getAdminDb();
    if (adminDb) {
      await adminDb.doc(`messages/${id}`).set(payload);
    } else {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Unable to send your message right now." },
          { status: 503 }
        );
      }
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
      if (projectId) {
        await fetch(
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/messages?documentId=${encodeURIComponent(id)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fields: {
                id: { stringValue: payload.id },
                name: { stringValue: payload.name },
                phone: { stringValue: payload.phone },
                message: { stringValue: payload.message },
                createdAt: { stringValue: payload.createdAt },
                read: { booleanValue: false },
              },
            }),
          }
        );
      }
    }

    await notifyContactMessage({ name, phone, message });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    await reportError(err, { route: "/api/contact" });
    return NextResponse.json(
      { error: "Unable to send your message right now." },
      { status: 500 }
    );
  }
}
