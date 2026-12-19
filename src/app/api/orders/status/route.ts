import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, verifyAdminBearerToken } from "@/lib/firebaseAdmin";
import { writeAuditLog } from "@/lib/auditServer";
import type { Order, OrderStatus, Product } from "@/types/store";

export const runtime = "nodejs";

const VALID_STATUSES = new Set<OrderStatus>([
  "new",
  "confirmed",
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
]);

function parseShoeSize(variantLabel?: string): number | null {
  if (!variantLabel) return null;
  const m = variantLabel.match(/\d{2}/);
  return m ? Number(m[0]) : null;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await verifyAdminBearerToken(req.headers.get("authorization"));
    if (!admin) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const { orderId, status } = (await req.json()) as {
      orderId?: string;
      status?: OrderStatus;
    };

    if (!orderId || !status || !VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 });
    }

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json({ ok: true, mode: "client_fallback" });
    }

    await adminDb.runTransaction(async (tx) => {
      const orderRef = adminDb.doc(`orders/${orderId}`);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) {
        throw new Error("ORDER_NOT_FOUND");
      }

      const order = orderSnap.data() as Order;
      const wasCancelled = order.status === "cancelled";
      const becomingCancelled = status === "cancelled";

      // Restore stock atomically on cancellation (or re-deduct if un-cancelled)
      if (!wasCancelled && becomingCancelled && !order.stockRestored) {
        for (const it of order.items) {
          const pRef = adminDb.doc(`products/${it.productId}`);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists) continue;
          const prod = pSnap.data() as Product;
          if (prod.department === "shoes" && prod.shoeSpecs?.sizes) {
            const sizeNum = parseShoeSize(it.variantLabel);
            const entry = prod.shoeSpecs.sizes.find((s) => s.size === sizeNum);
            if (entry) {
              entry.stock += it.qty;
              prod.stock = prod.shoeSpecs.sizes.reduce((s, x) => s + x.stock, 0);
              tx.update(pRef, { stock: prod.stock, shoeSpecs: prod.shoeSpecs });
            }
          } else {
            tx.update(pRef, { stock: (prod.stock || 0) + it.qty });
          }
        }
        tx.update(orderRef, { status, stockRestored: true });
      } else if (wasCancelled && !becomingCancelled && order.stockRestored) {
        for (const it of order.items) {
          const pRef = adminDb.doc(`products/${it.productId}`);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists) continue;
          const prod = pSnap.data() as Product;
          if (prod.department === "shoes" && prod.shoeSpecs?.sizes) {
            const sizeNum = parseShoeSize(it.variantLabel);
            const entry = prod.shoeSpecs.sizes.find((s) => s.size === sizeNum);
            if (entry) {
              entry.stock = Math.max(0, entry.stock - it.qty);
              prod.stock = prod.shoeSpecs.sizes.reduce((s, x) => s + x.stock, 0);
              tx.update(pRef, { stock: prod.stock, shoeSpecs: prod.shoeSpecs });
            }
          } else {
            tx.update(pRef, { stock: Math.max(0, (prod.stock || 0) - it.qty) });
          }
        }
        tx.update(orderRef, { status, stockRestored: false });
      } else {
        tx.update(orderRef, { status });
      }
    });

    await writeAuditLog(adminDb, admin, "order.status", orderId, { status });
    return NextResponse.json({ ok: true, mode: "server" });
  } catch (err) {
    if (err instanceof Error && err.message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ error: "الأوردر غير موجود" }, { status: 404 });
    }
    return NextResponse.json({ error: "تعذر تحديث الحالة" }, { status: 500 });
  }
}
