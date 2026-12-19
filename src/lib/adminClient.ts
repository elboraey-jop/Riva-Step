"use client";

import { getFirebaseAuth } from "@/lib/firebase";

export interface AdminVerifyResult {
  isAdmin: boolean;
  uid?: string;
  email?: string | null;
}

export async function verifyAdminSession(): Promise<AdminVerifyResult> {
  const user = getFirebaseAuth()?.currentUser;
  if (!user) return { isAdmin: false };
  try {
    const token = await user.getIdToken();
    const res = await fetch("/api/admin/verify", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return { isAdmin: false };
    const data = (await res.json()) as AdminVerifyResult;
    return {
      isAdmin: Boolean(data.isAdmin),
      uid: data.uid,
      email: data.email ?? null,
    };
  } catch {
    return { isAdmin: false };
  }
}

/**
 * Fire-and-forget audit logger for admin mutations performed from the client.
 * The server verifies the admin bearer token before writing to `auditLogs`.
 */
export async function logAdminAction(
  action: string,
  target: string,
  meta?: Record<string, unknown>
): Promise<void> {
  try {
    const token = await getFirebaseAuth()?.currentUser?.getIdToken();
    if (!token) return;
    await fetch("/api/admin/audit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, target, meta }),
      cache: "no-store",
    });
  } catch {
    // audit logging is best-effort and must never block admin UX
  }
}
