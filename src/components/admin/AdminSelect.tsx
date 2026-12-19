"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export interface AdminSelectOption<T extends string = string> {
  value: T;
  label: string;
  dotClass?: string;
  badgeClass?: string;
}

interface AdminSelectProps<T extends string = string> {
  value: T;
  onChange: (val: T) => void;
  options: AdminSelectOption<T>[];
  variant?: "field" | "pill";
  triggerClassName?: string;
  menuMinWidth?: number;
  ariaLabel?: string;
  disabled?: boolean;
  placeholder?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  flipUp: boolean;
}

export function AdminSelect<T extends string = string>({
  value,
  onChange,
  options,
  variant = "field",
  triggerClassName = "",
  menuMinWidth,
  ariaLabel,
  disabled = false,
  placeholder = "اختر...",
}: AdminSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeOption = options.find((opt) => opt.value === value);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const desiredWidth = Math.max(
      rect.width,
      menuMinWidth ?? (variant === "pill" ? 168 : rect.width)
    );
    const width = Math.min(desiredWidth, window.innerWidth - 16);

    // Align right edge of menu with right edge of trigger (RTL-friendly)
    let left = rect.right - width;
    if (left < 8) left = 8;
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - width - 8);
    }

    const estimatedHeight = Math.min(options.length * 38 + 16, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const flipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    setCoords({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      flipUp,
    });
  }, [menuMinWidth, options.length, variant]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onScroll = (e: Event) => {
      if (
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onResize = () => {
      setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const baseTriggerClass =
    variant === "pill"
      ? `inline-flex items-center justify-between gap-1.5 h-8 px-3 rounded-full text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
          activeOption?.badgeClass || "bg-cream text-ink border-border"
        } ${triggerClassName}`
      : `w-full h-10 px-3 rounded-xl bg-cream/60 border border-border text-xs font-medium text-ink flex items-center justify-between gap-2 transition cursor-pointer hover:border-burgundy/50 focus:outline-none focus:border-burgundy disabled:opacity-50 disabled:cursor-not-allowed ${
          open ? "border-burgundy ring-2 ring-burgundy/10" : ""
        } ${triggerClassName}`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={baseTriggerClass}
      >
        <span className="flex items-center gap-1.5 truncate">
          {activeOption?.dotClass && (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${activeOption.dotClass}`}
            />
          )}
          <span className="truncate">{activeOption?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          } ${variant === "pill" ? "opacity-75" : "text-ink-muted"}`}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                ref={menuRef}
                role="listbox"
                dir="rtl"
                initial={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipUp ? 4 : -4, scale: 0.97 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  transformOrigin: coords.flipUp ? "bottom center" : "top center",
                }}
                className={`z-[140] rounded-2xl bg-card border border-border/90 shadow-[0_18px_40px_rgba(34,17,21,0.16)] p-1.5 max-h-64 overflow-y-auto no-scrollbar font-arabic ${
                  coords.flipUp ? "-translate-y-full" : ""
                }`}
              >
                <div className="space-y-0.5">
                  {options.map((opt) => {
                    const selected = opt.value === value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 text-right transition cursor-pointer ${
                          selected
                            ? "bg-burgundy/10 text-burgundy font-bold"
                            : "text-ink hover:bg-cream font-medium"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {opt.dotClass && (
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`}
                            />
                          )}
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-burgundy shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
