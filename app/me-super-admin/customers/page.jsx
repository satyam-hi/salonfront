"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, formatINR, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function AdminCustomersPage() {
  const [adminCode, setAdminCode] = useState("");
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async (code, q = "") => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/super-admin/customers?search=${encodeURIComponent(q)}`,
        { headers: { Authorization: code } }
      );
      const data = await res.json();
      if (data.success) setCustomers(data.customers || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      setAdminCode(admincode);
      if (admincode) load(admincode);
    });
  }, [load]);

  const toggleStatus = async (c) => {
    const res = await fetch(`${API_BASE}/api/super-admin/customers/${c.suid}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) load(adminCode, search);
  };

  const viewDetails = async (suid) => {
    const res = await fetch(`${API_BASE}/api/super-admin/customers/${suid}`, {
      headers: { Authorization: adminCode },
    });
    const data = await res.json();
    if (data.success) setSelected(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1617]">Customer Management</h1>
          <p className="text-sm text-stone-500">View, search, activate/deactivate customers and inspect order history.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); load(adminCode, search); }} className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, mobile..."
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#1E1617] text-white text-sm font-semibold cursor-pointer">
            Search
          </button>
        </form>
      </div>

      {msg && (
        <div className={`p-3 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 text-xs text-stone-500 uppercase">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Contact</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Total Spent</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">Loading...</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">No customers found.</td></tr>
            ) : (
              customers.map((c) => (
                <tr key={c.suid}>
                  <td className="p-4">
                    <div className="font-semibold text-[#1E1617]">{c.name}</div>
                    <div className="text-xs text-stone-400 font-mono">{c.suid}</div>
                  </td>
                  <td className="p-4 text-xs text-stone-600">
                    <div>{c.email}</div>
                    <div>{c.mobile}</div>
                  </td>
                  <td className="p-4 font-semibold">{c.totalOrders || 0}</td>
                  <td className="p-4 font-semibold">{formatINR(c.totalSpent || 0)}</td>
                  <td className="p-4">
                    <StatusBadge status={c.isActive !== false ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => viewDetails(c.suid)} className="px-3 py-1.5 rounded-lg bg-stone-100 text-xs font-semibold cursor-pointer">
                      History
                    </button>
                    <button
                      onClick={() => toggleStatus(c)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        c.isActive !== false ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {c.isActive !== false ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-lg font-bold">{selected.customer.name}</h3>
                <p className="text-xs text-stone-500">{selected.customer.email} • {selected.customer.mobile}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-2xl text-stone-400 cursor-pointer">×</button>
            </div>
            <h4 className="font-bold text-sm">Order History ({selected.orders.length})</h4>
            {selected.orders.length === 0 ? (
              <p className="text-sm text-stone-400">No appointments yet.</p>
            ) : (
              <div className="space-y-2">
                {selected.orders.map((o) => (
                  <div key={o.appointmentId} className="p-3 rounded-xl bg-[#FAF7F5] border flex justify-between text-xs">
                    <div>
                      <p className="font-bold">{o.serviceName} — {o.salonName}</p>
                      <p className="text-stone-500">{o.appointmentDate} at {o.startTime}</p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={o.status} />
                      <p className="font-bold mt-1">{formatINR(o.finalPrice)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
