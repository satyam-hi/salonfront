"use client";

import { useState } from "react";

export default function YouTubeShowcase({ videos = [], partnerName = "this partner" }) {
  const validVideos = Array.isArray(videos)
    ? videos.filter((v) => v?.youtubeId && /^[A-Za-z0-9_-]{11}$/.test(v.youtubeId))
    : [];

  const [activeIndex, setActiveIndex] = useState(0);

  if (validVideos.length === 0) return null;

  const safeIndex = Math.min(activeIndex, validVideos.length - 1);
  const current = validVideos[safeIndex];
  const hasMultiple = validVideos.length > 1;

  const goPrev = () =>
    setActiveIndex((prev) => (prev === 0 ? validVideos.length - 1 : prev - 1));
  const goNext = () =>
    setActiveIndex((prev) => (prev === validVideos.length - 1 ? 0 : prev + 1));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B84A62]">
            🎬 Real Work Showcase
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E1617] mt-0.5">
            Watch {partnerName} in Action
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Preview real service results directly here before you book.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#FAF0F2] text-[#B84A62] border border-rose-200 text-xs font-bold">
          {safeIndex + 1} / {validVideos.length} {validVideos.length === 1 ? "Video" : "Videos"}
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-[#EDE4E0] shadow-sm overflow-hidden">
        {/* MAIN EMBEDDED PLAYER */}
        <div className="relative bg-[#1E1617]">
          <div className="aspect-video w-full">
            <iframe
              key={current.youtubeId}
              src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?rel=0&modestbranding=1`}
              title={current.title || `${partnerName} showcase video ${safeIndex + 1}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
              className="w-full h-full border-0"
            />
          </div>

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous video"
                className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center text-lg shadow-lg backdrop-blur transition cursor-pointer"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next video"
                className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center text-lg shadow-lg backdrop-blur transition cursor-pointer"
              >
                ›
              </button>
            </>
          )}
        </div>

        {/* CAPTION */}
        {(current.title || current.description) && (
          <div className="px-4 sm:px-6 py-4 border-b border-stone-100">
            {current.title && (
              <h3 className="font-bold text-sm sm:text-base text-[#1E1617]">
                {current.title}
              </h3>
            )}
            {current.description && (
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                {current.description}
              </p>
            )}
          </div>
        )}

        {/* THUMBNAIL GALLERY / CAROUSEL */}
        {hasMultiple && (
          <div className="p-3 sm:p-4 bg-[#FAF7F5]">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {validVideos.map((vid, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={vid.videoId || vid.youtubeId}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`group text-left rounded-xl overflow-hidden border transition cursor-pointer bg-white ${
                      isActive
                        ? "border-[#B84A62] ring-2 ring-[#B84A62]/25 shadow-sm"
                        : "border-[#EDE4E0] hover:border-[#B84A62]/60"
                    }`}
                  >
                    <div className="relative aspect-video bg-stone-200 overflow-hidden">
                      <img
                        src={`https://img.youtube.com/vi/${vid.youtubeId}/hqdefault.jpg`}
                        alt={vid.title || `Video ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        loading="lazy"
                      />
                      <div
                        className={`absolute inset-0 flex items-center justify-center transition ${
                          isActive ? "bg-[#B84A62]/30" : "bg-black/25 group-hover:bg-black/40"
                        }`}
                      >
                        <span className="w-7 h-7 rounded-full bg-white/95 text-[#B84A62] flex items-center justify-center text-xs shadow">
                          ▶
                        </span>
                      </div>
                    </div>
                    <div className="px-2 py-1.5">
                      <p className="text-[11px] font-semibold text-[#1E1617] line-clamp-1">
                        {vid.title || `Video ${idx + 1}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
