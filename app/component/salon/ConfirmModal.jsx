"use client";

import { useEffect, useState } from "react";

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary", // "primary" | "danger" | "warning"
  showReasonInput = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Enter reason...",
  reasonRequired = false,
  initialReason = "",
  loading = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState(initialReason);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason(initialReason);
      setError("");
    }
  }, [open, initialReason]);

  if (!open) return null;

  const btnStyles = {
    primary: "bg-[#B84A62] hover:bg-[#9D3B51] text-white",
    danger: "bg-rose-600 hover:bg-rose-700 text-white",
    warning: "bg-amber-600 hover:bg-amber-700 text-white",
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (showReasonInput && reasonRequired && trimmed.length < 3) {
      setError("Please provide a reason (at least 3 characters).");
      return;
    }
    setError("");
    onConfirm?.(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#EDE4E0] space-y-4 animate-fadeIn"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#1E1617]">{title}</h3>
            {description && (
              <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-2xl text-stone-400 hover:text-stone-700 leading-none cursor-pointer"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {showReasonInput && (
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              {reasonLabel} {reasonRequired && <span className="text-rose-600">*</span>}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
              placeholder={reasonPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
              autoFocus
            />
            {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-50 cursor-pointer ${
              btnStyles[variant] || btnStyles.primary
            }`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
