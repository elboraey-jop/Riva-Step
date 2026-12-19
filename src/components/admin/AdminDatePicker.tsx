"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const AR_WEEKDAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

function toYMD(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseYMD(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "");
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function AdminDatePicker({
  value,
  onChange,
  placeholder = "اختر التاريخ",
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const today = useMemo(() => new Date(), []);
  const parsed = parseYMD(value);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"top" | "bottom">("top");
  const [view, setView] = useState(() => {
    const base = parsed ?? {
      year: today.getFullYear(),
      month: today.getMonth(),
      day: today.getDate(),
    };
    return { year: base.year, month: base.month };
  });
  const rootRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const updatePlacement = () => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom;
      const needed = 320;
      setPlacement(
        spaceAbove >= needed || spaceAbove >= spaceBelow ? "top" : "bottom"
      );
    };
    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);
    return () => {
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open) {
      const base = parsed ?? {
        year: today.getFullYear(),
        month: today.getMonth(),
        day: today.getDate(),
      };
      setView({ year: base.year, month: base.month });
    }
    setOpen((p) => !p);
  };

  const goMonth = (delta: number) => {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const firstOffset =
    (new Date(view.year, view.month, 1).getDay() + 1) % 7;

  const todayYMD = toYMD(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const displayText = parsed
    ? `${parsed.day} ${AR_MONTHS[parsed.month]} ${parsed.year}`
    : "";

  const selectDay = (day: number) => {
    onChange(toYMD(view.year, view.month, day));
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`h-8 px-2.5 rounded-lg border font-num text-left inline-flex items-center gap-2 transition cursor-pointer ${
          open
            ? "bg-card border-burgundy text-ink"
            : "bg-card border-border text-ink hover:border-burgundy/60"
        }`}
      >
        <CalendarDays className="w-3.5 h-3.5 text-burgundy shrink-0" />
        <span className={displayText ? "text-ink" : "text-ink-muted"}>
          {displayText || placeholder}
        </span>
        {value && (
          <span
            role="button"
            tabIndex={0}
            aria-label="مسح التاريخ"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onChange("");
              }
            }}
            className="w-4 h-4 rounded-full bg-cream text-ink-muted hover:text-burgundy inline-flex items-center justify-center shrink-0"
          >
            <X className="w-2.5 h-2.5" />
          </span>
        )}
      </button>

      {open && (
        <div
          dir="rtl"
          role="dialog"
          aria-label="اختيار التاريخ"
          className={`absolute right-0 z-50 w-[268px] p-3 rounded-2xl bg-card border border-border shadow-xl ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/70">
            <button
              type="button"
              onClick={() => goMonth(-1)}
              aria-label="الشهر السابق"
              className="w-7 h-7 rounded-full border border-border bg-cream/70 text-ink-muted hover:text-burgundy hover:border-burgundy/50 flex items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-ink">
              {AR_MONTHS[view.month]} {view.year}
            </span>
            <button
              type="button"
              onClick={() => goMonth(1)}
              aria-label="الشهر التالي"
              className="w-7 h-7 rounded-full border border-border bg-cream/70 text-ink-muted hover:text-burgundy hover:border-burgundy/50 flex items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 pt-2.5 pb-1">
            {AR_WEEKDAYS.map((d) => (
              <span
                key={d}
                className="text-center text-[9px] font-semibold text-ink-muted/80 select-none"
              >
                {d.slice(0, 3)}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstOffset }).map((_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const ymd = toYMD(view.year, view.month, day);
              const isSelected = value === ymd;
              const isToday = todayYMD === ymd;
              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`h-7 rounded-lg text-[11px] font-num font-semibold transition cursor-pointer ${
                    isSelected
                      ? "bg-burgundy text-cream shadow-sm"
                      : isToday
                        ? "bg-blush/60 text-burgundy border border-burgundy/40"
                        : "text-ink hover:bg-cream"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2.5 mt-1 border-t border-border/70">
            <button
              type="button"
              onClick={() => {
                onChange(todayYMD);
                setOpen(false);
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-burgundy bg-blush/40 hover:bg-blush/70 transition cursor-pointer"
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-ink-muted hover:text-burgundy transition cursor-pointer"
            >
              مسح التاريخ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
