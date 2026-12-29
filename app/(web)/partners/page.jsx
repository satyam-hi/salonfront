"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { API_BASE } from "@/lib/api";
import PartnerCard from "@/app/component/salon/PartnerCard";

function PartnersDirectoryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [cities, setCities] = useState([]);
  const [areas, setAreas] = useState([]);
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [filters, setFilters] = useState({
    cityId: searchParams.get("cityId") || "",
    localAreaId: searchParams.get("localAreaId") || "",
    categoryId: searchParams.get("categoryId") || "",
    serviceType: searchParams.get("serviceType") || "",
    partnerType: searchParams.get("partnerType") || "",
    onlineOnly: searchParams.get("onlineOnly") === "true",
    search: searchParams.get("search") || "",
    sortBy: searchParams.get("sortBy") || "rank",
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/city`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/api/services`).then((r) => r.json()).catch(() => ({})),
    ]).then(([cData, catData]) => {
      setCities(cData.citys || cData.cities || []);
      setCategories(catData.services || catData.categories || []);
    });
  }, []);

  useEffect(() => {
    if (!filters.cityId) {
      setAreas([]);
      return;
    }
    fetch(`${API_BASE}/api/local-aria?cityId=${filters.cityId}`)
      .then((r) => r.json())
      .then((d) => setAreas(d.localAreas || []))
      .catch(() => setAreas([]));
  }, [filters.cityId]);

  const fetchProviders = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (filters.cityId) q.set("cityId", filters.cityId);
      if (filters.localAreaId) q.set("localAreaId", filters.localAreaId);
      if (filters.categoryId) q.set("categoryId", filters.categoryId);
      if (filters.serviceType) q.set("serviceType", filters.serviceType);
      if (filters.partnerType) q.set("partnerType", filters.partnerType);
      if (filters.onlineOnly) q.set("onlineOnly", "true");
      if (filters.search.trim()) q.set("search", filters.search.trim());
      if (filters.sortBy) q.set("sortBy", filters.sortBy);
      q.set("page", String(page));
      q.set("limit", "12");

      const res = await fetch(`${API_BASE}/api/providers/providers?${q.toString()}`);
      const data = await res.json();
      if (data.success) {
        setProviders(data.providers || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchProviders();
  }, [fetchProviders]);

  const updateFilter = (key, value) => {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "cityId" ? { localAreaId: "" } : {}),
    }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({
      cityId: "",
      localAreaId: "",
      categoryId: "",
      serviceType: "",
      partnerType: "",
      onlineOnly: false,
      search: "",
      sortBy: "rank",
    });
    router.replace("/partners");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1617]">
            Discover Salon Partners
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Showing {pagination.total} verified beauty professionals & salons ranked by performance
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-stone-600">Sort by:</label>
          <select
            value={filters.sortBy}
            onChange={(e) => updateFilter("sortBy", e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm outline-none focus:border-[#B84A62]"
          >
            <option value="rank">Best Match (Online + Rank)</option>
            <option value="points">Highest Ranking Points</option>
            <option value="rating">Highest Customer Rating</option>
            <option value="newest">Newest Partners</option>
          </select>
        </div>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-white rounded-2xl border border-[#EDE4E0] p-4 sm:p-5 shadow-sm mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            placeholder="Search salon name or service..."
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
          />

          <select
            value={filters.cityId}
            onChange={(e) => updateFilter("cityId", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c.sctyid} value={c.sctyid}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={filters.localAreaId}
            onChange={(e) => updateFilter("localAreaId", e.target.value)}
            disabled={!filters.cityId}
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62] disabled:opacity-50"
          >
            <option value="">All Local Areas</option>
            {areas.map((a) => (
              <option key={a.sloctyid} value={a.sloctyid}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={filters.categoryId}
            onChange={(e) => updateFilter("categoryId", e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
          >
            <option value="">All Service Categories</option>
            {categories.map((cat) => (
              <option key={cat.ssrvcid} value={cat.ssrvcid}>
                {cat.icon ? `${cat.icon} ` : ""}{cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.serviceType}
              onChange={(e) => updateFilter("serviceType", e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium outline-none"
            >
              <option value="">All Service Modes</option>
              <option value="home">🏠 Home Service Only</option>
              <option value="shop">🏬 Salon Visit Only</option>
            </select>

            <select
              value={filters.partnerType}
              onChange={(e) => updateFilter("partnerType", e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium outline-none"
            >
              <option value="">All Partner Types</option>
              <option value="individual">Individual Professionals</option>
              <option value="salon">Salon / Shop Owners</option>
            </select>

            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filters.onlineOnly}
                onChange={(e) => updateFilter("onlineOnly", e.target.checked)}
                className="accent-[#B84A62]"
              />
              Online Now Only
            </label>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#B84A62] hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* RESULTS GRID */}
      {loading ? (
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 sm:h-72 rounded-2xl bg-white border border-stone-200 animate-pulse" />
          ))}
        </div>
      ) : providers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-12 text-center">
          <div className="text-4xl mb-3">🔍</div>
          <h3 className="font-bold text-lg text-[#1E1617]">No matching salon partners found</h3>
          <p className="text-sm text-stone-500 mt-1 mb-4">
            Try clearing some filters or searching a different city or service.
          </p>
          <button
            onClick={resetFilters}
            className="px-5 py-2 rounded-full bg-[#B84A62] text-white text-sm font-semibold hover:bg-[#9D3B51] cursor-pointer"
          >
            Show All Partners
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {providers.map((p) => (
              <PartnerCard key={p.sprovid} partner={p} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-10">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium disabled:opacity-40 cursor-pointer"
              >
                ← Prev
              </button>
              <span className="text-sm text-stone-600">
                Page <strong>{pagination.page}</strong> of {pagination.totalPages}
              </span>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium disabled:opacity-40 cursor-pointer"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function PartnersPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading directory...</div>}>
      <PartnersDirectoryContent />
    </Suspense>
  );
}
