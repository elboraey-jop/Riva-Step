import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { verifyAdminBearerToken } from "@/lib/firebaseAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";

const ALLOWED_FOLDERS = new Set(["riva-step/products", "riva-step/cutouts"]);
const ALLOWED_FORMATS = "jpg,png,webp";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit(`cloud-sig:${ip}`, 25, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "تم تجاوز الحد المسموح للطلبات، انتظر قليلاً" },
        { status: 429 }
      );
    }

    const admin = await verifyAdminBearerToken(req.headers.get("authorization"));
    if (!admin) {
      return NextResponse.json({ error: "غير مصرح — صلاحية أدمن مطلوبة" }, { status: 401 });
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
    const paramsToSign = `allowed_formats=${ALLOWED_FORMATS}&folder=${requestedFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(paramsToSign).digest("hex");

    return NextResponse.json({
      apiKey,
      cloudName,
      folder: requestedFolder,
      allowedFormats: ALLOWED_FORMATS,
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
