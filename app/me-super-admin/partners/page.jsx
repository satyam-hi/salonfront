"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, formatINR, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function AdminPartnersPage() {
  const [adminCode, setAdminCode] = useState("");
  const [partners, setPartners] = useState([]);
  const [filters, setFilters] = useState({ search: "", partnerType: "", approvalStatus: "" });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (code, f) => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (f.search) q.set("search", f.search);
      if (f.partnerType) q.set("partnerType", f.partnerType);
      if (f.approvalStatus) q.set("approvalStatus", f.approvalStatus);
      const res = await fetch(`${API_BASE}/api/super-admin/partners?${q.toString()}`, {
        headers: { Authorization: code },
      });
      const data = await res.json();
      if (data.success) setPartners(data.partners || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      setAdminCode(admincode);
      if (admincode) load(admincode, filters);
    });
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateApproval = async (sprovid, approvalStatus) => {
    const res = await fetch(`${API_BASE}/api/super-admin/partners/${sprovid}/approval`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ approvalStatus }),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) load(adminCode, filters);
  };

  const toggleActive = async (p) => {
    const res = await fetch(`${API_BASE}/api/super-admin/partners/${p.sprovid}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) load(adminCode, filters);
  };

  const viewDetails = async (sprovid) => {
    const res = await fetch(`${API_BASE}/api/super-admin/partners/${sprovid}`, {
      headers: { Authorization: adminCode },
    });
    const data = await res.json();
    if (data.success) setSelected(data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Partner Management</h1>
        <p className="text-sm text-stone-500">Approve registrations, manage salon & individual pros, monitor sales and rankings.</p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => { e.preventDefault(); load(adminCode, filters); }}
        className="bg-white rounded-2xl border border-[#EDE4E0] p-4 flex flex-wrap gap-3 items-center"
      >
        <input
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          placeholder="Search name, salon, email..."
          className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm flex-1 min-w-[200px]"
        />
        <select
          value={filters.partnerType}
          onChange={(e) => { const nf = { ...filters, partnerType: e.target.value }; setFilters(nf); load(adminCode, nf); }}
          className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
        >
          <option value="">All Types</option>
          <option value="individual">Individual Pros</option>
          <option value="salon">Salon Owners</option>
        </select>
        <select
          value={filters.approvalStatus}
          onChange={(e) => { const nf = { ...filters, approvalStatus: e.target.value }; setFilters(nf); load(adminCode, nf); }}
          className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
        >
          <option value="">All Approvals</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#1E1617] text-white text-sm font-semibold cursor-pointer">
          Filter
        </button>
      </form>

      {msg && (
        <div className={`p-3 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 text-xs text-stone-500 uppercase">
            <tr>
              <th className="p-4">Partner</th>
              <th className="p-4">Location</th>
              <th className="p-4">Rank & Rating</th>
              <th className="p-4">Sales / Due</th>
              <th className="p-4">Approval</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">Loading...</td></tr>
            ) : partners.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">No partners found.</td></tr>
            ) : (
              partners.map((p) => (
                <tr key={p.sprovid}>
                  <td className="p-4">
                    <div className="font-bold text-[#1E1617]">{p.salonName || p.name}</div>
                    <div className="text-xs text-stone-500">
                      {p.partnerType === "salon" ? "🏬 Salon" : "👤 Individual"} • {p.email}
                    </div>
                  </td>
                  <td className="p-4 text-xs text-stone-600">
                    {[p.localAreaName, p.cityName].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="p-4 text-xs">
                    <div className="font-bold text-[#B84A62]">🏆 {p.rankingPoints || 0} pts</div>
                    <div className="text-stone-500">★ {p.averageRating || 0} ({p.totalReviews || 0})</div>
                  </td>
                  <td className="p-4 text-xs">
                    <div className="font-bold">{formatINR(p.totalCompletedSales || 0)}</div>
                    {p.commissionDueAmount > 0 && (
                      <div className="text-rose-600 font-semibold">Due: {formatINR(p.commissionDueAmount)}</div>
                    )}
                  </td>
                  <td className="p-4 space-y-1">
                    <StatusBadge status={p.approvalStatus} />
                    <div className="text-[11px] text-stone-500">
                      {p.isActive ? (p.isOnline ? "● Online" : "Offline") : "Deactivated"}
                    </div>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                    {p.approvalStatus !== "approved" && (
                      <button onClick={() => updateApproval(p.sprovid, "approved")} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                        Approve
                      </button>
                    )}
                    {p.approvalStatus === "pending" && (
                      <button onClick={() => updateApproval(p.sprovid, "rejected")} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">
                        Reject
                      </button>
                    )}
                    <button onClick={() => toggleActive(p)} className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer">
                      {p.isActive ? "Disable" : "Enable"}
                    </button>
                    <button onClick={() => viewDetails(p.sprovid)} className="px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-semibold cursor-pointer">
                      Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* DETAILS MODAL */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="text-xl font-bold">{selected.partner.salonName || selected.partner.name}</h3>
                <p className="text-xs text-stone-500">{selected.partner.email} • {selected.partner.mobile} • {selected.partner.sprovid}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-2xl text-stone-400 cursor-pointer">×</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Sales:</strong> {formatINR(selected.partner.totalCompletedSales)}</div>
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Comm Paid:</strong> {formatINR(selected.partner.totalCommissionPaid)}</div>
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Points:</strong> {selected.partner.rankingPoints} pts</div>
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Orders:</strong> {selected.orders.length}</div>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-2">Services ({selected.services.length})</h4>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {selected.services.map((s) => (
                  <div key={s.sserviceid} className="p-2.5 rounded-lg bg-[#FAF7F5] border flex justify-between">
                    <span>{s.name} ({s.durationMinutes}m)</span>
                    <strong>{formatINR(s.partnerPrice)}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-2">Commission Payments ({selected.commissionPayments.length})</h4>
              {selected.commissionPayments.length === 0 ? (
                <p className="text-xs text-stone-400">No commission invoices.</p>
              ) : (
                <div className="space-y-1.5 text-xs">
                  {selected.commissionPayments.map((cp) => (
                    <div key={cp.paymentId} className="p-2.5 rounded-lg border flex justify-between items-center">
                      <span>{cp.paymentId} — {formatINR(cp.amountDue)} ({cp.commissionRate}%)</span>
                      <StatusBadge status={cp.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
