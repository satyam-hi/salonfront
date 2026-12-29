"use client";

import { useCallback, useState } from "react";

export function useToasts() {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = "info", duration = 4500) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  return { toasts, addToast, removeToast };
}

export default function ToastContainer({ toasts = [], onClose }) {
  if (!toasts.length) return null;

  const styles = {
    success: "bg-emerald-900 text-emerald-50 border-emerald-700",
    error: "bg-rose-900 text-rose-50 border-rose-700",
    warning: "bg-amber-900 text-amber-50 border-amber-700",
    info: "bg-[#1E1617] text-stone-100 border-stone-700",
  };

  const icons = {
    success: "✓",
    error: "!",
    warning: "⚠",
    info: "ℹ",
  };

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          className={`flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-xl text-sm animate-fadeIn ${
            styles[t.type] || styles.info
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
            {icons[t.type] || icons.info}
          </span>
          <p className="flex-1 leading-snug">{t.message}</p>
          <button
            type="button"
            onClick={() => onClose?.(t.id)}
            className="text-white/70 hover:text-white font-bold cursor-pointer text-base leading-none"
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
