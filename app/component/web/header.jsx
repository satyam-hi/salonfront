"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Header() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [session, setSession] = useState({ token: null, role: null, id: null });

  const loginRef = useRef(null);
  const registerRef = useRef(null);

  useEffect(() => {
    fetch("/api/cookies", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSession(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (loginRef.current && !loginRef.current.contains(e.target)) setLoginOpen(false);
      if (registerRef.current && !registerRef.current.contains(e.target)) setRegisterOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/logout", { cache: "no-store" });
    setSession({ token: null, role: null, id: null });
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#EDE4E0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#B84A62] to-[#8C2F45] text-white flex items-center justify-center text-lg shadow-sm">
            ✨
          </span>
          <div className="leading-tight">
            <span className="text-lg font-extrabold tracking-tight text-[#1E1617]">
              saty-<span className="text-[#B84A62]">salon</span>
            </span>
            <p className="text-[10px] text-stone-500 font-medium -mt-0.5 hidden sm:block">
              Salon & Beauty Marketplace
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700">
          <Link href="/" className="hover:text-[#B84A62] transition">
            Home
          </Link>
          <Link href="/partners" className="hover:text-[#B84A62] transition">
            Find Salons
          </Link>
          <Link href="/partners?serviceType=home" className="hover:text-[#B84A62] transition">
            Home Services
          </Link>

          {session?.token ? (
            <>
              <Link
                href={session.role === "2" ? "/partner" : "/customer"}
                className="px-4 py-2 rounded-full bg-[#B84A62] text-white hover:bg-[#9D3B51] transition shadow-sm"
              >
                {session.role === "2" ? "Partner Panel" : "My Dashboard"}
              </Link>
              <button
                onClick={handleLogout}
                className="text-stone-500 hover:text-rose-600 transition cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <div ref={loginRef} className="relative">
                <button
                  onClick={() => {
                    setLoginOpen(!loginOpen);
                    setRegisterOpen(false);
                  }}
                  className="hover:text-[#B84A62] transition flex items-center gap-1 cursor-pointer"
                >
                  Login <span className="text-xs">▾</span>
                </button>
                {loginOpen && (
                  <div className="absolute right-0 mt-3 w-48 bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-50">
                    <Link
                      href="/login"
                      onClick={() => setLoginOpen(false)}
                      className="block px-4 py-2 hover:bg-[#FAF7F5] text-stone-800"
                    >
                      👤 Customer Login
                    </Link>
                    <Link
                      href="/login-provider"
                      onClick={() => setLoginOpen(false)}
                      className="block px-4 py-2 hover:bg-[#FAF7F5] text-stone-800"
                    >
                      💇 Partner Login
                    </Link>
                    <div className="border-t border-stone-100 my-1" />
                    <Link
                      href="/super-admin-login"
                      onClick={() => setLoginOpen(false)}
                      className="block px-4 py-2 hover:bg-[#FAF7F5] text-xs text-stone-500"
                    >
                      🛡️ Super Admin
                    </Link>
                  </div>
                )}
              </div>

              <div ref={registerRef} className="relative">
                <button
                  onClick={() => {
                    setRegisterOpen(!registerOpen);
                    setLoginOpen(false);
                  }}
                  className="px-4 py-2 rounded-full bg-[#B84A62] text-white hover:bg-[#9D3B51] transition shadow-sm cursor-pointer"
                >
                  Join Free ▾
                </button>
                {registerOpen && (
                  <div className="absolute right-0 mt-3 w-52 bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-50">
                    <Link
                      href="/register"
                      onClick={() => setRegisterOpen(false)}
                      className="block px-4 py-2.5 hover:bg-[#FAF7F5] text-stone-800"
                    >
                      <div className="font-semibold">Customer Sign Up</div>
                      <div className="text-xs text-stone-500">Book salons & home beauty</div>
                    </Link>
                    <Link
                      href="/register-provider"
                      onClick={() => setRegisterOpen(false)}
                      className="block px-4 py-2.5 hover:bg-[#FAF7F5] text-stone-800"
                    >
                      <div className="font-semibold">Become a Partner</div>
                      <div className="text-xs text-stone-500">Salon owners & stylists</div>
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg border border-stone-200 text-stone-700"
          aria-label="Toggle Menu"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <nav className="md:hidden bg-white border-t border-stone-100 px-5 py-4 space-y-3 text-sm font-medium">
          <Link href="/" onClick={() => setOpen(false)} className="block py-1">
            Home
          </Link>
          <Link href="/partners" onClick={() => setOpen(false)} className="block py-1">
            Find Salons
          </Link>
          <Link href="/partners?serviceType=home" onClick={() => setOpen(false)} className="block py-1">
            Home Services
          </Link>
          <div className="border-t border-stone-100 pt-3 space-y-2">
            {session?.token ? (
              <>
                <Link
                  href={session.role === "2" ? "/partner" : "/customer"}
                  onClick={() => setOpen(false)}
                  className="block w-full text-center py-2.5 rounded-xl bg-[#B84A62] text-white"
                >
                  {session.role === "2" ? "Partner Panel" : "My Dashboard"}
                </Link>
                <button
                  onClick={handleLogout}
                  className="block w-full text-center py-2 rounded-xl border border-stone-200 text-rose-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="block py-1.5">
                  Customer Login
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="block py-1.5">
                  Customer Sign Up
                </Link>
                <Link href="/login-provider" onClick={() => setOpen(false)} className="block py-1.5">
                  Partner Login
                </Link>
                <Link
                  href="/register-provider"
                  onClick={() => setOpen(false)}
                  className="block w-full text-center py-2.5 rounded-xl bg-[#B84A62] text-white"
                >
                  Become a Partner
                </Link>
                <Link href="/super-admin-login" onClick={() => setOpen(false)} className="block py-1 text-stone-500 text-xs">
                  Super Admin Login
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
