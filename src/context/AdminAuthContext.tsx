"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { verifyAdminSession } from "@/lib/adminClient";

const PREVIEW_SESSION_KEY = "riva_admin_preview_session";

export interface AdminUser {
  email: string;
  uid: string;
}

interface AdminAuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  authMode: "firebase" | "preview";
  previewEnabled: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginPreviewQuick: () => void;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(
  undefined
);

function mapFirebaseAuthError(code?: string): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة";
    case "auth/invalid-email":
      return "صيغة البريد الإلكتروني غير صحيحة";
    case "auth/too-many-requests":
      return "تم تجاوز عدد المحاولات، يرجى الانتظار قليلاً";
    case "auth/network-request-failed":
      return "تعذر الاتصال بالشبكة، تأكد من الإنترنت";
    case "auth/user-disabled":
      return "تم إيقاف هذا الحساب";
    default:
      return "تعذر تسجيل الدخول، تأكد من البيانات والمحاولة مرة أخرى";
  }
}

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const authMode: "firebase" | "preview" = isFirebaseConfigured
    ? "firebase"
    : "preview";
  // Local preview mode is strictly development-only. Production always requires
  // Firebase Authentication + server-verified admin authorization.
  const previewAllowed =
    !isFirebaseConfigured && process.env.NODE_ENV !== "production";

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const timer = setTimeout(() => {
        if (!previewAllowed) {
          setLoading(false);
          return;
        }
        try {
          const raw = window.sessionStorage.getItem(PREVIEW_SESSION_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as AdminUser;
            if (parsed?.email) setUser(parsed);
          }
        } catch {
          // ignore
        } finally {
          setLoading(false);
        }
      }, 0);
      return () => clearTimeout(timer);
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      const timer = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(timer);
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      const verified = await verifyAdminSession();
      if (verified.isAdmin) {
        setUser({
          email: fbUser.email ?? verified.email ?? "admin@rivastep.eg",
          uid: fbUser.uid,
        });
      } else {
        setUser(null);
        try {
          await signOut(auth);
        } catch {
          // ignore sign-out errors after a failed authorization check
        }
      }
      setLoading(false);
    });

    return () => unsub();
  }, [previewAllowed]);

  const login = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        throw new Error("أدخل بريداً إلكترونياً صحيحاً");
      }
      if (!password || password.length < 4) {
        throw new Error("كلمة المرور يجب ألا تقل عن 4 أحرف");
      }

      if (!isFirebaseConfigured) {
        if (!previewAllowed) {
          throw new Error("إعدادات Firebase غير مكتملة على هذا النشر");
        }
        const previewUser: AdminUser = {
          email: cleanEmail,
          uid: "preview-admin",
        };
        try {
          window.sessionStorage.setItem(
            PREVIEW_SESSION_KEY,
            JSON.stringify(previewUser)
          );
        } catch {
          // ignore
        }
        setUser(previewUser);
        return;
      }

      const auth = getFirebaseAuth();
      if (!auth) {
        throw new Error("إعدادات Firebase غير مكتملة");
      }

      try {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } catch (err: unknown) {
        const fbCode =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: string }).code)
            : undefined;
        throw new Error(mapFirebaseAuthError(fbCode));
      }

      const verified = await verifyAdminSession();
      if (!verified.isAdmin) {
        try {
          await signOut(auth);
        } catch {
          // ignore
        }
        throw new Error("هذا الحساب لا يملك صلاحية الدخول للوحة الإدارة");
      }
    },
    [previewAllowed]
  );

  const loginPreviewQuick = useCallback(() => {
    if (isFirebaseConfigured || !previewAllowed) return;
    const previewUser: AdminUser = {
      email: "admin@rivastep.eg",
      uid: "preview-admin",
    };
    try {
      window.sessionStorage.setItem(
        PREVIEW_SESSION_KEY,
        JSON.stringify(previewUser)
      );
    } catch {
      // ignore
    }
    setUser(previewUser);
  }, [previewAllowed]);

  const logout = useCallback(async () => {
    if (!isFirebaseConfigured) {
      try {
        window.sessionStorage.removeItem(PREVIEW_SESSION_KEY);
      } catch {
        // ignore
      }
      setUser(null);
      return;
    }
    const auth = getFirebaseAuth();
    if (auth) {
      await signOut(auth);
    }
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        loading,
        authMode,
        previewEnabled: previewAllowed,
        login,
        loginPreviewQuick,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}
