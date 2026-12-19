"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";

export interface StorefrontSelectOption<T extends string = string> {
  value: T;
  label: string;
  sublabel?: string;
  searchTerms?: string;
}

interface StorefrontSelectProps<T extends string = string> {
  value: T;
  onChange: (val: T) => void;
  options: StorefrontSelectOption<T>[];
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
  triggerClassName?: string;
  dir?: "ltr" | "rtl";
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  flipUp: boolean;
}

export function StorefrontSelect<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  searchable,
  ariaLabel,
  disabled = false,
  triggerClassName = "",
  dir = "ltr",
}: StorefrontSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const showSearch = searchable ?? options.length > 10;
  const activeOption = options.find((opt) => opt.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.sublabel || ""} ${opt.searchTerms || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16);

    let left = rect.left;
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - width - 8);
    }
    if (left < 8) left = 8;

    const estimatedHeight = Math.min(
      options.length * 40 + (showSearch ? 52 : 12),
      300
    );
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const flipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    setCoords({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      flipUp,
    });
  }, [options.length, showSearch]);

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
      setQuery("");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
      }
    };

    const onScroll = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      // Keep the menu open while the page scrolls; just follow the trigger.
      updatePosition();
    };

    const onResize = () => {
      // Mobile keyboards trigger a resize when the search field focuses;
      // keep the menu open and realign it instead of closing it.
      updatePosition();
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
  }, [open, updatePosition]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        dir={dir}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          setOpen((prev) => {
            if (prev) setQuery("");
            return !prev;
          });
        }}
        className={`w-full h-11 px-3.5 bg-cream border text-sm text-ink flex items-center justify-between gap-2 transition cursor-pointer hover:border-burgundy/60 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
          open ? "border-burgundy ring-2 ring-burgundy/10" : "border-border"
        } ${triggerClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <span className="truncate font-medium">
            {activeOption ? activeOption.label : placeholder}
          </span>
          {activeOption?.sublabel && (
            <span className="text-xs text-ink-muted font-num shrink-0">
              {activeOption.sublabel}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-burgundy" : ""
          }`}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                ref={menuRef}
                role="listbox"
                dir={dir}
                initial={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipUp ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  transformOrigin: coords.flipUp ? "bottom center" : "top center",
                }}
                className={`z-[140] bg-card border border-border shadow-[0_18px_40px_rgba(34,17,21,0.16)] overflow-hidden ${
                  coords.flipUp ? "-translate-y-full" : ""
                }`}
              >
                {showSearch && (
                  <div className="p-2 border-b border-border/80 bg-cream/60">
                    <div className="relative">
                      <Search
                        className={`w-3.5 h-3.5 text-ink-muted absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                          dir === "rtl" ? "right-2.5" : "left-2.5"
                        }`}
                      />
                      <input
                        ref={searchInputRef}
                        type="text"
                        dir={dir}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className={`w-full h-8 bg-card border border-border text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-burgundy ${
                          dir === "rtl" ? "pr-8 pl-2.5" : "pl-8 pr-2.5"
                        }`}
                      />
                    </div>
                  </div>
                )}

                <div className="p-1.5 max-h-60 overflow-y-auto no-scrollbar space-y-0.5">
                  {filteredOptions.length === 0 ? (
                    <p className="py-4 text-center text-xs text-ink-muted">
                      No matching options
                    </p>
                  ) : (
                    filteredOptions.map((opt) => {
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
                            setQuery("");
                          }}
                          className={`w-full px-3 py-2 text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                            dir === "rtl" ? "text-right" : "text-left"
                          } ${
                            selected
                              ? "bg-burgundy/10 text-burgundy font-semibold"
                              : "text-ink hover:bg-cream"
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2 min-w-0 flex-1">
                            <span className="truncate">{opt.label}</span>
                            {opt.sublabel && (
                              <span
                                className={`text-[11px] font-num shrink-0 ${
                                  selected ? "text-burgundy" : "text-ink-muted"
                                }`}
                              >
                                {opt.sublabel}
                              </span>
                            )}
                          </span>
                          {selected && (
                            <Check className="w-3.5 h-3.5 text-burgundy shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
