"use client";

import { useEffect, useState } from "react";
import { API_BASE, getAdminCookie } from "@/lib/api";

export default function AdminSettingsPage() {
  const [adminCode, setAdminCode] = useState("");
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      setAdminCode(admincode);
      if (admincode) {
        fetch(`${API_BASE}/api/super-admin/settings`, {
          headers: { Authorization: admincode },
        })
          .then((r) => r.json())
          .then((d) => { if (d.success) setSettings(d.settings); });
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/super-admin/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: adminCode },
        body: JSON.stringify({
          ...settings,
          customerMarkupPercent: Number(settings.customerMarkupPercent),
          partnerCommissionPercent: Number(settings.partnerCommissionPercent),
          partnerSalesThreshold: Number(settings.partnerSalesThreshold),
          defaultMinAdvanceMinutes: Number(settings.defaultMinAdvanceMinutes),
          bookingWindowDays: Number(settings.bookingWindowDays),
          cancellationCutoffMinutes: Number(settings.cancellationCutoffMinutes),
          pointsOrderCompleted: Number(settings.pointsOrderCompleted),
          pointsPartnerCancelPenalty: Number(settings.pointsPartnerCancelPenalty),
        }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
      if (data.success) setSettings(data.settings);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <p className="py-12 text-center text-stone-500">Loading platform settings...</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Platform Settings</h1>
        <p className="text-sm text-stone-500">Configure pricing markup, sales commission threshold, booking rules, and ranking points.</p>
      </div>

      {msg && <div className={`p-3.5 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>{msg.text}</div>}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#EDE4E0] p-6 space-y-5 shadow-sm">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Platform Name</label>
            <input value={settings.platformName || ""} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Support Email</label>
            <input type="email" value={settings.supportEmail || ""} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
        </div>

        <hr className="border-stone-100" />
        <h2 className="font-bold text-sm text-[#1E1617]">Pricing & Commission (Independent Rules)</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Customer Markup (%)</label>
            <input type="number" min="0" max="100" step="0.5" value={settings.customerMarkupPercent} onChange={(e) => setSettings({ ...settings, customerMarkupPercent: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Partner Commission (%)</label>
            <input type="number" min="0" max="100" step="0.5" value={settings.partnerCommissionPercent} onChange={(e) => setSettings({ ...settings, partnerCommissionPercent: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Sales Threshold (₹)</label>
            <input type="number" min="1" value={settings.partnerSalesThreshold} onChange={(e) => setSettings({ ...settings, partnerSalesThreshold: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
        </div>

        <hr className="border-stone-100" />
        <h2 className="font-bold text-sm text-[#1E1617]">Booking & Cancellation Rules</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Min Advance Time (mins ≥ 15)</label>
            <input type="number" min="15" value={settings.defaultMinAdvanceMinutes} onChange={(e) => setSettings({ ...settings, defaultMinAdvanceMinutes: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Booking Window (days ahead)</label>
            <input type="number" min="0" max="30" value={settings.bookingWindowDays} onChange={(e) => setSettings({ ...settings, bookingWindowDays: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            <p className="text-[10px] text-stone-400 mt-1">1 = today & tomorrow only</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Cancel Cutoff (mins)</label>
            <input type="number" min="0" value={settings.cancellationCutoffMinutes} onChange={(e) => setSettings({ ...settings, cancellationCutoffMinutes: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
        </div>

        <hr className="border-stone-100" />
        <h2 className="font-bold text-sm text-[#1E1617]">Ranking Points & Payments</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Points per Completed Order</label>
            <input type="number" value={settings.pointsOrderCompleted} onChange={(e) => setSettings({ ...settings, pointsOrderCompleted: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Penalty (Partner Cancel after Accept)</label>
            <input type="number" value={settings.pointsPartnerCancelPenalty} onChange={(e) => setSettings({ ...settings, pointsPartnerCancelPenalty: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.allowDemoCommissionPayment)}
            onChange={(e) => setSettings({ ...settings, allowDemoCommissionPayment: e.target.checked })}
            className="accent-[#B84A62]"
          />
          Allow Demo/Sandbox Commission Payment Verification (when Razorpay test keys are unavailable)
        </label>

        <div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-[#1E1617] hover:bg-stone-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Platform Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
