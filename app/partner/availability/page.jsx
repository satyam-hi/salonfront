"use client";

import { useEffect, useState } from "react";
import { API_BASE, DAY_NAMES, getSessionCookies, getTodayTomorrowDates } from "@/lib/api";

export default function PartnerAvailabilityPage() {
  const [session, setSession] = useState(null);
  const [form, setForm] = useState({
    workingDays: [1, 2, 3, 4, 5, 6],
    openingTime: "09:00",
    closingTime: "21:00",
    slotIntervalMinutes: 30,
    minAdvanceMinutes: 15,
    breakTimes: [],
    unavailableDates: [],
  });
  const [platformMin, setPlatformMin] = useState(15);
  const [newBreak, setNewBreak] = useState({ start: "13:00", end: "14:00", label: "Lunch Break" });
  const [newUnavailDate, setNewUnavailDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [previewSlots, setPreviewSlots] = useState([]);
  const { today } = getTodayTomorrowDates();

  useEffect(() => {
    getSessionCookies().then((s) => {
      setSession(s);
      if (s?.token) {
        fetch(`${API_BASE}/api/salon/partner/availability`, {
          headers: { Authorization: `Bearer ${s.token}` },
        })
          .then((r) => r.json())
          .then((data) => {
            if (data.success && data.availability) {
              setForm({
                workingDays: data.availability.workingDays || [0, 1, 2, 3, 4, 5, 6],
                openingTime: data.availability.openingTime || "09:00",
                closingTime: data.availability.closingTime || "21:00",
                slotIntervalMinutes: data.availability.slotIntervalMinutes || 30,
                minAdvanceMinutes: data.availability.minAdvanceMinutes || 15,
                breakTimes: data.availability.breakTimes || [],
                unavailableDates: data.availability.unavailableDates || [],
              });
              setPlatformMin(data.platformMinAdvanceMinutes || 15);
            }
          })
          .finally(() => setLoading(false));

        fetch(`${API_BASE}/api/salon/slots/${s.id}?date=${today}&durationMinutes=30`)
          .then((r) => r.json())
          .then((d) => { if (d.success) setPreviewSlots(d.slots || []); })
          .catch(() => {});
      }
    });
  }, [today]);

  const toggleDay = (d) => {
    setForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(d)
        ? prev.workingDays.filter((x) => x !== d)
        : [...prev.workingDays, d].sort(),
    }));
  };

  const addBreak = () => {
    if (!newBreak.start || !newBreak.end) return;
    setForm((prev) => ({ ...prev, breakTimes: [...prev.breakTimes, { ...newBreak }] }));
  };

  const addUnavailableDate = () => {
    if (!newUnavailDate || form.unavailableDates.includes(newUnavailDate)) return;
    setForm((prev) => ({ ...prev, unavailableDates: [...prev.unavailableDates, newUnavailDate].sort() }));
    setNewUnavailDate("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/salon/partner/availability`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          ...form,
          slotIntervalMinutes: Number(form.slotIntervalMinutes),
          minAdvanceMinutes: Number(form.minAdvanceMinutes),
        }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
      if (data.success && session?.id) {
        fetch(`${API_BASE}/api/salon/slots/${session.id}?date=${today}&durationMinutes=30`)
          .then((r) => r.json())
          .then((d) => { if (d.success) setPreviewSlots(d.slots || []); });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-center text-stone-500 py-10">Loading availability...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Availability & Slot Settings</h1>
        <p className="text-sm text-stone-500">
          Customers can book same-day or next-day appointments only. Slots adjust automatically to service duration.
        </p>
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

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#EDE4E0] p-6 space-y-6 shadow-sm">
        {/* Working Days */}
        <div>
          <label className="block text-sm font-bold text-[#1E1617] mb-2">Working Days</label>
          <div className="flex flex-wrap gap-2">
            {DAY_NAMES.map((name, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => toggleDay(idx)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  form.workingDays.includes(idx)
                    ? "bg-[#B84A62] text-white border-[#B84A62]"
                    : "bg-stone-50 text-stone-600 border-stone-200"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Hours & Advance Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Opening Time</label>
            <input type="time" value={form.openingTime} onChange={(e) => setForm({ ...form, openingTime: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Closing Time</label>
            <input type="time" value={form.closingTime} onChange={(e) => setForm({ ...form, closingTime: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Slot Interval (mins)</label>
            <select value={form.slotIntervalMinutes} onChange={(e) => setForm({ ...form, slotIntervalMinutes: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm">
              {[15, 30, 45, 60].map((v) => <option key={v} value={v}>Every {v} minutes</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Min Advance Booking (mins ≥ {platformMin})
            </label>
            <input
              type="number"
              min={platformMin}
              max={1440}
              value={form.minAdvanceMinutes}
              onChange={(e) => setForm({ ...form, minAdvanceMinutes: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            />
          </div>
        </div>

        {/* Break Times */}
        <div>
          <label className="block text-sm font-bold text-[#1E1617] mb-2">Break Times</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {form.breakTimes.map((b, idx) => (
              <span key={idx} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                {b.label || "Break"}: {b.start}–{b.end}
                <button type="button" onClick={() => setForm((p) => ({ ...p, breakTimes: p.breakTimes.filter((_, i) => i !== idx) }))} className="font-bold text-rose-600 cursor-pointer">×</button>
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <input type="text" placeholder="Label" value={newBreak.label} onChange={(e) => setNewBreak({ ...newBreak, label: e.target.value })} className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs" />
            <input type="time" value={newBreak.start} onChange={(e) => setNewBreak({ ...newBreak, start: e.target.value })} className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs" />
            <span className="text-xs text-stone-400">to</span>
            <input type="time" value={newBreak.end} onChange={(e) => setNewBreak({ ...newBreak, end: e.target.value })} className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs" />
            <button type="button" onClick={addBreak} className="px-4 py-2 rounded-xl bg-stone-800 text-white text-xs font-semibold cursor-pointer">
              + Add Break
            </button>
          </div>
        </div>

        {/* Unavailable Dates */}
        <div>
          <label className="block text-sm font-bold text-[#1E1617] mb-2">Unavailable Dates (Days Off)</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {form.unavailableDates.map((d) => (
              <span key={d} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                {d}
                <button type="button" onClick={() => setForm((p) => ({ ...p, unavailableDates: p.unavailableDates.filter((x) => x !== d) }))} className="font-bold cursor-pointer">×</button>
              </span>
            ))}
          </div>
          <div className="flex gap-2 items-center">
            <input type="date" value={newUnavailDate} onChange={(e) => setNewUnavailDate(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs" />
            <button type="button" onClick={addUnavailableDate} className="px-4 py-2 rounded-xl bg-stone-800 text-white text-xs font-semibold cursor-pointer">
              + Block Date
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving Settings..." : "Save Availability Settings"}
        </button>
      </form>

      {/* LIVE SLOT PREVIEW */}
      <div className="bg-white rounded-2xl border border-[#EDE4E0] p-6 shadow-sm">
        <h3 className="font-bold text-sm text-[#1E1617] mb-3">
          Live Preview — Today&apos;s Slots ({today}, 30 min sample)
        </h3>
        {previewSlots.length === 0 ? (
          <p className="text-xs text-stone-400">No slots available for today with current settings.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {previewSlots.map((s) => (
              <span
                key={s.startTime}
                title={s.reason || "Available"}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  s.available
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-stone-100 text-stone-400 border-stone-200 line-through"
                }`}
              >
                {s.startTime}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
