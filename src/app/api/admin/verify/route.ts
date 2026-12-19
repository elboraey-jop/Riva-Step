import { NextRequest, NextResponse } from "next/server";
import { verifyAdminBearerToken } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const admin = await verifyAdminBearerToken(req.headers.get("authorization"));
    if (!admin) {
      return NextResponse.json({ isAdmin: false }, { status: 401 });
    }
    return NextResponse.json({
      isAdmin: true,
      uid: admin.uid,
      email: admin.email ?? null,
    });
  } catch {
    return NextResponse.json({ isAdmin: false }, { status: 500 });
  }
}
