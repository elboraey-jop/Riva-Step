"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";

export function ToastBanner() {
  const { toastMessage } = useRivaStore();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="fixed bottom-18 lg:bottom-6 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-2rem)] max-w-sm pointer-events-none no-print"
        >
          <div className="bg-burgundy-deep text-cream border border-gold/30 shadow-xl rounded-full px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-medium">
            <Check className="w-3.5 h-3.5 text-gold-light shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
