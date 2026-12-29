"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { API_BASE } from "@/lib/api";

export default function RegisterProviderPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    partnerType: "individual",
    salonName: "",
    cityId: "",
    localAreaId: "",
    address: "",
    serviceIds: [],
    experienceYears: "",
    bio: "",
    offersHomeService: true,
    offersShopService: false,
    profileImage: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [cities, setCities] = useState([]);
  const [localAreas, setLocalAreas] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/city`).then((r) => r.json()).then((d) => setCities(d.citys || [])).catch(() => {});
    fetch(`${API_BASE}/api/services`).then((r) => r.json()).then((d) => setCategories(d.services || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.cityId) { setLocalAreas([]); return; }
    fetch(`${API_BASE}/api/local-aria?cityId=${form.cityId}`)
      .then((r) => r.json())
      .then((d) => setLocalAreas(d.localAreas || []))
      .catch(() => {});
  }, [form.cityId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "cityId" ? { localAreaId: "" } : {}),
    }));
  };

  const toggleCategory = (id) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(id)
        ? prev.serviceIds.filter((c) => c !== id)
        : [...prev.serviceIds, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/providers/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok || !data.success) {
        setMessage({ type: "error", text: data.message || "Registration failed" });
        return;
      }
      setMessage({
        type: "success",
        text: `${data.message}${data.devOtp ? ` (Dev OTP: ${data.devOtp})` : ""}`,
      });
      setTimeout(() => {
        window.location.href = "/email-verify-provider";
      }, 3000);
    } catch {
      setLoading(false);
      setMessage({ type: "error", text: "Server error. Please try again." });
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-[#EDE4E0] shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-50 text-[#B84A62] text-xs font-semibold mb-2">
            Zero Upfront Fee • 10% commission after ₹5,000 sales
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1617]">
            Register as Service Partner
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Join as an Individual Beauty Professional or Salon / Shop Owner
          </p>
        </div>

        {message && (
          <div
            className={`mb-5 p-3.5 rounded-xl text-sm border ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Partner Type */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: "individual", label: "Individual Beautician", icon: "💇‍♀️" },
              { value: "salon", label: "Salon / Shop Owner", icon: "🏬" },
            ].map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    partnerType: t.value,
                    offersShopService: t.value === "salon" ? true : prev.offersShopService,
                  }))
                }
                className={`p-3.5 rounded-2xl border text-center transition cursor-pointer ${
                  form.partnerType === t.value
                    ? "bg-[#FAF0F2] border-[#B84A62] text-[#B84A62] font-bold"
                    : "bg-stone-50 border-stone-200 text-stone-600"
                }`}
              >
                <div className="text-2xl">{t.icon}</div>
                <div className="text-xs sm:text-sm mt-1">{t.label}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name *</label>
              <input name="name" required value={form.name} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Mobile Number *</label>
              <input name="mobile" type="tel" required value={form.mobile} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Email *</label>
              <input name="email" type="email" required value={form.email} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Password (min 6) *</label>
              <input name="password" type="password" minLength={6} required value={form.password} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
          </div>

          {form.partnerType === "salon" && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Salon / Shop Name *</label>
              <input name="salonName" required value={form.salonName} onChange={handleChange} placeholder="e.g., Glamour Studio & Spa" className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">City *</label>
              <select name="cityId" required value={form.cityId} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm">
                <option value="">Select City</option>
                {cities.map((c) => <option key={c.sctyid} value={c.sctyid}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Local Area *</label>
              <select name="localAreaId" required value={form.localAreaId} onChange={handleChange} disabled={!form.cityId} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50">
                <option value="">Select Local Area</option>
                {localAreas.map((a) => <option key={a.sloctyid} value={a.sloctyid}>{a.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Complete Address *</label>
            <textarea name="address" rows={2} required value={form.address} onChange={handleChange} placeholder="Shop address or base location..." className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Experience (Years)</label>
              <input name="experienceYears" type="number" min="0" value={form.experienceYears} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Profile / Cover Image URL</label>
              <input name="profileImage" type="url" value={form.profileImage} onChange={handleChange} placeholder="https://..." className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-2">Service Modes Offered</label>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="offersHomeService" checked={form.offersHomeService} onChange={handleChange} className="accent-[#B84A62]" />
                🏠 Home Service
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="offersShopService" checked={form.offersShopService} onChange={handleChange} className="accent-[#B84A62]" />
                🏬 Salon / Shop Appointment
              </label>
            </div>
          </div>

          {categories.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-2">Service Categories You Offer</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.ssrvcid}
                    type="button"
                    onClick={() => toggleCategory(cat.ssrvcid)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      form.serviceIds.includes(cat.ssrvcid)
                        ? "bg-[#B84A62] text-white border-[#B84A62]"
                        : "bg-stone-50 text-stone-700 border-stone-200"
                    }`}
                  >
                    {cat.icon ? `${cat.icon} ` : ""}{cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Short Bio / Business Description</label>
            <textarea name="bio" rows={2} value={form.bio} onChange={handleChange} placeholder="Tell customers about your expertise..." className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white font-semibold text-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Submitting Registration..." : "Register Partner Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-stone-500">
          Already registered?{" "}
          <Link href="/login-provider" className="font-semibold text-[#B84A62] hover:underline">
            Partner login
          </Link>
        </p>
      </div>
    </div>
  );
}
