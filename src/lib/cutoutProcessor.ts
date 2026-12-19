import type { Department } from "@/types/store";

export interface ProcessedCutoutResult {
  file: File;
  hookAnchorX?: number;
  autoRemovedBackground: boolean;
}

export interface PreparedCutout {
  originalCanvas: HTMLCanvasElement;
  cutoutCanvas: HTMLCanvasElement;
  autoRemovedBackground: boolean;
}

const MAX_EDIT_DIMENSION = 1200;
const MAX_OUTPUT_DIMENSION = 1000;
const HALO_ALPHA_THRESHOLD = 18;
const BBOX_ALPHA_THRESHOLD = 24;

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image."));
    };
    img.src = url;
  });
}

function hasExistingTransparency(img: HTMLImageElement): boolean {
  const sampleMax = 160;
  const scale = Math.min(
    1,
    sampleMax / Math.max(img.naturalWidth, img.naturalHeight, 1)
  );
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const totalPixels = w * h;
  if (totalPixels === 0) return false;

  let transparentCount = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 245) transparentCount += 1;
  }

  const cornerCoords = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
  ];
  const transparentCorners = cornerCoords.filter(([cx, cy]) => {
    const idx = (cy * w + cx) * 4 + 3;
    return data[idx] < 200;
  }).length;

  return transparentCorners >= 3 && transparentCount / totalPixels > 0.08;
}

function canvasToCutoutFile(canvas: HTMLCanvasElement): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === "image/webp") {
          resolve(
            new File([webpBlob], `cutout-${Date.now()}.webp`, {
              type: "image/webp",
            })
          );
          return;
        }
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            reject(new Error("Could not export processed cutout."));
            return;
          }
          resolve(
            new File([pngBlob], `cutout-${Date.now()}.png`, {
              type: "image/png",
            })
          );
        }, "image/png");
      },
      "image/webp",
      0.92
    );
  });
}

