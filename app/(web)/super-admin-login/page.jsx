"use client";

import { useState } from "react";

export default function SuperAdminLoginPage() {
  const [mode, setMode] = useState("code"); // "code" | "email"
  const [adminCode, setAdminCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "code" ? { adminCode } : { email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Invalid credentials");
        setLoading(false);
        return;
      }
      window.location.href = "/me-super-admin";
    } catch {
      setError("Server error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#EDE4E0] shadow-sm p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1E1617] text-white text-2xl flex items-center justify-center mb-3">
            🛡️
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E1617]">Super Admin Login</h1>
          <p className="text-sm text-stone-500 mt-1">Platform administration & marketplace control</p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl mb-5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("code")}
            className={`py-2 rounded-lg cursor-pointer ${mode === "code" ? "bg-white shadow text-[#1E1617]" : "text-stone-500"}`}
          >
            Admin Code
          </button>
          <button
            type="button"
            onClick={() => setMode("email")}
            className={`py-2 rounded-lg cursor-pointer ${mode === "email" ? "bg-white shadow text-[#1E1617]" : "text-stone-500"}`}
          >
            Email & Password
          </button>
        </div>

        {error && (
          <p className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-sm text-center">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "code" ? (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Admin Code</label>
              <input
                type="password"
                required
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="Enter Super Admin code"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                />
              </div>
            </>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#1E1617] hover:bg-stone-800 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Verifying..." : "Enter Admin Panel"}
          </button>
        </form>
      </div>
    </div>
  );
}
