import type { Firestore } from "firebase-admin/firestore";

export interface AuditAdmin {
  uid: string;
  email?: string;
}

/**
 * Best-effort server-side audit log writer. Never throws so admin mutations
 * are not blocked by logging failures.
 */
export async function writeAuditLog(
  adminDb: Firestore,
  admin: AuditAdmin,
  action: string,
  target: string,
  meta?: Record<string, unknown>
): Promise<void> {
  try {
    await adminDb.collection("auditLogs").add({
      action: action.slice(0, 80),
      target: target.slice(0, 160),
      ...(meta ? { meta } : {}),
      adminUid: admin.uid,
      adminEmail: admin.email ?? "",
      createdAt: new Date().toISOString(),
    });
  } catch {
    // audit logging must never break the admin operation
  }
}
