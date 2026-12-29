"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/me-super-admin", label: "Overview" },
  { href: "/me-super-admin/partners", label: "Partners" },
  { href: "/me-super-admin/customers", label: "Customers" },
  { href: "/me-super-admin/orders", label: "Orders" },
  { href: "/me-super-admin/payments", label: "Payments" },
  { href: "/me-super-admin/cities", label: "Cities" },
  { href: "/me-super-admin/local-areas", label: "Areas" },
  { href: "/me-super-admin/categories", label: "Categories" },
  { href: "/me-super-admin/settings", label: "Settings" },
];

export default function SuperAdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/admin-logout", { cache: "no-store" });
    router.push("/super-admin-login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#1E1617] text-white border-b border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/me-super-admin" className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-lg bg-[#B84A62] flex items-center justify-center text-sm">
            🛡️
          </span>
          <span className="font-extrabold text-base">
            saty-salon <span className="text-[#E898A8]">Admin</span>
          </span>
        </Link>

        <nav className="hidden xl:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                pathname === item.href
                  ? "bg-[#B84A62] text-white"
                  : "text-stone-300 hover:bg-white/10"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden xl:flex items-center gap-3">
          <Link href="/" className="text-xs text-stone-400 hover:text-white">
            Site ↗
          </Link>
          <button
            onClick={handleLogout}
            className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-rose-600 text-xs font-semibold transition cursor-pointer"
          >
            Logout
          </button>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="xl:hidden p-2 rounded-lg border border-stone-700 text-stone-200"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {open && (
        <nav className="xl:hidden bg-[#261B1D] border-t border-stone-800 px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold ${
                pathname === item.href ? "bg-[#B84A62] text-white" : "text-stone-300 bg-white/5"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="col-span-2 mt-1 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold"
          >
            Logout
          </button>
        </nav>
      )}
    </header>
  );
}
