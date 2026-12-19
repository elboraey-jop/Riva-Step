#!/usr/bin/env node
/**
 * Grant (or revoke) admin access for a Firebase Auth user.
 *
 * Usage:
 *   node scripts/grant-admin.mjs <uid-or-email>
 *   node scripts/grant-admin.mjs <uid-or-email> --revoke
 *
 * Requires Firebase Admin credentials via environment variables or .env.local:
 *   FIREBASE_SERVICE_ACCOUNT_JSON  (or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { cert, getApp, getApps, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const parsed = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const idx = line.indexOf("=");
    if (idx <= 0 || line.trimStart().startsWith("#")) continue;
    parsed[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return parsed;
}

const fileEnv = loadEnvLocal();
const env = (key) => process.env[key] || fileEnv[key] || "";

function buildServiceAccount() {
  const raw = env("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
      }
    } catch {
      // fall through
    }
  }
  const projectId =
    env("FIREBASE_PROJECT_ID") ||
    env("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  const clientEmail = env("FIREBASE_CLIENT_EMAIL");
  const privateKey = env("FIREBASE_PRIVATE_KEY")?.replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

const target = process.argv[2];
const revoke = process.argv.includes("--revoke");
if (!target) {
  console.error("Usage: node scripts/grant-admin.mjs <uid-or-email> [--revoke]");
  process.exit(1);
}

const sa = buildServiceAccount();
if (!sa) {
  console.error("Missing Firebase Admin credentials (FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY).");
  process.exit(1);
}

const app = getApps().length ? getApp() : initializeApp({ credential: cert(sa) });
const auth = getAuth(app);
const db = getFirestore(app);

let user;
try {
  user = target.includes("@")
    ? await auth.getUserByEmail(target)
    : await auth.getUser(target);
} catch (err) {
  console.error("User not found:", err?.code || err?.message || err);
  process.exit(1);
}

const nextClaims = { ...(user.customClaims || {}) };
if (revoke) {
  delete nextClaims.admin;
} else {
  nextClaims.admin = true;
}

await auth.setCustomUserClaims(user.uid, nextClaims);

const markerRef = db.doc(`admins/${user.uid}`);
if (revoke) {
  await markerRef.delete().catch(() => undefined);
  await db.collection("auditLogs").add({
    action: "admin.revoke",
    target: user.uid,
    adminUid: "cli-script",
    adminEmail: "cli-script",
    createdAt: new Date().toISOString(),
  }).catch(() => undefined);
  console.log(`Revoked admin access for ${user.email || user.uid} (${user.uid}).`);
} else {
  await markerRef.set(
    {
      role: "admin",
      email: user.email || "",
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  await db.collection("auditLogs").add({
    action: "admin.grant",
    target: user.uid,
    adminUid: "cli-script",
    adminEmail: "cli-script",
    createdAt: new Date().toISOString(),
  }).catch(() => undefined);
  console.log(`Granted admin access for ${user.email || user.uid} (${user.uid}). Ask the user to refresh/sign in again to get a fresh token.`);
}
process.exit(0);
