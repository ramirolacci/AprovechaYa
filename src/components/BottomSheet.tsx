"use client";

import { useEffect, useState, type ReactNode } from "react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Bottom Sheet reutilizable con apertura y cierre suave estilo app nativa.
 */
export function BottomSheet({
  open,
  onClose,
  maxWidthClass = "sm:max-w-md",
  children,
}: BottomSheetProps) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      const rafMount = requestAnimationFrame(() => {
        setMounted(true);
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(rafMount);
    }

    const rafHide = requestAnimationFrame(() => setVisible(false));
    const timer = setTimeout(() => setMounted(false), 260);
    return () => {
      cancelAnimationFrame(rafHide);
      clearTimeout(timer);
    };
  }, [open]);

  if (!mounted) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-colors duration-260 ease-out ${
        visible ? "bg-[#263447]/50 backdrop-blur-[1px]" : "bg-[#263447]/0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} bg-[#ECEBE6] rounded-t-[28px] sm:rounded-3xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl border border-[#DAD7CE] max-h-[90vh] overflow-y-auto transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          visible
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-full sm:translate-y-6 opacity-0 sm:scale-95"
        }`}
      >
        <div className="w-10 h-1 rounded-full bg-[#DAD7CE] mx-auto mb-3 sm:hidden" />
        {children}
      </div>
    </div>
  );
}
