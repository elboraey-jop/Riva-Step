"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Loader2, Paintbrush, Undo2, X } from "lucide-react";
import type { Department } from "@/types/store";

interface CutoutEditorModalProps {
  open: boolean;
  department: Department;
  originalCanvas: HTMLCanvasElement | null;
  cutoutCanvas: HTMLCanvasElement | null;
  saving: boolean;
  statusText?: string;
  onCancel: () => void;
  onConfirm: (editedCanvas: HTMLCanvasElement) => void;
}

const MAX_UNDO_STEPS = 15;

export function CutoutEditorModal({
  open,
  department,
  originalCanvas,
  cutoutCanvas,
  saving,
  statusText,
  onCancel,
  onConfirm,
}: CutoutEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const [mode, setMode] = useState<"erase" | "restore">("erase");
  const [brushSize, setBrushSize] = useState(42);
  const [undoCount, setUndoCount] = useState(0);

  useEffect(() => {
    if (!open || !cutoutCanvas || !canvasRef.current) return;
    const display = canvasRef.current;
    display.width = cutoutCanvas.width;
    display.height = cutoutCanvas.height;
    const ctx = display.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, display.width, display.height);
    ctx.drawImage(cutoutCanvas, 0, 0);
    historyRef.current = [];
    setUndoCount(0);
    setMode("erase");
  }, [open, cutoutCanvas]);

  const getCanvasPoint = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    },
    []
  );

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current = [
      ...historyRef.current.slice(-(MAX_UNDO_STEPS - 1)),
      snapshot,
    ];
    setUndoCount(historyRef.current.length);
  }, []);

  const applyBrushAt = useCallback(
    (x: number, y: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const radius = brushSize / 2;
      if (mode === "erase") {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (originalCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(originalCanvas, 0, 0);
        ctx.restore();
      }
    },
    [brushSize, mode, originalCanvas]
  );

  const applyStroke = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(2, brushSize * 0.22);
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        applyBrushAt(from.x + dx * t, from.y + dy * t);
      }
    },
    [applyBrushAt, brushSize]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (saving) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pushHistory();
    drawingRef.current = true;
    lastPointRef.current = pt;
    applyBrushAt(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || saving) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;
    if (lastPointRef.current) {
      applyStroke(lastPointRef.current, pt);
    } else {
      applyBrushAt(pt.x, pt.y);
    }
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const prev = historyRef.current.pop();
    if (prev) {
      ctx.putImageData(prev, 0, 0);
      setUndoCount(historyRef.current.length);
    }
  };

  const handleConfirm = () => {
    if (!canvasRef.current || saving) return;
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvasRef.current.width;
    exportCanvas.height = canvasRef.current.height;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(canvasRef.current, 0, 0);
    onConfirm(exportCanvas);
  };

  if (!open || !cutoutCanvas) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-ink/70 backdrop-blur-xs"
    >
      <div className="bg-cream rounded-2xl border border-border max-w-2xl w-full p-4 sm:p-5 shadow-2xl space-y-3.5 max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-border">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-ink">
              تنظيف الصورة المفرغة ({department === "bags" ? "شنطة" : "شوز"})
            </h3>
            <p className="text-[11px] text-ink-muted mt-0.5">
              لو في أي جزء من الخلفية لسه ظاهر، امسحه بالفرشاة وبعدها اضغط تأكيد — هيتم القص والضبط تلقائياً
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted hover:text-burgundy shrink-0 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Checkerboard Canvas Stage */}
        <div
          className="relative flex-1 min-h-[260px] max-h-[58vh] rounded-xl border border-border overflow-hidden flex items-center justify-center p-2"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #ebe4dc 25%, transparent 25%), linear-gradient(-45deg, #ebe4dc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ebe4dc 75%), linear-gradient(-45deg, transparent 75%, #ebe4dc 75%)",
            backgroundSize: "18px 18px",
            backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
            backgroundColor: "#faf6f1",
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`max-h-[54vh] max-w-full w-auto h-auto object-contain touch-none select-none ${
              mode === "erase" ? "cursor-crosshair" : "cursor-cell"
            }`}
          />
        </div>

        {/* Tools Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => setMode("erase")}
              className={`h-8 px-3 rounded-full font-semibold flex items-center gap-1.5 border transition ${
                mode === "erase"
                  ? "bg-burgundy text-cream border-burgundy"
                  : "bg-cream text-ink border-border hover:border-burgundy"
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>ممحاة</span>
            </button>
            <button
              type="button"
              disabled={saving || !originalCanvas}
              onClick={() => setMode("restore")}
              className={`h-8 px-3 rounded-full font-semibold flex items-center gap-1.5 border transition ${
                mode === "restore"
                  ? "bg-burgundy text-cream border-burgundy"
                  : "bg-cream text-ink border-border hover:border-burgundy"
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>استعادة</span>
            </button>
            <button
              type="button"
              disabled={saving || undoCount === 0}
              onClick={handleUndo}
              className="h-8 px-2.5 rounded-full bg-cream border border-border text-ink hover:border-burgundy disabled:opacity-35 flex items-center gap-1 font-medium transition"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
          </div>

          <label className="flex items-center gap-2 text-[11px] font-medium text-ink-muted">
            <span>حجم الفرشاة</span>
            <input
              type="range"
              min={12}
              max={100}
              value={brushSize}
              disabled={saving}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-24 sm:w-28 accent-burgundy"
            />
            <span className="font-num text-ink w-6 text-center">{brushSize}</span>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirm}
            className="flex-1 h-11 rounded-full bg-burgundy text-cream text-xs font-bold flex items-center justify-center gap-2 hover:bg-burgundy-deep disabled:opacity-60 transition"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {saving ? statusText || "جاري الضبط والرفع..." : "تأكيد ورفع للهيرو"}
            </span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="h-11 px-5 rounded-full bg-card border border-border text-ink text-xs font-semibold hover:border-burgundy disabled:opacity-50 transition"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
