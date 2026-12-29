"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, getAdminCookie } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function AdminCategoriesPage() {
  const [adminCode, setAdminCode] = useState("");
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", icon: "✨", description: "" });
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const res = await fetch(`${API_BASE}/api/services?includeInactive=true`);
    const data = await res.json();
    if (data.success) setCategories(data.services || []);
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => setAdminCode(admincode));
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/services/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) { setForm({ name: "", icon: "✨", description: "" }); load(); }
  };

  const toggleActive = async (c) => {
    await fetch(`${API_BASE}/api/services/${c.ssrvcid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ isActive: c.isActive === false }),
    });
    load();
  };

  const renameCategory = async (c) => {
    const next = prompt("Edit category name:", c.name);
    if (!next || next.trim() === c.name) return;
    await fetch(`${API_BASE}/api/services/${c.ssrvcid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ name: next }),
    });
    load();
  };

  const removeCategory = async (c) => {
    if (!confirm(`Delete "${c.name}"?`)) return;
    await fetch(`${API_BASE}/api/services/${c.ssrvcid}`, {
      method: "DELETE",
      headers: { Authorization: adminCode },
    });
    load();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Service Category Management</h1>
        <p className="text-sm text-stone-500">Manage global categories like Haircut, Facial, Bridal Makeup, Waxing, etc.</p>
      </div>

      {msg && <div className={`p-3 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>{msg.text}</div>}

      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-[#EDE4E0] p-4 grid sm:grid-cols-4 gap-3">
        <input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="Icon" className="px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm text-center" />
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category name (e.g., Facial)" className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description" className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#B84A62] text-white text-sm font-semibold cursor-pointer">
          + Add Category
        </button>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {categories.map((c) => (
          <div key={c.ssrvcid} className="bg-white rounded-2xl border border-[#EDE4E0] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#FAF0F2] flex items-center justify-center text-xl shrink-0">
                {c.icon || "✨"}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#1E1617] truncate">{c.name}</span>
                  <StatusBadge status={c.isActive !== false ? "ACTIVE" : "INACTIVE"} />
                </div>
                {c.description && <p className="text-xs text-stone-500 truncate">{c.description}</p>}
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button onClick={() => renameCategory(c)} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer">Edit</button>
              <button onClick={() => toggleActive(c)} className="px-2.5 py-1 rounded-lg border text-xs cursor-pointer">
                {c.isActive !== false ? "Off" : "On"}
              </button>
              <button onClick={() => removeCategory(c)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">Del</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
