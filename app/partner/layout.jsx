"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/partner", label: "Overview", icon: "📊" },
  { href: "/partner/orders", label: "Orders", icon: "📅" },
  { href: "/partner/services", label: "Services", icon: "✂️" },
  { href: "/partner/availability", label: "Availability", icon: "⏰" },
  { href: "/partner/earnings", label: "Sales & Points", icon: "💰" },
  { href: "/partner/profile", label: "Profile", icon: "⚙️" },
];

export default function PartnerLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/logout", { cache: "no-store" });
    router.push("/login-provider");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#FAF7F5] flex flex-col">
      <header className="sticky top-0 z-40 bg-white border-b border-[#EDE4E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/partner" className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#B84A62] text-white flex items-center justify-center">
              💇‍♀️
            </span>
            <span className="font-extrabold text-[#1E1617]">
              saty-salon <span className="text-[#B84A62]">Partner</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-[#FAF0F2] text-[#B84A62]"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  <span className="mr-1.5">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <Link href="/" className="text-xs font-medium text-stone-500 hover:text-[#B84A62]">
              Marketplace ↗
            </Link>
            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded-full border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer"
            >
              Logout
            </button>
          </div>

          <button
            onClick={() => setOpen(!open)}
            className="lg:hidden p-2 rounded-lg border border-stone-200 text-stone-700"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>

        {open && (
          <nav className="lg:hidden bg-white border-t border-stone-100 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                  pathname === item.href ? "bg-[#FAF0F2] text-[#B84A62]" : "text-stone-700"
                }`}
              >
                {item.icon} {item.label}
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="block w-full text-left px-3 py-2 text-sm font-semibold text-rose-600"
            >
              Logout
            </button>
          </nav>
        )}
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
