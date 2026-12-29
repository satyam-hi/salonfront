"use client";

import Link from "next/link";
import { useState } from "react";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const email = e.target.email.value;
    const password = e.target.password.value;

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.message || "Login failed. Please try again.");
        setLoading(false);
        return;
      }
      window.location.href = "/customer";
    } catch {
      setLoading(false);
      setError("Server unreachable. Please try again.");
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#EDE4E0] shadow-sm p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FAF0F2] text-2xl flex items-center justify-center mb-3">
            👤
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E1617]">Customer Login</h1>
          <p className="text-sm text-stone-500 mt-1">Sign in to book appointments & manage orders</p>
        </div>

        {error && (
          <p className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-sm text-center">
            {error}
          </p>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Email</label>
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Password</label>
            <input
              name="password"
              type="password"
              required
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center space-y-2 text-xs text-stone-500">
          <p>
            <Link href="/user-forgot-password" className="text-[#B84A62] hover:underline">
              Forgot password?
            </Link>
          </p>
          <p>
            New here?{" "}
            <Link href="/register" className="font-semibold text-[#B84A62] hover:underline">
              Create customer account
            </Link>
          </p>
          <p>
            Are you a salon partner?{" "}
            <Link href="/login-provider" className="font-semibold text-[#1E1617] hover:underline">
              Partner login →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
