"use client";

import { getFirebaseAuth } from "@/lib/firebase";
import { convertImageToWebP } from "@/lib/cutoutProcessor";

const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";

export const isCloudinaryConfigured = Boolean(cloudName);

const MAX_RAW_INPUT_SIZE = 25 * 1024 * 1024;
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const WEBP_RECOMPRESS_THRESHOLD = 1.5 * 1024 * 1024;
const SUPPORTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function optimizeCloudinaryUrl(url: string, width = 800): string {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }
  if (url.includes("/image/upload/f_auto")) return url;
  return url.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`
  );
}

export function extractCloudinaryPublicId(url?: string): string | undefined {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return undefined;
  }
  const afterUpload = url.split("/image/upload/")[1];
  if (!afterUpload) return undefined;
  const cleaned = afterUpload
    .replace(/^(?:[a-z]+_[^/]+,?)+\//i, "")
    .replace(/^v\d+\//, "")
    .replace(/\.[a-z0-9]+$/i, "");
  return cleaned || undefined;
}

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
        const webpDataUrl = canvas.toDataURL("image/webp", 0.86);
        if (webpDataUrl.startsWith("data:image/webp")) {
          resolve(webpDataUrl);
          return;
        }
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
  allowedFormats?: string;
  signature?: string;
  timestamp?: number;
  error?: string;
};

export async function uploadImageToCloudinary(
  file: File,
  folder: "riva-step/products" | "riva-step/cutouts" = "riva-step/products"
): Promise<{ url: string; publicId?: string; via: "cloudinary" | "local" }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("يُسمح فقط بملفات الصور");
  }
  if (file.size > MAX_RAW_INPUT_SIZE) {
    throw new Error("حجم الصورة الأصلي يجب ألا يتعدى 25 ميجابايت");
  }

  let uploadFile = file;
  if (
    uploadFile.type !== "image/webp" ||
    uploadFile.size > WEBP_RECOMPRESS_THRESHOLD
  ) {
    const isCutout = folder === "riva-step/cutouts";
    uploadFile = await convertImageToWebP(uploadFile, {
      maxDimension: isCutout ? 1000 : 1400,
      quality: isCutout ? 0.92 : 0.88,
    });
  }

  if (uploadFile.size > MAX_IMAGE_SIZE) {
    throw new Error("حجم الصورة بعد الضغط يجب ألا يتعدى 8 ميجابايت");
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
      !sig.allowedFormats ||
      !sig.signature ||
      !sig.timestamp
    ) {
      throw new Error(sig.error || "تعذر تجهيز رفع الصورة");
    }

    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("api_key", sig.apiKey);
    formData.append("folder", sig.folder);
    formData.append("allowed_formats", sig.allowedFormats);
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

    const data = (await res.json()) as {
      secure_url?: string;
      public_id?: string;
    };
    if (!data.secure_url) {
      throw new Error("تعذر استلام رابط الصورة من كلاوديناري");
    }

    return {
      url: optimizeCloudinaryUrl(data.secure_url, 900),
      publicId: data.public_id,
      via: "cloudinary",
    };
  }

  const dataUrl = await compressImageToDataUrl(uploadFile);
  return { url: dataUrl, via: "local" };
}

export async function uploadReceiptToCloudinary(file: File): Promise<string> {
  if (!SUPPORTED_TYPES.has(file.type)) {
    throw new Error("Only JPG, PNG, and WebP images are supported.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Receipt image must be under 5 MB.");
  }

  if (isCloudinaryConfigured) {
    const sigRes = await fetch("/api/cloudinary/receipt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const sig = (await sigRes.json()) as SignatureResponse;
    if (
      sigRes.ok &&
      sig.apiKey &&
      sig.cloudName &&
      sig.folder &&
      sig.allowedFormats &&
      sig.signature &&
      sig.timestamp
    ) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sig.apiKey);
      formData.append("folder", sig.folder);
      formData.append("allowed_formats", sig.allowedFormats);
      formData.append("signature", sig.signature);
      formData.append("timestamp", String(sig.timestamp));

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`,
        { method: "POST", body: formData }
      );
      if (res.ok) {
        const data = (await res.json()) as { secure_url?: string };
        if (data.secure_url) return data.secure_url;
      }
    }
  }

  return compressImageToDataUrl(file);
}

export async function deleteCloudinaryImage(publicId?: string): Promise<void> {
  if (!publicId || !isCloudinaryConfigured) return;
  try {
    const idToken = await getFirebaseAuth()?.currentUser?.getIdToken();
    if (!idToken) return;
    await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ publicId }),
    });
  } catch {
    // non-fatal cleanup
  }
}
