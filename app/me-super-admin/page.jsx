"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_BASE, formatINR, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function SuperAdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      if (!admincode) return;
      fetch(`${API_BASE}/api/super-admin/overview`, {
        headers: { Authorization: admincode },
      })
        .then((r) => r.json())
        .then((json) => { if (json.success) setData(json); })
        .finally(() => setLoading(false));
    });
  }, []);

  if (loading) return <p className="py-12 text-center text-stone-500">Loading platform overview...</p>;
  if (!data) return <p className="py-12 text-center text-rose-600">Failed to load admin overview.</p>;

  const o = data.overview;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1617]">Super Admin Dashboard</h1>
          <p className="text-sm text-stone-500">Real-time marketplace metrics, revenue, and approvals</p>
        </div>
        {o.pendingApprovalPartners > 0 && (
          <Link
            href="/me-super-admin/partners"
            className="px-4 py-2 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold"
          >
            ⏳ {o.pendingApprovalPartners} Partner(s) Pending Approval →
          </Link>
        )}
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Customers", value: o.totalCustomers, icon: "👤" },
          { label: "Total Partners", value: o.totalPartners, sub: `${o.activePartners} active / ${o.inactivePartners} inactive`, icon: "💇‍♀️" },
          { label: "Total Appointments", value: o.totalAppointments, sub: `${o.pendingAppointments} pending`, icon: "📅" },
          { label: "Completed Appointments", value: o.completedAppointments, sub: `${o.cancelledAppointments} cancelled`, icon: "✅" },
          { label: "Platform Revenue", value: formatINR(o.totalPlatformRevenue), sub: `Markup ${formatINR(o.markupRevenue)} + Comm ${formatINR(o.commissionCollected)}`, icon: "💰", accent: "text-emerald-700" },
          { label: "Commission Collected", value: formatINR(o.commissionCollected), icon: "🏦" },
          { label: "Pending Partner Dues", value: formatINR(o.pendingCommissionAmount), sub: `${o.pendingCommissionCount} open invoice(s)`, icon: "⚠️", accent: o.pendingCommissionAmount > 0 ? "text-rose-600" : "" },
          { label: "Gross Booking Volume", value: formatINR(o.grossBookingVolume), sub: `Partner share ${formatINR(o.partnerSalesVolume)}`, icon: "📈" },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-[#EDE4E0] p-5 shadow-sm">
            <div className="flex justify-between items-center text-xs text-stone-500">
              <span>{k.label}</span>
              <span>{k.icon}</span>
            </div>
            <p className={`text-2xl font-extrabold mt-2 ${k.accent || "text-[#1E1617]"}`}>{k.value}</p>
            {k.sub && <p className="text-[11px] text-stone-400 mt-1">{k.sub}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TOP RANKED PARTNERS */}
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-[#1E1617]">🏆 Top-Ranked Partners</h2>
            <Link href="/me-super-admin/partners" className="text-xs font-semibold text-[#B84A62] hover:underline">
              Manage Partners →
            </Link>
          </div>
          {data.topPartners.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-6">No approved partners yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.topPartners.map((p, i) => (
                <div key={p.sprovid} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F5] border border-[#EDE4E0]">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1E1617] text-white text-xs font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-sm text-[#1E1617]">{p.salonName || p.name}</p>
                      <p className="text-xs text-stone-500">
                        ★ {p.averageRating || 0} ({p.totalReviews || 0}) • {p.totalCompletedOrders || 0} orders
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-[#B84A62]">{p.rankingPoints || 0} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RECENT ORDERS */}
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-[#1E1617]">Recent Appointments</h2>
            <Link href="/me-super-admin/orders" className="text-xs font-semibold text-[#B84A62] hover:underline">
              View All →
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-6">No appointments yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentOrders.map((a) => (
                <div key={a.appointmentId} className="flex justify-between items-center p-3 rounded-xl bg-[#FAF7F5] border border-[#EDE4E0]">
                  <div>
                    <p className="font-semibold text-sm text-[#1E1617]">{a.serviceName}</p>
                    <p className="text-xs text-stone-500">
                      {a.customerName} → {a.salonName} • {a.appointmentDate}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={a.status} />
                    <p className="text-xs font-bold mt-1">{formatINR(a.finalPrice)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
