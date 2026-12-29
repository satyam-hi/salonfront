"use client";

import { useState } from "react";
import Link from "next/link";
import { API_BASE } from "@/lib/api";

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    address: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/user/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok || !data.success) {
        setMessage({ type: "error", text: data.message || "Failed to register" });
        return;
      }
      setMessage({
        type: "success",
        text: `${data.message}${data.devOtp ? ` (Dev OTP: ${data.devOtp})` : ""}`,
      });
      setTimeout(() => {
        window.location.href = "/email-verify";
      }, 2500);
    } catch {
      setLoading(false);
      setMessage({ type: "error", text: "Server error. Please try again." });
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#EDE4E0] shadow-sm p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-[#1E1617]">Create Customer Account</h1>
          <p className="text-sm text-stone-500 mt-1">Book home salon & studio services effortlessly</p>
        </div>

        {message && (
          <div
            className={`mb-4 p-3 rounded-xl text-sm border ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name *</label>
            <input name="name" required value={form.name} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Email *</label>
            <input type="email" name="email" required value={form.email} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Mobile Number *</label>
            <input type="tel" name="mobile" required value={form.mobile} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Password (min 6 chars) *</label>
            <input type="password" name="password" minLength={6} required value={form.password} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Home Address (optional)</label>
            <input type="text" name="address" value={form.address} onChange={handleChange} placeholder="For faster home service checkout" className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm" />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white font-semibold text-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Registering..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-stone-500">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#B84A62] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
