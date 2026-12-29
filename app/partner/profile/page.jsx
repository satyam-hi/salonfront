"use client";

import { useEffect, useState } from "react";
import { API_BASE, getSessionCookies } from "@/lib/api";

export default function PartnerProfilePage() {
  const [session, setSession] = useState(null);
  const [cities, setCities] = useState([]);
  const [areas, setAreas] = useState([]);
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    partnerType: "individual",
    salonName: "",
    cityId: "",
    localAreaId: "",
    coverageAreaIds: [],
    address: "",
    bio: "",
    experienceYears: 0,
    profileImage: "",
    shopImagesText: "",
    offersHomeService: true,
    offersShopService: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/city`).then((r) => r.json()).then((d) => setCities(d.citys || [])).catch(() => {});
    getSessionCookies().then((s) => {
      setSession(s);
      if (s?.id) {
        fetch(`${API_BASE}/api/providers/provider/${s.id}`, {
          headers: s.token ? { Authorization: `Bearer ${s.token}` } : {},
        })
          .then((r) => r.json())
          .then((d) => {
            if (d.success && d.provider) {
              const p = d.provider;
              setForm({
                name: p.name || "",
                mobile: p.mobile || "",
                partnerType: p.partnerType || "individual",
                salonName: p.salonName || "",
                cityId: p.cityId || "",
                localAreaId: p.localAreaId || "",
                coverageAreaIds: p.coverageAreaIds || [],
                address: p.address || "",
                bio: p.bio || "",
                experienceYears: p.experienceYears || 0,
                profileImage: p.profileImage || "",
                shopImagesText: (p.shopImages || []).join("\n"),
                offersHomeService: Boolean(p.offersHomeService),
                offersShopService: Boolean(p.offersShopService),
              });
            }
          })
          .finally(() => setLoading(false));
      }
    });
  }, []);

  useEffect(() => {
    if (!form.cityId) { setAreas([]); return; }
    fetch(`${API_BASE}/api/local-aria?cityId=${form.cityId}`)
      .then((r) => r.json())
      .then((d) => setAreas(d.localAreas || []))
      .catch(() => {});
  }, [form.cityId]);

  const toggleCoverage = (id) => {
    setForm((prev) => ({
      ...prev,
      coverageAreaIds: prev.coverageAreaIds.includes(id)
        ? prev.coverageAreaIds.filter((x) => x !== id)
        : [...prev.coverageAreaIds, id],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const shopImages = form.shopImagesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`${API_BASE}/api/providers/update-profile/${session.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          name: form.name,
          mobile: form.mobile,
          partnerType: form.partnerType,
          salonName: form.salonName,
          cityId: form.cityId || null,
          localAreaId: form.localAreaId || null,
          coverageAreaIds: form.coverageAreaIds,
          address: form.address,
          bio: form.bio,
          experienceYears: Number(form.experienceYears) || 0,
          profileImage: form.profileImage,
          shopImages,
          offersHomeService: form.offersHomeService,
          offersShopService: form.offersShopService,
        }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-center text-stone-500 py-10">Loading profile...</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Partner Profile & Coverage Areas</h1>
        <p className="text-sm text-stone-500">Manage your public salon profile, location, and images.</p>
      </div>

      {msg && (
        <div className={`p-3.5 rounded-xl text-sm border ${msg.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
          {msg.text}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#EDE4E0] p-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Mobile Number</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Partner Type</label>
            <select value={form.partnerType} onChange={(e) => setForm({ ...form, partnerType: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm">
              <option value="individual">Individual Professional</option>
              <option value="salon">Salon / Shop Owner</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Salon / Shop Name</label>
            <input value={form.salonName} onChange={(e) => setForm({ ...form, salonName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">City</label>
            <select value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value, localAreaId: "", coverageAreaIds: [] })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm">
              <option value="">Select City</option>
              {cities.map((c) => <option key={c.sctyid} value={c.sctyid}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Primary Local Area</label>
            <select value={form.localAreaId} onChange={(e) => setForm({ ...form, localAreaId: e.target.value })} disabled={!form.cityId} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50">
              <option value="">Select Area</option>
              {areas.map((a) => <option key={a.sloctyid} value={a.sloctyid}>{a.name}</option>)}
            </select>
          </div>
        </div>

        {areas.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-2">Additional Service Coverage Areas</label>
            <div className="flex flex-wrap gap-2">
              {areas.map((a) => (
                <button
                  key={a.sloctyid}
                  type="button"
                  onClick={() => toggleCoverage(a.sloctyid)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                    form.coverageAreaIds.includes(a.sloctyid)
                      ? "bg-[#B84A62] text-white border-[#B84A62]"
                      : "bg-stone-50 text-stone-600 border-stone-200"
                  }`}
                >
                  {a.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Address</label>
          <textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Experience (Years)</label>
            <input type="number" min="0" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Profile Image URL</label>
            <input type="url" value={form.profileImage} onChange={(e) => setForm({ ...form, profileImage: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Salon / Shop Image URLs (one per line)</label>
          <textarea rows={2} value={form.shopImagesText} onChange={(e) => setForm({ ...form, shopImagesText: e.target.value })} placeholder="https://..." className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        </div>

        <div className="flex gap-4 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.offersHomeService} onChange={(e) => setForm({ ...form, offersHomeService: e.target.checked })} className="accent-[#B84A62]" />
            Home Service Available
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.offersShopService} onChange={(e) => setForm({ ...form, offersShopService: e.target.checked })} className="accent-[#B84A62]" />
            Salon Appointments Available
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Bio</label>
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving..." : "Save Profile Changes"}
        </button>
      </form>
    </div>
  );
}
