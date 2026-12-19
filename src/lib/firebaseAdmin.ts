import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const OWNER_ADMIN_UID = (process.env.ADMIN_OWNER_UID || "").trim();

function resolveServiceAccount(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      // ignore invalid JSON
    }
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

let cachedAdminApp: App | null = null;

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(resolveServiceAccount());
}

export function getAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;
  const sa = resolveServiceAccount();
  if (!sa) return null;
  cachedAdminApp = getApps().length
    ? getApp()
    : initializeApp({ credential: cert(sa) });
  return cachedAdminApp;
}

export function getAdminAuth(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}

export function getAdminDb(): Firestore | null {
  const app = getAdminApp();
  return app ? getFirestore(app) : null;
}

export async function verifyAdminBearerToken(
  authHeader: string | null
): Promise<{ uid: string; email?: string } | null> {
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) return null;

  // Preferred path: Firebase Admin SDK (verifies signature + custom claims + admins/{uid})
  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();
  if (adminAuth && adminDb) {
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      if (
        decoded.admin === true ||
        (OWNER_ADMIN_UID && decoded.uid === OWNER_ADMIN_UID)
      ) {
        return { uid: decoded.uid, email: decoded.email };
      }
      const adminDoc = await adminDb.doc(`admins/${decoded.uid}`).get();
      if (adminDoc.exists) {
        return { uid: decoded.uid, email: decoded.email };
      }
      return null;
    } catch {
      return null;
    }
  }

  // Fallback path (before FIREBASE_PRIVATE_KEY is set): verify token via Identity Toolkit
  // AND check owner UID or admins/{uid} via Firestore REST using the caller's Bearer token.
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; customAttributes?: string }>;
    };
    const u = data.users?.[0];
    if (!u?.localId) return null;

    if (OWNER_ADMIN_UID && u.localId === OWNER_ADMIN_UID) {
      return { uid: u.localId, email: u.email };
    }

    if (u.customAttributes) {
      try {
        const claims = JSON.parse(u.customAttributes) as { admin?: boolean };
        if (claims.admin === true) {
          return { uid: u.localId, email: u.email };
        }
      } catch {
        // ignore
      }
    }

    const adminCheck = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admins/${encodeURIComponent(u.localId)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
    if (adminCheck.ok) {
      return { uid: u.localId, email: u.email };
    }
    return null;
  } catch {
    return null;
  }
}
