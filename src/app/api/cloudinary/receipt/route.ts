import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";

const RECEIPT_FOLDER = "riva-step/receipts";
const ALLOWED_FORMATS = "jpg,png,webp";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit(`receipt-sig:${ip}`, 6, 600);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many receipt upload attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Upload service not configured" },
        { status: 503 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `allowed_formats=${ALLOWED_FORMATS}&folder=${RECEIPT_FOLDER}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(paramsToSign).digest("hex");

    return NextResponse.json({
      apiKey,
      cloudName,
      folder: RECEIPT_FOLDER,
      allowedFormats: ALLOWED_FORMATS,
      signature,
      timestamp,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to prepare receipt upload" },
      { status: 500 }
    );
  }
}
