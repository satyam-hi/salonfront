"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE } from "@/lib/api";
import PartnerCard from "@/app/component/salon/PartnerCard";

export default function HomePage() {
  const router = useRouter();
  const [cities, setCities] = useState<Array<{ sctyid: string; name: string }>>([]);
  const [areas, setAreas] = useState<Array<{ sloctyid: string; name: string }>>([]);
  const [categories, setCategories] = useState<Array<{ ssrvcid: string; name: string; icon?: string }>>([]);
  const [topPartners, setTopPartners] = useState<Array<{ sprovid: string; [key: string]: unknown }>>([]);
  const [featuredPartners, setFeaturedPartners] = useState<Array<{ sprovid: string; [key: string]: unknown }>>([]);
  const [loading, setLoading] = useState(true);

  const [cityId, setCityId] = useState("");
  const [localAreaId, setLocalAreaId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/city`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/api/services`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/api/providers/providers?sortBy=points&limit=6`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/api/providers/providers?onlineOnly=true&limit=6`).then((r) => r.json()).catch(() => ({})),
    ]).then(([cityData, catData, topData, featData]) => {
      setCities(cityData.citys || cityData.cities || []);
      setCategories(catData.services || catData.categories || []);
      setTopPartners(topData.providers || []);
      setFeaturedPartners(featData.providers || []);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!cityId) {
      setAreas([]);
      setLocalAreaId("");
      return;
    }
    fetch(`${API_BASE}/api/local-aria?cityId=${cityId}`)
      .then((r) => r.json())
      .then((d) => setAreas(d.localAreas || []))
      .catch(() => setAreas([]));
  }, [cityId]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (cityId) params.set("cityId", cityId);
    if (localAreaId) params.set("localAreaId", localAreaId);
    if (categoryId) params.set("categoryId", categoryId);
    if (search.trim()) params.set("search", search.trim());
    router.push(`/partners?${params.toString()}`);
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-[#2B1B1F] via-[#3F2028] to-[#1E1617] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_25%_25%,#E07A90_0%,transparent_45%),radial-gradient(circle_at_80%_70%,#C89553_0%,transparent_40%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-[#F4D9DF] mb-6">
              ✨ Home Visits & Salon Appointments • Same-Day & Next-Day Booking
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Luxury Salon Services,{" "}
              <span className="text-[#E898A8]">At Home or In-Salon</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-stone-300 max-w-2xl mx-auto">
              Discover top-ranked beauty professionals and verified salons in your city.
              Transparent pricing, real-time slots, and instant online booking.
            </p>
          </div>

          {/* SEARCH BAR */}
          <form
            onSubmit={handleSearch}
            className="mt-10 max-w-5xl mx-auto bg-white rounded-2xl p-3 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
          >
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="px-3 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm outline-none focus:border-[#B84A62]"
            >
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c.sctyid} value={c.sctyid}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={localAreaId}
              onChange={(e) => setLocalAreaId(e.target.value)}
              disabled={!cityId}
              className="px-3 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm outline-none focus:border-[#B84A62] disabled:opacity-50"
            >
              <option value="">All Local Areas</option>
              {areas.map((a) => (
                <option key={a.sloctyid} value={a.sloctyid}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="px-3 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm outline-none focus:border-[#B84A62]"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.ssrvcid} value={cat.ssrvcid}>
                  {cat.icon ? `${cat.icon} ` : ""}{cat.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Haircut, facial, salon..."
              className="px-3 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm outline-none focus:border-[#B84A62]"
            />

            <button
              type="submit"
              className="py-3 px-5 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white font-semibold text-sm transition cursor-pointer shadow-md"
            >
              Search Salons
            </button>
          </form>

          {/* Trust Stats */}
          <div className="mt-10 flex flex-wrap justify-center gap-6 sm:gap-12 text-center text-sm text-stone-300">
            <div>
              <div className="text-xl font-bold text-white">Verified</div>
              <div>Salon Partners & Pros</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">Live Slots</div>
              <div>No Double Bookings</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">100% Fair</div>
              <div>Transparent Pricing</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">Ranked</div>
              <div>By Real Reviews</div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICE CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E1617]">
              Browse by Service Category
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              From quick haircuts to bridal makeup packages
            </p>
          </div>
          <Link href="/partners" className="text-sm font-semibold text-[#B84A62] hover:underline">
            View all →
          </Link>
        </div>

        {categories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EDE4E0] p-8 text-center text-stone-500 text-sm">
            {loading
              ? "Loading service categories..."
              : "No service categories added yet. Super Admin can add categories from the Admin Panel."}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
            {categories.slice(0, 10).map((cat) => (
              <Link
                key={cat.ssrvcid}
                href={`/partners?categoryId=${cat.ssrvcid}`}
                className="group bg-white rounded-2xl border border-[#EDE4E0] p-4 text-center hover:border-[#B84A62] hover:shadow-md transition"
              >
                <div className="w-12 h-12 mx-auto rounded-xl bg-[#FAF0F2] flex items-center justify-center text-2xl group-hover:scale-110 transition">
                  {cat.icon || "✨"}
                </div>
                <h3 className="mt-3 font-semibold text-sm text-[#1E1617] group-hover:text-[#B84A62]">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* FEATURED ONLINE PARTNERS */}
      {featuredPartners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1E1617]">
                Available Online Now
              </h2>
              <p className="text-sm text-stone-500 mt-1">
                Book same-day or next-day appointments instantly
              </p>
            </div>
            <Link
              href="/partners?onlineOnly=true"
              className="text-sm font-semibold text-[#B84A62] hover:underline"
            >
              See all online →
            </Link>
          </div>
          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {featuredPartners.map((p) => (
              <PartnerCard key={p.sprovid} partner={p} />
            ))}
          </div>
        </section>
      )}

      {/* TOP RANKED PARTNERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E1617]">
              Top-Ranked Salon Partners
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              Ranked by completed orders and verified customer ratings
            </p>
          </div>
          <Link
            href="/partners?sortBy=points"
            className="text-sm font-semibold text-[#B84A62] hover:underline"
          >
            Leaderboard →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 sm:h-72 rounded-2xl bg-white border border-stone-200 animate-pulse" />
            ))}
          </div>
        ) : topPartners.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EDE4E0] p-10 text-center">
            <div className="text-4xl mb-3">💇‍♀️</div>
            <h3 className="font-bold text-lg text-[#1E1617]">No approved partners live yet</h3>
            <p className="text-sm text-stone-500 mt-1 mb-5">
              Be the first beauty professional or salon owner to join saty-salon.
            </p>
            <Link
              href="/register-provider"
              className="inline-block px-6 py-2.5 rounded-full bg-[#B84A62] text-white text-sm font-semibold hover:bg-[#9D3B51] transition"
            >
              Register as a Partner
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {topPartners.map((p) => (
              <PartnerCard key={p.sprovid} partner={p} />
            ))}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white border-y border-[#EDE4E0] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E1617]">
              How saty-salon Works
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              Book trusted beauty care in three effortless steps
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                icon: "🔍",
                title: "Discover Nearby Pros",
                desc: "Filter by city, area, service category, rating, and choose between individual pros or salons.",
              },
              {
                step: "02",
                icon: "📅",
                title: "Pick Your Live Slot",
                desc: "Choose home visit or salon appointment for today or tomorrow with zero double-booking risk.",
              },
              {
                step: "03",
                icon: "⭐",
                title: "Enjoy & Rate",
                desc: "Get pampered on time, then rate your experience to reward top-performing beauty professionals.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-[#FAF7F5] border border-[#EDE4E0] p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl">{item.icon}</span>
                  <span className="text-xs font-bold text-[#B84A62] bg-rose-50 px-2.5 py-1 rounded-full">
                    Step {item.step}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-[#1E1617]">{item.title}</h3>
                <p className="text-sm text-stone-600 mt-2">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARTNER CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl bg-gradient-to-r from-[#B84A62] to-[#7D2B3E] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-100">
              For Salons & Freelance Beauticians
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">
              Grow Your Beauty Business With saty-salon
            </h2>
            <p className="text-sm sm:text-base text-rose-100 mt-2">
              Zero upfront fees! Pay 10% platform commission only after generating ₹5,000 in
              completed sales. Control your own schedule, services, and online status.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/register-provider"
              className="px-6 py-3 rounded-full bg-white text-[#9D3B51] font-bold text-sm hover:bg-rose-50 transition shadow"
            >
              Join as Partner
            </Link>
            <Link
              href="/login-provider"
              className="px-6 py-3 rounded-full border border-white/40 text-white font-semibold text-sm hover:bg-white/10 transition"
            >
              Partner Login
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
