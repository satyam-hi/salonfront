"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, formatINR, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function AdminPaymentsPage() {
  const [adminCode, setAdminCode] = useState("");
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [status, setStatus] = useState("ALL");
  const [msg, setMsg] = useState(null);

  const load = useCallback(async (code, st = "ALL") => {
    const res = await fetch(`${API_BASE}/api/super-admin/payments?status=${st}`, {
      headers: { Authorization: code },
    });
    const data = await res.json();
    if (data.success) {
      setPayments(data.payments || []);
      setSummary(data.summary || {});
    }
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      setAdminCode(admincode);
      if (admincode) load(admincode, status);
    });
  }, [load, status]);

  const markPaid = async (paymentId) => {
    if (!confirm("Verify and mark this commission payment as PAID? Partner order acceptance will be unlocked.")) return;
    const ref = prompt("Transaction reference (optional):", "") || "";
    const res = await fetch(`${API_BASE}/api/super-admin/payments/${paymentId}/mark-paid`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ transactionReference: ref }),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) load(adminCode, status);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Commission & Revenue Management</h1>
        <p className="text-sm text-stone-500">Monitor partner commission invoices, markup earnings, and failed payment attempts.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Total Platform Revenue</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatINR(summary.totalPlatformRevenue || 0)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Markup Revenue (Completed)</p>
          <p className="text-2xl font-extrabold text-[#1E1617] mt-1">{formatINR(summary.markupRevenue || 0)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Commission Collected ({summary.paidCount || 0})</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatINR(summary.paidTotal || 0)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Pending Dues ({summary.pendingCount || 0})</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">{formatINR(summary.pendingTotal || 0)}</p>
        </div>
      </div>

      {msg && <div className={`p-3 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>{msg.text}</div>}

      <div className="flex gap-2">
        {["ALL", "PENDING", "PAID", "FAILED"].map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              status === s ? "bg-[#1E1617] text-white border-[#1E1617]" : "bg-white text-stone-600 border-stone-200"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 text-xs text-stone-500 uppercase">
            <tr>
              <th className="p-4">Invoice</th>
              <th className="p-4">Partner</th>
              <th className="p-4">Sales Covered</th>
              <th className="p-4">Commission</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {payments.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">No commission payment records.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p.paymentId}>
                  <td className="p-4 font-mono text-xs">{p.paymentId}</td>
                  <td className="p-4">
                    <div className="font-semibold">{p.partnerName}</div>
                    <div className="text-[11px] text-stone-400">{p.partnerId}</div>
                  </td>
                  <td className="p-4">{formatINR(p.salesAmountCovered)} ({p.commissionRate}%)</td>
                  <td className="p-4 font-bold">{formatINR(p.amountDue)}</td>
                  <td className="p-4">
                    <StatusBadge status={p.status} />
                    {p.failureReason && <div className="text-[10px] text-rose-600 mt-0.5">{p.failureReason}</div>}
                  </td>
                  <td className="p-4 text-right">
                    {p.status !== "PAID" ? (
                      <button onClick={() => markPaid(p.paymentId)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-xs text-stone-400">{p.transactionReference}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
