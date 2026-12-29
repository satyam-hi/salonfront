"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, formatINR, getSessionCookies } from "@/lib/api";

const EMPTY_FORM = {
  name: "",
  description: "",
  categoryId: "",
  durationMinutes: 45,
  partnerPrice: "",
  serviceType: "both",
  image: "",
  isActive: true,
};

export default function PartnerServicesPage() {
  const [session, setSession] = useState(null);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [markupPercent, setMarkupPercent] = useState(10);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadServices = useCallback(async (tok) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/salon/partner/services`, {
        headers: { Authorization: `Bearer ${tok}` },
      });
      const data = await res.json();
      if (data.success) {
        setServices(data.services || []);
        setMarkupPercent(data.markupPercent ?? 10);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/api/services`).then((r) => r.json()).then((d) => setCategories(d.services || [])).catch(() => {});
    getSessionCookies().then((s) => {
      setSession(s);
      if (s?.token) loadServices(s.token);
    });
  }, [loadServices]);

  const previewBase = Number(form.partnerPrice) || 0;
  const previewMarkup = Math.round(((previewBase * markupPercent) / 100) * 100) / 100;
  const previewFinal = Math.round((previewBase + previewMarkup) * 100) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const url = editingId
        ? `${API_BASE}/api/salon/partner/services/${editingId}`
        : `${API_BASE}/api/salon/partner/services`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          ...form,
          durationMinutes: Number(form.durationMinutes),
          partnerPrice: Number(form.partnerPrice),
        }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
      if (data.success) {
        setForm(EMPTY_FORM);
        setEditingId(null);
        setShowForm(false);
        loadServices(session.token);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (svc) => {
    const res = await fetch(`${API_BASE}/api/salon/partner/services/${svc.sserviceid}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ isActive: !svc.isActive }),
    });
    const data = await res.json();
    if (data.success) loadServices(session.token);
  };

  const handleDelete = async (sserviceid) => {
    if (!confirm("Delete this service permanently?")) return;
    const res = await fetch(`${API_BASE}/api/salon/partner/services/${sserviceid}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${session.token}` },
    });
    const data = await res.json();
    setMsg({ type: data.success ? "success" : "error", text: data.message });
    if (data.success) loadServices(session.token);
  };

  const startEdit = (svc) => {
    setEditingId(svc.sserviceid);
    setForm({
      name: svc.name,
      description: svc.description || "",
      categoryId: svc.categoryId,
      durationMinutes: svc.durationMinutes,
      partnerPrice: svc.partnerPrice,
      serviceType: svc.serviceType,
      image: svc.image || "",
      isActive: svc.isActive,
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1617]">Service Management</h1>
          <p className="text-sm text-stone-500">
            Enter your original price. The platform automatically displays +{markupPercent}% markup to customers.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_FORM);
            setShowForm(!showForm);
          }}
          className="px-5 py-2.5 rounded-full bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold cursor-pointer"
        >
          {showForm ? "Close Form" : "+ Add New Service"}
        </button>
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

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EDE4E0] p-6 space-y-4 shadow-sm">
          <h2 className="font-bold text-lg text-[#1E1617]">
            {editingId ? "Edit Service" : "Add Salon Service"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Service Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Gold Glow Facial"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Category *</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.ssrvcid} value={c.ssrvcid}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Your Original Price (₹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={form.partnerPrice}
                onChange={(e) => setForm({ ...form, partnerPrice: e.target.value })}
                placeholder="500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Duration (Minutes) *</label>
              <input
                type="number"
                min="5"
                max="600"
                required
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Service Type *</label>
              <select
                value={form.serviceType}
                onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              >
                <option value="both">Both (Home & Salon Visit)</option>
                <option value="home">Home Service Only</option>
                <option value="shop">Salon Visit Only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Image URL (optional)</label>
              <input
                type="url"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Include products used, steps, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            />
          </div>

          {/* LIVE PRICING PREVIEW */}
          {previewBase > 0 && (
            <div className="p-4 rounded-xl bg-[#FAF0F2] border border-rose-200 flex flex-wrap gap-6 text-sm">
              <div>
                <span className="text-xs text-stone-500 block">Your Original Price</span>
                <strong className="text-[#1E1617]">{formatINR(previewBase)}</strong>
              </div>
              <div>
                <span className="text-xs text-stone-500 block">Platform Markup ({markupPercent}%)</span>
                <strong className="text-[#B84A62]">+{formatINR(previewMarkup)}</strong>
              </div>
              <div>
                <span className="text-xs text-stone-500 block">Customer Display Price</span>
                <strong className="text-emerald-700 text-base">{formatINR(previewFinal)}</strong>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : editingId ? "Update Service" : "Add Service"}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditingId(null); }}
              className="px-5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-center text-stone-500 py-10">Loading services...</p>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-10 text-center text-stone-500 text-sm">
          No services listed yet. Click &ldquo;Add New Service&rdquo; to create your first salon service!
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {services.map((svc) => (
            <div
              key={svc.sserviceid}
              className={`h-full bg-white rounded-2xl border overflow-hidden shadow-sm hover:shadow-md transition flex flex-col ${
                svc.isActive ? "border-[#EDE4E0]" : "border-stone-200 opacity-75"
              }`}
            >
              <div className="relative aspect-[4/3] w-full bg-gradient-to-br from-[#F4E6E8] via-[#FAF2EE] to-[#EFE1D6] flex items-center justify-center overflow-hidden shrink-0">
                {svc.image ? (
                  <img
                    src={svc.image}
                    alt={svc.name}
                    className="w-full h-full object-cover object-center"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-3xl opacity-60">✨</span>
                )}
                <span
                  className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold shadow-sm ${
                    svc.isActive ? "bg-emerald-600 text-white" : "bg-stone-700 text-stone-100"
                  }`}
                >
                  {svc.isActive ? "Active" : "Inactive"}
                </span>
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-[#1E1617] text-[10px] font-semibold border border-[#EDE4E0]">
                  ⏱ {svc.durationMinutes}m
                </span>
              </div>

              <div className="p-3 sm:p-4 flex flex-col flex-1">
                <h3 className="font-bold text-[#1E1617] text-sm sm:text-base line-clamp-1">{svc.name}</h3>
                <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                  {svc.categoryName} • {svc.serviceType.toUpperCase()}
                </p>
                {svc.description && (
                  <p className="text-[11px] sm:text-xs text-stone-600 mt-1.5 line-clamp-2">{svc.description}</p>
                )}

                <div className="mt-auto pt-3 border-t border-stone-100 space-y-2.5">
                  <div className="text-[11px] sm:text-xs flex items-center justify-between gap-2">
                    <span className="text-stone-500">
                      Base: <strong className="text-[#1E1617]">{formatINR(svc.partnerPrice)}</strong>
                    </span>
                    <span className="text-[#B84A62] font-bold">
                      Cust: {formatINR(svc.finalPrice)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => handleToggleActive(svc)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-200 text-[11px] font-medium hover:bg-stone-50 cursor-pointer"
                    >
                      {svc.isActive ? "Hide" : "Show"}
                    </button>
                    <button
                      onClick={() => startEdit(svc)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(svc.sserviceid)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
                    >
                      Del
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
