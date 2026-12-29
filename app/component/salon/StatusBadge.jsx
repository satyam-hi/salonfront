"use client";

import { statusColorClasses, formatStatusLabel } from "@/lib/api";

export default function StatusBadge({ status, label }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${statusColorClasses(
        status
      )}`}
    >
      {label || formatStatusLabel(status)}
    </span>
  );
}