export async function convertImageToWebP(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<File> {
  const maxDimension = options?.maxDimension ?? 1400;
  const quality = options?.quality ?? 0.88;

  try {
    const img = await loadImageFromBlob(file);
    const scale = Math.min(
      1,
      maxDimension / Math.max(img.naturalWidth, img.naturalHeight, 1)
    );
    const outW = Math.max(1, Math.round(img.naturalWidth * scale));
    const outH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, outW, outH);

    const webpBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/webp", quality);
    });

    if (!webpBlob || webpBlob.type !== "image/webp") {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || `image-${Date.now()}`;
    return new File([webpBlob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export async function prepareCutoutForEditing(
  file: File,
  onStatus?: (msg: string) => void
): Promise<PreparedCutout> {
  onStatus?.("جاري فحص الصورة...");
  const sourceImg = await loadImageFromBlob(file);
  const alreadyTransparent = hasExistingTransparency(sourceImg);

  const srcW = sourceImg.naturalWidth;
  const srcH = sourceImg.naturalHeight;
  const workScale = Math.min(1, MAX_EDIT_DIMENSION / Math.max(srcW, srcH, 1));
  const workW = Math.max(1, Math.round(srcW * workScale));
  const workH = Math.max(1, Math.round(srcH * workScale));

  const originalCanvas = document.createElement("canvas");
  originalCanvas.width = workW;
  originalCanvas.height = workH;
  const origCtx = originalCanvas.getContext("2d");
  if (!origCtx) {
    throw new Error("Canvas context unavailable.");
  }
  origCtx.imageSmoothingEnabled = true;
  origCtx.imageSmoothingQuality = "high";
  origCtx.drawImage(sourceImg, 0, 0, workW, workH);

  let workingImg = sourceImg;
  let autoRemovedBackground = false;

  if (!alreadyTransparent) {
    onStatus?.("جاري تفريغ الخلفية بدقة عالية...");
    const { removeBackground } = await import("@imgly/background-removal");
    const removedBlob = await removeBackground(file, {
      model: "isnet",
      output: { format: "image/png" },
    });
    workingImg = await loadImageFromBlob(removedBlob);
    autoRemovedBackground = true;
  }

  onStatus?.("جاري تنظيف الحواف...");

  const cutoutCanvas = document.createElement("canvas");
  cutoutCanvas.width = workW;
  cutoutCanvas.height = workH;
  const cutCtx = cutoutCanvas.getContext("2d", { willReadFrequently: true });
  if (!cutCtx) {
    throw new Error("Canvas context unavailable.");
  }
  cutCtx.imageSmoothingEnabled = true;
  cutCtx.imageSmoothingQuality = "high";
  cutCtx.drawImage(workingImg, 0, 0, workW, workH);

  const imageData = cutCtx.getImageData(0, 0, workW, workH);
  const pixels = imageData.data;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < HALO_ALPHA_THRESHOLD) {
      pixels[i] = 0;
    }
  }
  cutCtx.putImageData(imageData, 0, 0);

  return {
    originalCanvas,
    cutoutCanvas,
    autoRemovedBackground,
  };
}

export async function finalizeCutoutCanvas(
  cutoutCanvas: HTMLCanvasElement,
  department: Department
): Promise<{ file: File; hookAnchorX?: number }> {
  const workW = cutoutCanvas.width;
  const workH = cutoutCanvas.height;
  const workCtx = cutoutCanvas.getContext("2d", { willReadFrequently: true });
  if (!workCtx) {
    throw new Error("Canvas context unavailable.");
  }

  const imageData = workCtx.getImageData(0, 0, workW, workH);
  const pixels = imageData.data;

  let minX = workW;
  let minY = workH;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < workH; y += 1) {
    const rowOffset = y * workW * 4;
    for (let x = 0; x < workW; x += 1) {
      const alphaIdx = rowOffset + x * 4 + 3;
      const a = pixels[alphaIdx];
      if (a < HALO_ALPHA_THRESHOLD) {
        pixels[alphaIdx] = 0;
        continue;
      }
      if (a >= BBOX_ALPHA_THRESHOLD) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  workCtx.putImageData(imageData, 0, 0);

  if (maxX < minX || maxY < minY) {
    minX = 0;
    minY = 0;
    maxX = workW - 1;
    maxY = workH - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  // Department-specific studio framing
  const padLeft = Math.round(cropW * (department === "bags" ? 0.06 : 0.08));
  const padRight = Math.round(cropW * (department === "bags" ? 0.06 : 0.08));
  const padTop = Math.round(cropH * (department === "bags" ? 0.02 : 0.08));
  const padBottom = Math.round(cropH * (department === "bags" ? 0.06 : 0.08));

  const rawOutW = cropW + padLeft + padRight;
  const rawOutH = cropH + padTop + padBottom;
  const outScale = Math.min(
    1,
    MAX_OUTPUT_DIMENSION / Math.max(rawOutW, rawOutH, 1)
  );

  const outW = Math.max(1, Math.round(rawOutW * outScale));
  const outH = Math.max(1, Math.round(rawOutH * outScale));

  const outCanvas = document.createElement("canvas");
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) {
    throw new Error("Output canvas context unavailable.");
  }

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = "high";
  outCtx.drawImage(
    cutoutCanvas,
    minX,
    minY,
    cropW,
    cropH,
    Math.round(padLeft * outScale),
    Math.round(padTop * outScale),
    Math.round(cropW * outScale),
    Math.round(cropH * outScale)
  );

  // Compute exact hook anchor for bags by inspecting the top 4% band (handle peak)
  let hookAnchorX: number | undefined;
  if (department === "bags") {
    const bandHeight = Math.max(2, Math.round(cropH * 0.04));
    const bandEndY = Math.min(maxY, minY + bandHeight - 1);
    let weightedSumX = 0;
    let totalWeight = 0;

    for (let y = minY; y <= bandEndY; y += 1) {
      const rowOffset = y * workW * 4;
      for (let x = minX; x <= maxX; x += 1) {
        const a = pixels[rowOffset + x * 4 + 3];
        if (a >= BBOX_ALPHA_THRESHOLD) {
          weightedSumX += x * a;
          totalWeight += a;
        }
      }
    }

    if (totalWeight > 0) {
      const peakXInWork = weightedSumX / totalWeight;
      const peakXInRawOut = peakXInWork - minX + padLeft;
      const pct = (peakXInRawOut / rawOutW) * 100;
      const clamped = Math.max(25, Math.min(75, pct));
      hookAnchorX = Math.round(clamped * 10) / 10;
    } else {
      hookAnchorX = 50;
    }
  }

  const outputFile = await canvasToCutoutFile(outCanvas);
  return { file: outputFile, hookAnchorX };
}

export async function processHeroCutoutImage(
  file: File,
  department: Department,
  onStatus?: (msg: string) => void
): Promise<ProcessedCutoutResult> {
  const prepared = await prepareCutoutForEditing(file, onStatus);
  onStatus?.("جاري ضبط الأبعاد والقص للهيرو...");
  const finalized = await finalizeCutoutCanvas(
    prepared.cutoutCanvas,
    department
  );
  return {
    file: finalized.file,
    hookAnchorX: finalized.hookAnchorX,
    autoRemovedBackground: prepared.autoRemovedBackground,
  };
}
