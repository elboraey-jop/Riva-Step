import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";

export const runtime = "nodejs";

const ALLOWED_FOLDERS = new Set(["riva-step/products", "riva-step/cutouts"]);

async function verifyFirebaseAdminToken(idToken: string): Promise<boolean> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !idToken) return false;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    }
  );
  if (!res.ok) return false;
  const data = (await res.json()) as { users?: Array<{ localId?: string }> };
  return Boolean(data.users && data.users.length > 0 && data.users[0].localId);
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    const valid = await verifyFirebaseAdminToken(token);
    if (!valid) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "إعدادات كلاوديناري غير مكتملة على السيرفر" },
        { status: 503 }
      );
    }

    let requestedFolder = "riva-step/products";
    try {
      const body = (await req.json()) as { folder?: string };
      if (body.folder && ALLOWED_FOLDERS.has(body.folder)) {
        requestedFolder = body.folder;
      }
    } catch {
      // default folder
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${requestedFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(paramsToSign).digest("hex");

    return NextResponse.json({
      apiKey,
      cloudName,
      folder: requestedFolder,
      signature,
      timestamp,
    });
  } catch {
    return NextResponse.json(
      { error: "تعذر تجهيز توقيع رفع الصورة" },
      { status: 500 }
    );
  }
}
