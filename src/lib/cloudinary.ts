"use client";

import { getFirebaseAuth } from "@/lib/firebase";

const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";

export const isCloudinaryConfigured = Boolean(cloudName);

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const SUPPORTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const keepPng = file.type === "image/png";
        resolve(
          keepPng
            ? canvas.toDataURL("image/png")
            : canvas.toDataURL("image/jpeg", 0.82)
        );
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

type SignatureResponse = {
  apiKey?: string;
  cloudName?: string;
  folder?: string;
  signature?: string;
  timestamp?: number;
  error?: string;
};

export async function uploadImageToCloudinary(
  file: File,
  folder: "riva-step/products" | "riva-step/cutouts" = "riva-step/products"
): Promise<{ url: string; via: "cloudinary" | "local" }> {
  if (!SUPPORTED_TYPES.has(file.type)) {
    throw new Error("يُسمح فقط بصور JPG و PNG و WebP");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("حجم الصورة يجب ألا يتعدى 8 ميجابايت");
  }

  if (isCloudinaryConfigured) {
    const idToken = await getFirebaseAuth()?.currentUser?.getIdToken();
    if (!idToken) {
      throw new Error("يجب تسجيل الدخول بحساب الإدارة أولاً");
    }

    const sigRes = await fetch("/api/cloudinary/signature", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ folder }),
    });

    const sig = (await sigRes.json()) as SignatureResponse;
    if (
      !sigRes.ok ||
      !sig.apiKey ||
      !sig.cloudName ||
      !sig.folder ||
      !sig.signature ||
      !sig.timestamp
    ) {
      throw new Error(sig.error || "تعذر تجهيز رفع الصورة");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sig.apiKey);
    formData.append("folder", sig.folder);
    formData.append("signature", sig.signature);
    formData.append("timestamp", String(sig.timestamp));

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!res.ok) {
      throw new Error(`فشل رفع الصورة على كلاوديناري (${res.status})`);
    }

    const data = (await res.json()) as { secure_url?: string };
    if (!data.secure_url) {
      throw new Error("تعذر استلام رابط الصورة من كلاوديناري");
    }

    return { url: data.secure_url, via: "cloudinary" };
  }

  const dataUrl = await compressImageToDataUrl(file);
  return { url: dataUrl, via: "local" };
}
