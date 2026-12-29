"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { API_BASE, formatINR, getSessionCookies } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";
import PushNotificationCard from "@/app/component/salon/PushNotificationCard";

export default function PartnerDashboardPage() {
  const [session, setSession] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadDashboard = useCallback(async (tok) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/providers/me/dashboard`, {
        headers: { Authorization: `Bearer ${tok}` },
      });
      const json = await res.json();
      if (json.success) setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getSessionCookies().then((s) => {
      setSession(s);
      if (s?.token) loadDashboard(s.token);
    });
  }, [loadDashboard]);

  const handleToggleOnline = async () => {
    if (!session?.token || !data) return;
    setToggling(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/providers/me/online-status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ isOnline: !data.stats.isOnline }),
      });
      const json = await res.json();
      setMsg({ type: json.success ? "success" : "error", text: json.message });
      if (json.success) loadDashboard(session.token);
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-stone-500">Loading partner dashboard...</div>;
  if (!data) return <div className="py-12 text-center text-rose-600">Unable to load dashboard.</div>;

  const { partner, stats, recentAppointments, notifications } = data;
  const pctToThreshold = Math.min(100, Math.round(((stats.unpaidSalesAccumulated || 0) / (stats.salesThreshold || 5000)) * 100));

  return (
    <div className="space-y-6">
      {/* HEADER + ONLINE TOGGLE */}
      <div className="bg-white rounded-3xl border border-[#EDE4E0] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold text-[#1E1617]">
              {partner.salonName || partner.name}
            </h1>
            <StatusBadge
              status={partner.approvalStatus}
              label={`Account: ${partner.approvalStatus?.toUpperCase()}`}
            />
          </div>
          <p className="text-sm text-stone-500">
            {partner.partnerType === "salon" ? "Salon / Shop Owner" : "Individual Professional"} •{" "}
            <Link href={`/partners/${partner.sprovid}`} className="text-[#B84A62] hover:underline">
              View Public Profile ↗
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-semibold text-stone-500">Booking Status</div>
            <div className={`text-sm font-bold ${stats.isOnline ? "text-emerald-600" : "text-stone-500"}`}>
              {stats.isOnline ? "● ONLINE" : "● OFFLINE"}
            </div>
          </div>
          <button
            onClick={handleToggleOnline}
            disabled={toggling || partner.approvalStatus !== "approved"}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer disabled:opacity-40 ${
              stats.isOnline
                ? "bg-stone-800 hover:bg-stone-900 text-white"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {toggling ? "Updating..." : stats.isOnline ? "Go Offline" : "Go Online"}
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-sm border flex justify-between ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg(null)} className="font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* WEB PUSH NOTIFICATIONS */}
      {session?.token && (
        <PushNotificationCard role="partner" token={session.token} />
      )}

      {/* APPROVAL WARNING */}
      {partner.approvalStatus !== "approved" && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <strong>⏳ Pending Approval:</strong> Your partner account is currently{" "}
          <strong>{partner.approvalStatus}</strong>. You can add services and set your availability now,
          but Super Admin approval is required before going online to accept bookings.
        </div>
      )}

      {/* COMMISSION BLOCK WARNING */}
      {stats.commissionBlocked && (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base">⚠️ Platform Commission Payment Due</h3>
            <p className="text-sm mt-0.5">
              You have reached the sales threshold. Pay{" "}
              <strong>{formatINR(stats.commissionDueAmount)}</strong> ({stats.commissionPercent}% commission) to
              continue accepting new appointments.
            </p>
          </div>
          <Link
            href="/partner/earnings"
            className="px-5 py-2.5 rounded-full bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 shrink-0 text-center"
          >
            Pay Now →
          </Link>
        </div>
      )}

      {/* KPI GRID */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Appointments", value: stats.totalAppointments, sub: "All time" },
          { label: "Pending Orders", value: stats.pendingOrders, sub: "Needs action", accent: "text-amber-600" },
          { label: "Accepted Orders", value: stats.acceptedOrders, sub: "Upcoming", accent: "text-blue-600" },
          { label: "Completed Orders", value: stats.completedOrders, sub: "+10 pts each", accent: "text-emerald-600" },
          { label: "Rejected Orders", value: stats.rejectedOrders, sub: "Declined", accent: "text-rose-600" },
          { label: "Total Sales", value: formatINR(stats.totalSales), sub: "Original service price" },
          { label: "Commission Due", value: formatINR(stats.commissionDueAmount), sub: `${stats.commissionPercent}% after ${formatINR(stats.salesThreshold)}`, accent: stats.commissionDueAmount > 0 ? "text-rose-600" : "text-emerald-600" },
          { label: "Ranking Points", value: `${stats.rankingPoints} pts`, sub: "Boosts search rank", accent: "text-[#B84A62]" },
          { label: "Average Rating", value: stats.averageRating ? `★ ${Number(stats.averageRating).toFixed(1)}` : "New", sub: `${stats.totalReviews} reviews`, accent: "text-[#C89553]" },
          { label: "Active Services", value: stats.activeServicesCount, sub: "Live on profile" },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl border border-[#EDE4E0] p-4 shadow-sm">
            <p className="text-xs font-medium text-stone-500">{kpi.label}</p>
            <p className={`text-2xl font-extrabold mt-1 ${kpi.accent || "text-[#1E1617]"}`}>{kpi.value}</p>
            <p className="text-[11px] text-stone-400 mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* THRESHOLD PROGRESS */}
      <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5 shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
          <div>
            <h3 className="font-bold text-sm text-[#1E1617]">Sales Threshold Progress</h3>
            <p className="text-xs text-stone-500">
              {formatINR(stats.unpaidSalesAccumulated)} / {formatINR(stats.salesThreshold)} unsettled sales
            </p>
          </div>
          <Link href="/partner/earnings" className="text-xs font-semibold text-[#B84A62] hover:underline">
            View Ledger & Payments →
          </Link>
        </div>
        <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${pctToThreshold >= 100 ? "bg-rose-600" : "bg-[#B84A62]"}`}
            style={{ width: `${pctToThreshold}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RECENT APPOINTMENTS */}
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-[#1E1617]">Recent Appointments</h2>
            <Link href="/partner/orders" className="text-xs font-semibold text-[#B84A62] hover:underline">
              Manage all →
            </Link>
          </div>
          {recentAppointments.length === 0 ? (
            <p className="text-sm text-stone-400 py-6 text-center">No appointments yet.</p>
          ) : (
            <div className="space-y-3">
              {recentAppointments.map((a) => (
                <Link
                  key={a.appointmentId}
                  href={`/partner/orders?appointmentId=${encodeURIComponent(a.appointmentId)}`}
                  className="p-3 rounded-xl bg-[#FAF7F5] border border-[#EDE4E0] hover:border-[#B84A62] transition flex justify-between items-center gap-2"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#1E1617]">{a.serviceName}</p>
                    <p className="text-xs text-stone-500">
                      {a.customerName} • {a.appointmentDate} at {a.startTime}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={a.status} />
                    <p className="text-xs font-bold text-[#1E1617] mt-1">{formatINR(a.partnerPrice)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* NOTIFICATIONS */}
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5 shadow-sm">
          <h2 className="font-bold text-[#1E1617] mb-4">Recent Notifications</h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-stone-400 py-6 text-center">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div key={n.notificationId} className="p-3 rounded-xl border border-stone-100 bg-stone-50 text-xs">
                  <p className="font-bold text-[#1E1617]">{n.title}</p>
                  <p className="text-stone-600 mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
