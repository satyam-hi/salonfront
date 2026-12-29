"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function AdminLocalAreasPage() {
  const [adminCode, setAdminCode] = useState("");
  const [cities, setCities] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sctyid, setSctyid] = useState("");
  const [name, setName] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [msg, setMsg] = useState(null);

  const loadAreas = useCallback(async (cityFilter = "") => {
    const q = cityFilter ? `?includeInactive=true&cityId=${cityFilter}` : "?includeInactive=true";
    const res = await fetch(`${API_BASE}/api/local-aria${q}`);
    const data = await res.json();
    if (data.success) setAreas(data.localAreas || []);
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => setAdminCode(admincode));
    fetch(`${API_BASE}/api/city?includeInactive=true`).then((r) => r.json()).then((d) => setCities(d.citys || []));
    loadAreas();
  }, [loadAreas]);

  const cityName = (id) => cities.find((c) => c.sctyid === id)?.name || id;

  const handleAdd = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/local-aria/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ sctyid, name }),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) { setName(""); loadAreas(filterCity); }
  };

  const toggleActive = async (a) => {
    await fetch(`${API_BASE}/api/local-aria/${a.sloctyid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ isActive: a.isActive === false }),
    });
    loadAreas(filterCity);
  };

  const renameArea = async (a) => {
    const next = prompt("Edit local area name:", a.name);
    if (!next || next.trim() === a.name) return;
    await fetch(`${API_BASE}/api/local-aria/${a.sloctyid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ name: next }),
    });
    loadAreas(filterCity);
  };

  const removeArea = async (a) => {
    if (!confirm(`Delete "${a.name}"?`)) return;
    await fetch(`${API_BASE}/api/local-aria/${a.sloctyid}`, {
      method: "DELETE",
      headers: { Authorization: adminCode },
    });
    loadAreas(filterCity);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Local Area Management</h1>
        <p className="text-sm text-stone-500">Add and manage neighborhoods under each city.</p>
      </div>

      {msg && <div className={`p-3 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>{msg.text}</div>}

      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-[#EDE4E0] p-4 grid sm:grid-cols-3 gap-3">
        <select required value={sctyid} onChange={(e) => setSctyid(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm">
          <option value="">Select City</option>
          {cities.map((c) => <option key={c.sctyid} value={c.sctyid}>{c.name}</option>)}
        </select>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Local area name (e.g., Vijay Nagar)" className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#B84A62] text-white text-sm font-semibold cursor-pointer">
          + Add Local Area
        </button>
      </form>

      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-stone-600">Filter by City:</span>
        <select
          value={filterCity}
          onChange={(e) => { setFilterCity(e.target.value); loadAreas(e.target.value); }}
          className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-sm"
        >
          <option value="">All Cities</option>
          {cities.map((c) => <option key={c.sctyid} value={c.sctyid}>{c.name}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-[#EDE4E0] divide-y divide-stone-100">
        {areas.map((a) => (
          <div key={a.sloctyid} className="p-4 flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-[#1E1617]">{a.name}</span>
              <span className="ml-2 text-xs text-stone-500">({cityName(a.sctyid)})</span>
              <span className="ml-2"><StatusBadge status={a.isActive !== false ? "ACTIVE" : "INACTIVE"} /></span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => renameArea(a)} className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer">Edit</button>
              <button onClick={() => toggleActive(a)} className="px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer">
                {a.isActive !== false ? "Deactivate" : "Activate"}
              </button>
              <button onClick={() => removeArea(a)} className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">Delete</button>
            </div>
          </div>
        ))}
        {areas.length === 0 && <p className="p-8 text-center text-sm text-stone-400">No local areas found.</p>}
      </div>
    </div>
  );
}
