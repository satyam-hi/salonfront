const rawBase = (
  process.env.NEXT_PUBLIC_BACKEN_BASE_URL || "http://localhost:8000"
).trim().replace(/\/+$/, "");

export const API_BASE = /^https?:\/\//i.test(rawBase)
  ? rawBase
  : `http://${rawBase}`;

export async function getSessionCookies() {
  const res = await fetch("/api/cookies", { cache: "no-store" });
  if (!res.ok) return { token: null, id: null, role: null };
  return res.json();
}

export async function getAdminCookie() {
  const res = await fetch("/api/admincookis", { cache: "no-store" });
  if (!res.ok) return { admincode: "" };
  return res.json();
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTime12h(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return timeStr || "";
  const [h, m] = timeStr.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, "0")} ${period}`;
}

export function getTodayTomorrowDates() {
  const now = new Date();
  const fmt = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  return { today: fmt(now), tomorrow: fmt(tomorrow) };
}

export function formatFriendlyDate(dateKey) {
  if (!dateKey) return "";
  const { today, tomorrow } = getTodayTomorrowDates();
  if (dateKey === today) return `Today (${dateKey})`;
  if (dateKey === tomorrow) return `Tomorrow (${dateKey})`;
  return dateKey;
}

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function statusColorClasses(status) {
  switch (String(status || "").toUpperCase()) {
    case "PENDING":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "ACCEPTED":
    case "APPROVED":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "ASSIGNED":
      return "bg-indigo-50 text-indigo-800 border-indigo-200";
    case "IN_PROGRESS":
    case "IN PROGRESS":
      return "bg-cyan-50 text-cyan-800 border-cyan-200";
    case "COMPLETED":
    case "PAID":
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "REJECTED":
    case "FAILED":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "CANCELLED":
    case "INACTIVE":
      return "bg-stone-100 text-stone-700 border-stone-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

export function formatStatusLabel(status) {
  const s = String(status || "").toUpperCase();
  if (!s) return "";
  return s.replace(/_/g, " ");
}

export function extractYouTubeId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed;
  try {
    parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  let id = "";
  if (host === "youtu.be") {
    id = parsed.pathname.split("/").filter(Boolean)[0] || "";
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parsed.pathname === "/watch") {
      id = parsed.searchParams.get("v") || "";
    } else {
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (["shorts", "embed", "live", "v"].includes(parts[0]) && parts[1]) {
        id = parts[1];
      }
    }
  } else {
    return null;
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

// Helper to normalize both legacy single-service orders and new multi-service orders for display
export function getOrderServiceItems(apt) {
  if (Array.isArray(apt?.services) && apt.services.length > 0) {
    return apt.services;
  }
  if (!apt?.serviceName) return [];
  return [
    {
      serviceId: apt.serviceId || "LEGACY",
      serviceName: apt.serviceName,
      categoryName: apt.categoryName || "",
      durationMinutes: apt.serviceDurationMinutes || 0,
      quantity: 1,
      variant: "",
      unitPartnerPrice: apt.partnerPrice || 0,
      unitFinalPrice: apt.finalPrice || 0,
      linePartnerPrice: apt.partnerPrice || 0,
      lineFinalPrice: apt.finalPrice || 0,
      lineDurationMinutes: apt.serviceDurationMinutes || 0,
    },
  ];
}
