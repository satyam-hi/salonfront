"use client";

import Link from "next/link";
import { formatINR } from "@/lib/api";

export default function PartnerCard({ partner }) {
  const displayName = partner.salonName || partner.name;
  const coverImage = partner.shopImages?.[0] || partner.profileImage || "";

  return (
    <Link
      href={`/partners/${partner.sprovid}`}
      className="group h-full bg-white rounded-2xl border border-[#EDE4E0] overflow-hidden shadow-sm hover:shadow-lg hover:border-[#D9BFC5] transition-all duration-200 flex flex-col"
    >
      {/* Responsive Aspect-Ratio Image Container (no distortion) */}
      <div className="relative aspect-[4/3] w-full bg-gradient-to-br from-[#F4E6E8] via-[#F9F1EC] to-[#EFE1D6] flex items-center justify-center overflow-hidden shrink-0">
        {coverImage ? (
          <img
            src={coverImage}
            alt={displayName}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-300"
            loading="lazy"
          />
        ) : (
          <span className="text-4xl sm:text-5xl opacity-60">
            {partner.partnerType === "salon" ? "🏬" : "💇‍♀️"}
          </span>
        )}

        {/* Online / Offline Badge */}
        <span
          className={`absolute top-2 left-2 sm:top-3 sm:left-3 inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-semibold shadow-sm backdrop-blur ${
            partner.isOnline
              ? "bg-emerald-600/90 text-white"
              : "bg-stone-800/80 text-stone-100"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              partner.isOnline ? "bg-emerald-200" : "bg-stone-400"
            }`}
          />
          {partner.isOnline ? "Online" : "Offline"}
        </span>

        {/* Ranking Points Badge */}
        <span className="absolute top-2 right-2 sm:top-3 sm:right-3 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-white/95 text-[#1E1617] shadow-sm border border-[#EDE4E0]">
          🏆 {partner.rankingPoints || 0}
        </span>
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-[#1E1617] text-sm sm:text-base leading-snug line-clamp-1 group-hover:text-[#B84A62] transition">
              {displayName}
            </h3>
            <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5 line-clamp-1">
              {partner.partnerType === "salon" ? "Salon / Shop" : "Individual Pro"}
              {partner.localAreaName || partner.cityName
                ? ` • ${[partner.localAreaName, partner.cityName].filter(Boolean).join(", ")}`
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-semibold text-amber-800">
            <span className="text-[#C89553]">★</span>
            <span>{partner.averageRating ? Number(partner.averageRating).toFixed(1) : "New"}</span>
          </div>
        </div>

        {/* Service Mode Badges */}
        <div className="flex flex-wrap gap-1 mt-2 sm:mt-3">
          {partner.offersHomeService && (
            <span className="text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-md bg-rose-50 text-[#B84A62] font-medium border border-rose-100">
              🏠 Home
            </span>
          )}
          {partner.offersShopService && (
            <span className="text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-medium border border-blue-100">
              🏬 Salon
            </span>
          )}
        </div>

        {/* Services Preview (hidden on tight mobile 2-col cards to preserve uniform heights) */}
        {partner.servicesPreview?.length > 0 && (
          <div className="hidden sm:block mt-3 pt-3 border-t border-stone-100 space-y-1">
            {partner.servicesPreview.slice(0, 2).map((s) => (
              <div key={s.sserviceid} className="flex justify-between text-xs text-stone-600 gap-2">
                <span className="truncate">{s.name}</span>
                <span className="font-semibold text-[#1E1617] shrink-0">
                  {formatINR(s.finalPrice)}
                </span>
              </div>
            ))}
            {partner.servicesCount > 2 && (
              <p className="text-[11px] text-[#B84A62] font-medium">
                +{partner.servicesCount - 2} more services
              </p>
            )}
          </div>
        )}

        {/* Footer — always aligned at bottom */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-stone-100 sm:border-t-0">
          <div className="min-w-0">
            {partner.startingPrice ? (
              <p className="text-[10px] sm:text-xs text-stone-500 truncate">
                From{" "}
                <span className="text-xs sm:text-sm font-extrabold text-[#1E1617]">
                  {formatINR(partner.startingPrice)}
                </span>
              </p>
            ) : (
              <p className="text-[11px] text-stone-400">View services</p>
            )}
          </div>
          <span className="shrink-0 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FAF0F2] text-[#B84A62] group-hover:bg-[#B84A62] group-hover:text-white transition">
            Book →
          </span>
        </div>
      </div>
    </Link>
  );
}
