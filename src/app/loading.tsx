import React from "react";

export default function Loading() {
  return (
    <div className="min-h-[60vh] bg-cream flex flex-col items-center justify-center gap-4 px-4">
      <div className="w-10 h-10 rounded-full border-2 border-burgundy/20 border-t-burgundy animate-spin" />
      <span className="font-editorial italic text-xl text-burgundy tracking-wide">
        Riva Step
      </span>
    </div>
  );
}
