import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, verifyAdminBearerToken } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(req: NextRequest) {
  try {
    const admin = await verifyAdminBearerToken(req.headers.get("authorization"));
    if (!admin) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    let body: { action?: unknown; target?: unknown; meta?: unknown };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 });
    }

    const action = cleanText(body.action, 80);
    const target = cleanText(body.target, 160);
    if (!action) {
      return NextResponse.json({ error: "الإجراء مطلوب" }, { status: 400 });
    }

    let meta: Record<string, unknown> | undefined;
    if (body.meta && typeof body.meta === "object" && !Array.isArray(body.meta)) {
      try {
        const serialized = JSON.stringify(body.meta);
        if (serialized.length <= 2000) {
          meta = body.meta as Record<string, unknown>;
        }
      } catch {
        meta = undefined;
      }
    }

    const entry = {
      action,
      target,
      ...(meta ? { meta } : {}),
      adminUid: admin.uid,
      adminEmail: admin.email ?? "",
      createdAt: new Date().toISOString(),
    };

    const ref = await adminDb.collection("auditLogs").add(entry);
    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر تسجيل النشاط" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const admin = await verifyAdminBearerToken(req.headers.get("authorization"));
    if (!admin) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }
    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json({ logs: [] });
    }
    const snap = await adminDb
      .collection("auditLogs")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    const logs = snap.docs.map((d) => {
      const data = d.data() as {
        action?: string;
        target?: string;
        meta?: Record<string, unknown>;
        adminUid?: string;
        adminEmail?: string;
        createdAt?: string;
      };
      return {
        id: d.id,
        action: data.action ?? "",
        target: data.target ?? "",
        meta: data.meta,
        adminUid: data.adminUid ?? "",
        adminEmail: data.adminEmail ?? "",
        createdAt: data.createdAt ?? "",
      };
    });
    return NextResponse.json({ logs });
  } catch {
    return NextResponse.json({ error: "تعذر جلب السجل" }, { status: 500 });
  }
}
