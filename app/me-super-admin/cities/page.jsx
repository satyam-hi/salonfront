"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function AdminCitiesPage() {
  const [adminCode, setAdminCode] = useState("");
  const [cities, setCities] = useState([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const res = await fetch(`${API_BASE}/api/city?includeInactive=true`);
    const data = await res.json();
    if (data.success) setCities(data.citys || []);
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => setAdminCode(admincode));
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/city/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) { setName(""); load(); }
  };

  const toggleActive = async (city) => {
    await fetch(`${API_BASE}/api/city/${city.sctyid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ isActive: city.isActive === false }),
    });
    load();
  };

  const renameCity = async (city) => {
    const next = prompt("Edit city name:", city.name);
    if (!next || next.trim() === city.name) return;
    await fetch(`${API_BASE}/api/city/${city.sctyid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ name: next }),
    });
    load();
  };

  const removeCity = async (city) => {
    if (!confirm(`Delete "${city.name}"?`)) return;
    await fetch(`${API_BASE}/api/city/${city.sctyid}`, {
      method: "DELETE",
      headers: { Authorization: adminCode },
    });
    load();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">City Management</h1>
        <p className="text-sm text-stone-500">Cities configured here appear in customer search and partner registration.</p>
      </div>

      {msg && <div className={`p-3 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>{msg.text}</div>}

      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-[#EDE4E0] p-4 flex gap-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New city name (e.g., Indore)" className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#B84A62] text-white text-sm font-semibold cursor-pointer">
          + Add City
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-[#EDE4E0] divide-y divide-stone-100">
        {cities.map((c) => (
          <div key={c.sctyid} className="p-4 flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-[#1E1617]">{c.name}</span>
              <span className="ml-2"><StatusBadge status={c.isActive !== false ? "ACTIVE" : "INACTIVE"} /></span>
              <p className="text-[11px] font-mono text-stone-400">{c.sctyid}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => renameCity(c)} className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer">Edit</button>
              <button onClick={() => toggleActive(c)} className="px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer">
                {c.isActive !== false ? "Deactivate" : "Activate"}
              </button>
              <button onClick={() => removeCity(c)} className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">Delete</button>
            </div>
          </div>
        ))}
        {cities.length === 0 && <p className="p-8 text-center text-sm text-stone-400">No cities added yet.</p>}
      </div>
    </div>
  );
}
