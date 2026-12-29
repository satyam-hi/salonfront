"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  API_BASE,
  formatINR,
  formatFriendlyDate,
  getSessionCookies,
  getTodayTomorrowDates,
  getOrderServiceItems,
  DAY_NAMES,
} from "@/lib/api";
import StarRating from "@/app/component/salon/StarRating";
import PushNotificationCard from "@/app/component/salon/PushNotificationCard";
import YouTubeShowcase from "@/app/component/salon/YouTubeShowcase";

const CART_STORAGE_KEY = "saty_salon_booking_cart";

const makeIdempotencyKey = () =>
  `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export default function PartnerDetailPage() {
  const { sprovid } = useParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [partner, setPartner] = useState(null);
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [markupPercent, setMarkupPercent] = useState(10);
  const [session, setSession] = useState({ token: null, role: null, id: null });

  // Multi-service cart state (strictly single-partner)
  const [selectedItems, setSelectedItems] = useState([]); // [{ service, quantity, variant }]
  const [otherPartnerWarning, setOtherPartnerWarning] = useState(null); // { partnerId, partnerName, pendingSvc }
  const [serviceType, setServiceType] = useState("home");
  const { today, tomorrow } = getTodayTomorrowDates();
  const [appointmentDate, setAppointmentDate] = useState(today);
  const [slotsData, setSlotsData] = useState({
    loading: false,
    slots: [],
    allowedDates: [today, tomorrow],
    reason: "",
    canBook: true,
  });
  const [selectedSlot, setSelectedSlot] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState("select"); // "select" | "review" | "success"
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [createdAppointment, setCreatedAppointment] = useState(null);
  const [checkoutKey, setCheckoutKey] = useState("");
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Prevent background scrolling & support Escape close while mobile Cart modal is open
  useEffect(() => {
    if (!mobileCartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileCartOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileCartOpen]);

  useEffect(() => {
    getSessionCookies().then(setSession).catch(() => {});
  }, []);

  useEffect(() => {
    if (!sprovid) return;
    setLoading(true);
    fetch(`${API_BASE}/api/providers/provider/${sprovid}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setPartner(data.provider);
          const freshServices = data.services || [];
          setServices(freshServices);
          setReviews(data.reviews || []);
          setAvailability(data.availability || null);
          setMarkupPercent(data.markupPercent ?? 10);

          // Restore cart ONLY if it belongs to this same partner
          try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            if (raw) {
              const saved = JSON.parse(raw);
              if (saved?.partnerId === sprovid && Array.isArray(saved.items)) {
                const svcMap = Object.fromEntries(freshServices.map((s) => [s.sserviceid, s]));
                const validItems = saved.items
                  .filter((i) => svcMap[i.serviceId])
                  .map((i) => ({
                    service: svcMap[i.serviceId],
                    quantity: Math.min(10, Math.max(1, Number(i.quantity) || 1)),
                    variant: i.variant || "",
                  }));
                setSelectedItems(validItems);
              }
            }
          } catch {
            // ignore corrupted storage
          }
        }
      })
      .finally(() => setLoading(false));
  }, [sprovid]);

  // Persist cart cleanly whenever selection changes
  useEffect(() => {
    if (!partner) return;
    if (selectedItems.length === 0) {
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.partnerId === partner.sprovid) {
            localStorage.removeItem(CART_STORAGE_KEY);
          }
        }
      } catch {
        // ignore
      }
      return;
    }
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        partnerId: partner.sprovid,
        partnerName: partner.salonName || partner.name,
        items: selectedItems.map((i) => ({
          serviceId: i.service.sserviceid,
          quantity: i.quantity,
          variant: i.variant || "",
        })),
      })
    );
  }, [selectedItems, partner]);

  // Prefill customer saved address
  useEffect(() => {
    if (session?.token && session?.role === "1" && session?.id) {
      fetch(`${API_BASE}/api/user/user/${session.id}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.success && d.user?.address) setCustomerAddress(d.user.address);
        })
        .catch(() => {});
    }
  }, [session]);

  // Computed service compatibility & totals (display preview only; backend recalculates authoritatively)
  const summary = useMemo(() => {
    const subtotalPartner = selectedItems.reduce(
      (sum, i) => sum + Number(i.service.partnerPrice) * i.quantity,
      0
    );
    const totalMarkup = selectedItems.reduce(
      (sum, i) => sum + Number(i.service.markupAmount) * i.quantity,
      0
    );
    const grandTotal = selectedItems.reduce(
      (sum, i) => sum + Number(i.service.finalPrice) * i.quantity,
      0
    );
    const totalDuration = selectedItems.reduce(
      (sum, i) => sum + Number(i.service.durationMinutes) * i.quantity,
      0
    );
    const totalQty = selectedItems.reduce((sum, i) => sum + i.quantity, 0);

    const canHome = selectedItems.every(
      (i) => i.service.serviceType === "home" || i.service.serviceType === "both"
    );
    const canShop = selectedItems.every(
      (i) => i.service.serviceType === "shop" || i.service.serviceType === "both"
    );

    return {
      subtotalPartner: Math.round(subtotalPartner * 100) / 100,
      totalMarkup: Math.round(totalMarkup * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
      totalDuration,
      totalQty,
      canHome,
      canShop,
    };
  }, [selectedItems]);

  // Auto-align serviceType when selected items restrict to home or shop only
  useEffect(() => {
    if (selectedItems.length === 0) return;
    if (serviceType === "home" && !summary.canHome && summary.canShop) {
      setServiceType("shop");
    } else if (serviceType === "shop" && !summary.canShop && summary.canHome) {
      setServiceType("home");
    }
  }, [selectedItems.length, summary.canHome, summary.canShop, serviceType]);

  // Build stable query string for dynamic slot lookup across ALL selected services
  const serviceIdsParam = useMemo(
    () =>
      selectedItems
        .map((i) => `${i.service.sserviceid}:${i.quantity}`)
        .join(","),
    [selectedItems]
  );

  // Load dynamic slots when selected services or date changes
  useEffect(() => {
    if (!serviceIdsParam || !sprovid) {
      setSelectedSlot("");
      return;
    }
    setSlotsData((prev) => ({ ...prev, loading: true, reason: "" }));
    setSelectedSlot("");
    fetch(
      `${API_BASE}/api/salon/slots/${sprovid}?date=${appointmentDate}&serviceIds=${encodeURIComponent(
        serviceIdsParam
      )}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setSlotsData({
            loading: false,
            slots: data.slots || [],
            allowedDates: data.allowedDates || [today, tomorrow],
            reason: data.reason || "",
            canBook: data.canBook !== false,
            minAdvanceMinutes: data.minAdvanceMinutes || 15,
          });
        } else {
          setSlotsData({
            loading: false,
            slots: [],
            allowedDates: [today, tomorrow],
            reason: data.message || "Could not load slots",
            canBook: false,
          });
        }
      })
      .catch(() => {
        setSlotsData({
          loading: false,
          slots: [],
          allowedDates: [today, tomorrow],
          reason: "Error loading slots",
          canBook: false,
        });
      });
  }, [serviceIdsParam, appointmentDate, sprovid, today, tomorrow]);

  const addServiceToCart = (svc, forceReplace = false) => {
    setBookingError("");
    setCreatedAppointment(null);
    setStep("select");

    // Check if localStorage contains services from a DIFFERENT partner
    if (!forceReplace) {
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved?.partnerId && saved.partnerId !== partner.sprovid && saved.items?.length > 0) {
            setOtherPartnerWarning({
              partnerId: saved.partnerId,
              partnerName: saved.partnerName || "another partner",
              pendingSvc: svc,
            });
            return;
          }
        }
      } catch {
        // ignore
      }
    }

    setOtherPartnerWarning(null);
    setSelectedItems((prev) => {
      const idx = prev.findIndex((i) => i.service.sserviceid === svc.sserviceid);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(10, next[idx].quantity + 1) };
        return next;
      }
      return [...prev, { service: svc, quantity: 1, variant: "" }];
    });
  };

  const updateQty = (sserviceid, delta) => {
    setBookingError("");
    setSelectedItems((prev) =>
      prev
        .map((i) =>
          i.service.sserviceid === sserviceid
            ? { ...i, quantity: Math.min(10, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const updateVariant = (sserviceid, variant) => {
    setSelectedItems((prev) =>
      prev.map((i) => (i.service.sserviceid === sserviceid ? { ...i, variant } : i))
    );
  };

  const removeItem = (sserviceid) => {
    setSelectedItems((prev) => prev.filter((i) => i.service.sserviceid !== sserviceid));
  };

  const handleReviewBooking = (e) => {
    e.preventDefault();
    setBookingError("");
    if (!session?.token || session?.role !== "1") {
      router.push("/login");
      return;
    }
    if (selectedItems.length === 0) {
      setBookingError("Please add at least one service to your order.");
      return;
    }
    if (!summary.canHome && !summary.canShop) {
      setBookingError(
        "Some selected services have incompatible modes (Home-only mixed with Salon-only). Remove the conflicting service to proceed."
      );
      return;
    }
    if (!selectedSlot) {
      setBookingError("Please select an available time slot.");
      return;
    }
    if (serviceType === "home" && customerAddress.trim().length < 5) {
      setBookingError("Please enter your complete address for home service.");
      return;
    }
    setCheckoutKey(makeIdempotencyKey());
    setStep("review");
  };

  const handleConfirmBooking = async () => {
    setBookingLoading(true);
    setBookingError("");
    try {
      const res = await fetch(`${API_BASE}/api/salon/appointments/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          partnerId: partner.sprovid,
          services: selectedItems.map((i) => ({
            serviceId: i.service.sserviceid,
            quantity: i.quantity,
            variant: i.variant || "",
            partnerId: partner.sprovid,
          })),
          serviceType,
          appointmentDate,
          startTime: selectedSlot,
          customerAddress: serviceType === "home" ? customerAddress.trim() : "",
          notes: notes.trim(),
          idempotencyKey: checkoutKey,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBookingError(data.message || "Booking failed. Please try another slot.");
        setStep("select");
        if (serviceIdsParam) {
          const refresh = await fetch(
            `${API_BASE}/api/salon/slots/${sprovid}?date=${appointmentDate}&serviceIds=${encodeURIComponent(
              serviceIdsParam
            )}`
          ).then((r) => r.json());
          if (refresh.success) {
            setSlotsData((prev) => ({ ...prev, slots: refresh.slots || [] }));
            setSelectedSlot("");
          }
        }
        return;
      }
      setCreatedAppointment(data.appointment);
      setSelectedItems([]);
      localStorage.removeItem(CART_STORAGE_KEY);
      setStep("success");
    } catch {
      setBookingError("Network error while booking. Please try again.");
      setStep("select");
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-12 text-center text-stone-500">
        Loading salon profile...
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="max-w-xl mx-auto p-12 text-center">
        <h2 className="text-2xl font-bold text-[#1E1617]">Partner Not Found</h2>
        <Link
          href="/partners"
          className="inline-block mt-4 px-5 py-2 rounded-full bg-[#B84A62] text-white text-sm font-semibold"
        >
          Browse Salons
        </Link>
      </div>
    );
  }

  const displayName = partner.salonName || partner.name;
  const bookable =
    partner.isOnline && partner.isActive && partner.approvalStatus === "approved";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-28 lg:pb-8">
      <Link
        href="/partners"
        className="text-sm text-stone-500 hover:text-[#B84A62] inline-flex items-center gap-1 mb-4"
      >
        ← Back to all partners
      </Link>

      {/* PARTNER HEADER CARD */}
      <div className="bg-white rounded-3xl border border-[#EDE4E0] shadow-sm overflow-hidden mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3">
          <div className="relative h-64 lg:h-auto bg-gradient-to-br from-[#F4E6E8] to-[#EFE1D6] flex items-center justify-center">
            {partner.shopImages?.[0] || partner.profileImage ? (
              <img
                src={partner.shopImages?.[0] || partner.profileImage}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-7xl opacity-60">
                {partner.partnerType === "salon" ? "🏬" : "💇‍♀️"}
              </span>
            )}
            <span
              className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold shadow ${
                bookable
                  ? "bg-emerald-600 text-white"
                  : "bg-stone-800 text-stone-100"
              }`}
            >
              {bookable ? "● Online — Accepting Bookings" : "● Currently Offline"}
            </span>
          </div>

          <div className="lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-[#B84A62] border border-rose-100">
                  {partner.partnerType === "salon"
                    ? "Salon / Shop Owner"
                    : "Individual Professional"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  🏆 {partner.rankingPoints || 0} Ranking Points
                </span>
                {partner.experienceYears > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                    {partner.experienceYears}+ yrs exp
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1617]">
                {displayName}
              </h1>
              {partner.salonName && partner.name && (
                <p className="text-sm text-stone-500 mt-0.5">
                  Managed by {partner.name}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-stone-600">
                <div className="flex items-center gap-1.5">
                  <StarRating value={partner.averageRating || 0} />
                  <span className="font-bold text-[#1E1617]">
                    {partner.averageRating
                      ? Number(partner.averageRating).toFixed(1)
                      : "New"}
                  </span>
                  <span className="text-stone-400">
                    ({partner.totalReviews || 0} reviews)
                  </span>
                </div>
                <span>•</span>
                <span>{partner.totalCompletedOrders || 0} completed orders</span>
              </div>

              {(partner.address || partner.localAreaName || partner.cityName) && (
                <p className="mt-3 text-sm text-stone-600">
                  📍{" "}
                  {[partner.address, partner.localAreaName, partner.cityName]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              )}

              {partner.bio && (
                <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                  {partner.bio}
                </p>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-stone-100 flex flex-wrap gap-4 text-xs text-stone-600">
              {availability && (
                <div>
                  <span className="font-semibold text-[#1E1617]">Hours:</span>{" "}
                  {availability.openingTime} – {availability.closingTime} (
                  {(availability.workingDays || [])
                    .map((d) => DAY_NAMES[d])
                    .join(", ")}
                  )
                </div>
              )}
              {availability?.minAdvanceMinutes && (
                <div>
                  <span className="font-semibold text-[#1E1617]">
                    Min advance:
                  </span>{" "}
                  {availability.minAdvanceMinutes} mins
                </div>
              )}
              {partner.coverageAreas?.length > 0 && (
                <div>
                  <span className="font-semibold text-[#1E1617]">Covers:</span>{" "}
                  {partner.coverageAreas.map((a) => a.name).join(", ")}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CROSS-PARTNER CART WARNING */}
      {otherPartnerWarning && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <div>
            <strong>Different partner detected:</strong> You currently have services selected from{" "}
            <strong>{otherPartnerWarning.partnerName}</strong>. All services in one order must belong to the same partner.
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => {
                localStorage.removeItem(CART_STORAGE_KEY);
                addServiceToCart(otherPartnerWarning.pendingSvc, true);
              }}
              className="px-4 py-1.5 rounded-full bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              Replace Cart & Add
            </button>
            <button
              onClick={() => setOtherPartnerWarning(null)}
              className="px-3 py-1.5 rounded-full border border-amber-300 text-xs font-semibold cursor-pointer"
            >
              Keep Previous
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT 2/3: SERVICES & REVIEWS */}
        <div className="lg:col-span-2 space-y-8">
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-bold text-[#1E1617]">
                  Available Services ({services.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Select one or multiple services from {displayName} in a single booking.
                </p>
              </div>
              {selectedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(true)}
                  className="lg:pointer-events-none px-3 py-1 rounded-full bg-[#FAF0F2] text-[#B84A62] text-xs font-bold border border-rose-200 cursor-pointer"
                >
                  🛒 {selectedItems.length} selected ({summary.totalQty} qty)
                </button>
              )}
            </div>

            {services.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#EDE4E0] p-8 text-center text-stone-500 text-sm">
                This partner has not listed any active services yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                {services.map((svc) => {
                  const inCart = selectedItems.find(
                    (i) => i.service.sserviceid === svc.sserviceid
                  );
                  return (
                    <div
                      key={svc.sserviceid}
                      className={`group h-full bg-white rounded-2xl border overflow-hidden transition flex flex-col ${
                        inCart
                          ? "border-[#B84A62] ring-2 ring-[#B84A62]/15 shadow-md"
                          : "border-[#EDE4E0] hover:border-[#D9BFC5] hover:shadow-md"
                      }`}
                    >
                      {/* Service Image Banner */}
                      <div className="relative aspect-[4/3] w-full bg-gradient-to-br from-[#F4E6E8] via-[#FAF2EE] to-[#EFE1D6] flex items-center justify-center overflow-hidden shrink-0">
                        {svc.image ? (
                          <img
                            src={svc.image}
                            alt={svc.name}
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-300"
                            loading="lazy"
                          />
                        ) : (
                          <span className="text-3xl sm:text-4xl opacity-60">✨</span>
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-[#1E1617] text-[10px] font-semibold border border-[#EDE4E0] shadow-sm truncate max-w-[85%]">
                          {svc.categoryName}
                        </span>
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-[#1E1617]/80 text-white text-[10px] font-semibold backdrop-blur">
                          ⏱ {svc.durationMinutes}m
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="p-3 sm:p-4 flex flex-col flex-1">
                        <h3 className="font-bold text-[#1E1617] text-sm sm:text-base leading-snug line-clamp-1">
                          {svc.name}
                        </h3>
                        {svc.description && (
                          <p className="text-[11px] sm:text-xs text-stone-500 mt-1 line-clamp-2">
                            {svc.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px] sm:text-[11px]">
                          {(svc.serviceType === "home" ||
                            svc.serviceType === "both") && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-[#B84A62] font-medium border border-rose-100">
                              🏠 Home
                            </span>
                          )}
                          {(svc.serviceType === "shop" ||
                            svc.serviceType === "both") && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium border border-blue-100">
                              🏬 Salon
                            </span>
                          )}
                        </div>

                        {/* Price & Add/Qty Action — pinned to bottom */}
                        <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-stone-100">
                          <div className="min-w-0">
                            <div className="text-base sm:text-lg font-extrabold text-[#1E1617] leading-none">
                              {formatINR(svc.finalPrice)}
                            </div>
                            <div className="text-[10px] text-stone-400 mt-0.5 truncate">
                              Base {formatINR(svc.partnerPrice)}
                            </div>
                          </div>

                          {inCart ? (
                            <div className="flex items-center gap-1 bg-[#FAF0F2] border border-rose-200 rounded-full p-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateQty(svc.sserviceid, -1)}
                                className="w-6 h-6 rounded-full bg-white text-[#B84A62] font-bold text-xs hover:bg-rose-100 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                −
                              </button>
                              <span className="w-5 text-center text-xs font-extrabold text-[#1E1617]">
                                {inCart.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={inCart.quantity >= 10}
                                onClick={() => updateQty(svc.sserviceid, 1)}
                                className="w-6 h-6 rounded-full bg-[#B84A62] text-white font-bold text-xs hover:bg-[#9D3B51] disabled:opacity-40 cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addServiceToCart(svc)}
                              disabled={!bookable}
                              className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-[#B84A62] hover:bg-[#9D3B51] text-white text-[11px] font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                            >
                              {bookable ? "+ Add" : "Offline"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* YOUTUBE VIDEO SHOWCASE */}
          <YouTubeShowcase
            videos={partner.youtubeVideos}
            partnerName={displayName}
          />

          {/* REVIEWS */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#1E1617]">
                Customer Reviews ({reviews.length})
              </h2>
              {partner.totalReviews > 0 && (
                <div className="text-sm font-semibold text-[#1E1617]">
                  ★ {Number(partner.averageRating).toFixed(1)} avg rating
                </div>
              )}
            </div>
            {reviews.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#EDE4E0] p-8 text-center text-stone-500 text-sm">
                No reviews yet. Be the first to review after completing an appointment!
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.reviewId}
                    className="bg-white rounded-2xl border border-[#EDE4E0] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#1E1617]">
                          {rev.customerName}
                        </p>
                        <p className="text-xs text-stone-400">
                          {rev.serviceName} •{" "}
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <StarRating value={rev.rating} />
                    </div>
                    {rev.comment && (
                      <p className="mt-2.5 text-sm text-stone-600">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT 1/3: STICKY SIDEBAR ON DESKTOP, RESPONSIVE MODAL POPUP ON MOBILE/TABLET */}
        <div
          onClick={(e) => {
            if (mobileCartOpen && e.target === e.currentTarget) {
              setMobileCartOpen(false);
            }
          }}
          className={
            mobileCartOpen
              ? "fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:backdrop-blur-none lg:p-0"
              : "hidden lg:block"
          }
        >
          <aside className="w-full sm:max-w-lg max-h-[90dvh] sm:max-h-[85vh] overflow-y-auto overflow-x-hidden bg-white rounded-t-3xl sm:rounded-3xl border border-[#EDE4E0] shadow-2xl lg:shadow-sm lg:sticky lg:top-20 lg:max-w-none lg:max-h-none lg:overflow-visible">
            {/* Sticky Header on Mobile/Tablet Modal; Normal Header on Desktop */}
            <div className="sticky top-0 z-10 bg-white border-b border-stone-100 px-5 py-4 sm:px-6 lg:static lg:border-b-0 lg:px-6 lg:pt-6 lg:pb-0 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-[#1E1617] flex items-center gap-2">
                  <span>Booking Summary</span>
                  {selectedItems.length > 0 && (
                    <span className="lg:hidden inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF0F2] text-[#B84A62] border border-rose-200">
                      {summary.totalQty}
                    </span>
                  )}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Combine multiple services from {displayName} in one order
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                aria-label="Close Order Summary"
                className="lg:hidden w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center text-lg font-bold shrink-0 transition cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-5 sm:p-6 lg:pt-4 space-y-4">

          {!bookable && (
            <div className="p-3.5 rounded-xl bg-stone-100 border border-stone-200 text-xs text-stone-700">
              This partner is currently offline or awaiting approval. New bookings cannot be placed right now.
            </div>
          )}

          {step === "success" && createdAppointment ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl">
                ✓
              </div>
              <h3 className="text-lg font-bold text-[#1E1617]">
                Booking Requested!
              </h3>
              <p className="text-xs text-stone-600">
                Order <strong>{createdAppointment.appointmentId}</strong> is saved with status{" "}
                <strong className="text-amber-700">PENDING</strong>. The partner has been notified.
              </p>

              <div className="bg-[#FAF7F5] rounded-xl p-3 text-xs text-left space-y-2 border border-[#EDE4E0]">
                <div className="font-bold text-[#1E1617] border-b border-stone-200 pb-1">
                  Booked Services ({getOrderServiceItems(createdAppointment).length})
                </div>
                {getOrderServiceItems(createdAppointment).map((item, idx) => (
                  <div key={`${item.serviceId}-${idx}`} className="flex justify-between gap-2">
                    <span>
                      {item.serviceName}
                      {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                      {item.variant ? ` (${item.variant})` : ""}
                    </span>
                    <span className="font-semibold shrink-0">
                      {formatINR(item.lineFinalPrice)}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-stone-200 space-y-0.5">
                  <div>
                    <strong>Type:</strong>{" "}
                    {createdAppointment.serviceType === "home"
                      ? "Home Service"
                      : "Salon Visit"}
                  </div>
                  <div>
                    <strong>Date:</strong> {createdAppointment.appointmentDate}
                  </div>
                  <div>
                    <strong>Time:</strong> {createdAppointment.startTime} –{" "}
                    {createdAppointment.endTime} ({createdAppointment.serviceDurationMinutes} min)
                  </div>
                  <div className="text-sm font-extrabold pt-1 text-[#1E1617] flex justify-between">
                    <span>Grand Total</span>
                    <span>{formatINR(createdAppointment.finalPrice)}</span>
                  </div>
                </div>
              </div>

              {session?.token && session?.role === "1" && (
                <PushNotificationCard role="customer" token={session.token} compact />
              )}

              <div className="flex flex-col gap-2">
                <Link
                  href={`/customer?appointmentId=${encodeURIComponent(
                    createdAppointment.appointmentId
                  )}`}
                  className="w-full py-2.5 rounded-xl bg-[#B84A62] text-white text-sm font-semibold hover:bg-[#9D3B51]"
                >
                  View Order Details
                </Link>
                <button
                  onClick={() => {
                    setCreatedAppointment(null);
                    setStep("select");
                  }}
                  className="text-xs text-stone-500 hover:underline cursor-pointer"
                >
                  Book more services
                </button>
              </div>
            </div>
          ) : selectedItems.length === 0 ? (
            <div className="py-10 text-center text-stone-400 text-sm border border-dashed border-stone-200 rounded-2xl">
              Tap <strong>+ Add Service</strong> on one or more services to build your booking.
            </div>
          ) : step === "review" ? (
            <div className="space-y-4">
              <div className="bg-[#FAF7F5] rounded-2xl p-4 text-sm space-y-2 border border-[#EDE4E0]">
                <h3 className="font-bold text-[#1E1617] border-b border-stone-200 pb-2">
                  Confirm Order Summary ({selectedItems.length}{" "}
                  {selectedItems.length === 1 ? "service" : "services"})
                </h3>

                <div className="space-y-1.5 text-xs">
                  {selectedItems.map((i) => (
                    <div key={i.service.sserviceid} className="flex justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#1E1617]">
                          {i.service.name}
                        </span>
                        {i.quantity > 1 && (
                          <span className="text-stone-500"> × {i.quantity}</span>
                        )}
                        {i.variant && (
                          <span className="text-stone-400 block">Option: {i.variant}</span>
                        )}
                      </div>
                      <span className="font-semibold shrink-0">
                        {formatINR(i.service.finalPrice * i.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-stone-200 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Mode</span>
                    <span className="font-semibold">
                      {serviceType === "home" ? "🏠 Home Service" : "🏬 Salon Visit"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Date</span>
                    <span className="font-semibold">
                      {formatFriendlyDate(appointmentDate)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Slot</span>
                    <span className="font-semibold">{selectedSlot}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Total Duration</span>
                    <span className="font-semibold">{summary.totalDuration} min</span>
                  </div>
                </div>

                {serviceType === "home" && (
                  <div className="pt-2 border-t border-stone-200 text-xs">
                    <span className="text-stone-500 block">Address:</span>
                    <span className="font-medium text-[#1E1617]">
                      {customerAddress}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-stone-200 space-y-1 text-xs">
                  <div className="flex justify-between text-stone-500">
                    <span>Subtotal (Partner Base)</span>
                    <span>{formatINR(summary.subtotalPartner)}</span>
                  </div>
                  <div className="flex justify-between text-stone-500">
                    <span>Platform Fee ({markupPercent}%)</span>
                    <span>{formatINR(summary.totalMarkup)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#1E1617] pt-1">
                    <span>Grand Total</span>
                    <span>{formatINR(summary.grandTotal)}</span>
                  </div>
                </div>
              </div>

              {bookingError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                  {bookingError}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setStep("select")}
                  className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold cursor-pointer"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmBooking}
                  disabled={bookingLoading}
                  className="flex-1 py-2.5 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {bookingLoading ? "Placing Order..." : "Confirm Booking"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReviewBooking} className="space-y-4">
              {/* SELECTED SERVICES LIST */}
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {selectedItems.map((i) => (
                  <div
                    key={i.service.sserviceid}
                    className="p-3 rounded-xl bg-[#FAF0F2] border border-rose-100 space-y-2"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-[#1E1617] truncate">
                          {i.service.name}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {formatINR(i.service.finalPrice)} each •{" "}
                          {i.service.durationMinutes} min
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(i.service.sserviceid)}
                        className="text-xs text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                        title="Remove service"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 bg-white rounded-full border border-rose-200 px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateQty(i.service.sserviceid, -1)}
                          className="w-5 h-5 rounded-full text-xs font-bold text-[#B84A62] hover:bg-rose-50 cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-5 text-center text-xs font-bold">
                          {i.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={i.quantity >= 10}
                          onClick={() => updateQty(i.service.sserviceid, 1)}
                          className="w-5 h-5 rounded-full text-xs font-bold text-[#B84A62] hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-xs font-extrabold text-[#1E1617]">
                        {formatINR(i.service.finalPrice * i.quantity)}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={i.variant}
                      onChange={(e) =>
                        updateVariant(i.service.sserviceid, e.target.value)
                      }
                      placeholder="Optional preference / variant (e.g., short hair)"
                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-rose-100 text-[11px] outline-none"
                    />
                  </div>
                ))}
              </div>

              {/* TOTALS PREVIEW */}
              <div className="p-3 rounded-xl bg-[#FAF7F5] border border-[#EDE4E0] text-xs space-y-1">
                <div className="flex justify-between text-stone-500">
                  <span>Total Duration</span>
                  <span className="font-semibold text-[#1E1617]">
                    {summary.totalDuration} min
                  </span>
                </div>
                <div className="flex justify-between text-stone-500">
                  <span>Subtotal (Base)</span>
                  <span>{formatINR(summary.subtotalPartner)}</span>
                </div>
                <div className="flex justify-between text-stone-500">
                  <span>Platform Fee ({markupPercent}%)</span>
                  <span>{formatINR(summary.totalMarkup)}</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[#1E1617] pt-1 border-t border-stone-200">
                  <span>Grand Total</span>
                  <span className="text-[#B84A62]">
                    {formatINR(summary.grandTotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItems([])}
                  className="text-[11px] text-stone-400 hover:text-rose-600 pt-1 cursor-pointer"
                >
                  Clear all selected services
                </button>
              </div>

              {/* Service Mode */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Service Type
                </label>
                {!summary.canHome && !summary.canShop ? (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                    You mixed a Home-only service with a Salon-only service. Please remove one to continue.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {summary.canHome && (
                      <button
                        type="button"
                        onClick={() => setServiceType("home")}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          serviceType === "home"
                            ? "bg-[#B84A62] text-white border-[#B84A62]"
                            : "bg-stone-50 text-stone-700 border-stone-200"
                        }`}
                      >
                        🏠 Home Service
                      </button>
                    )}
                    {summary.canShop && (
                      <button
                        type="button"
                        onClick={() => setServiceType("shop")}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          serviceType === "shop"
                            ? "bg-[#B84A62] text-white border-[#B84A62]"
                            : "bg-stone-50 text-stone-700 border-stone-200"
                        }`}
                      >
                        🏬 Salon Visit
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Date (Today / Tomorrow only) */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Select Date (Today or Tomorrow)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(slotsData.allowedDates || [today, tomorrow]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setAppointmentDate(d)}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        appointmentDate === d
                          ? "bg-[#1E1617] text-white border-[#1E1617]"
                          : "bg-stone-50 text-stone-700 border-stone-200"
                      }`}
                    >
                      {formatFriendlyDate(d)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Slots */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Available Slots ({summary.totalDuration} min needed)
                </label>
                {slotsData.loading ? (
                  <p className="text-xs text-stone-400 py-4 text-center">
                    Calculating live slots...
                  </p>
                ) : slotsData.slots.length === 0 ? (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-xl">
                    {slotsData.reason ||
                      "No slots fit the combined duration on this date."}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                    {slotsData.slots.map((slot) => (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.available}
                        title={slot.reason || slot.label}
                        onClick={() => setSelectedSlot(slot.startTime)}
                        className={`py-2 px-1 rounded-lg text-[11px] font-semibold border transition ${
                          !slot.available
                            ? "bg-stone-100 text-stone-400 border-stone-100 line-through cursor-not-allowed"
                            : selectedSlot === slot.startTime
                            ? "bg-[#B84A62] text-white border-[#B84A62] cursor-pointer"
                            : "bg-white text-stone-800 border-stone-200 hover:border-[#B84A62] cursor-pointer"
                        }`}
                      >
                        {slot.startTime}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {serviceType === "home" && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Your Home Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="House/Flat no., street, landmark..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Order Notes (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any preference or instructions..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
                />
              </div>

              {bookingError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                  {bookingError}
                </p>
              )}

              {!session?.token || session?.role !== "1" ? (
                <Link
                  href="/login"
                  className="block w-full text-center py-3 rounded-xl bg-[#1E1617] text-white text-sm font-semibold hover:bg-stone-800"
                >
                  Login as Customer to Book
                </Link>
              ) : (
                <button
                  type="submit"
                  disabled={!bookable || !selectedSlot || (!summary.canHome && !summary.canShop)}
                  className="w-full py-3 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold transition disabled:opacity-40 cursor-pointer"
                >
                  Review Order ({formatINR(summary.grandTotal)}) →
                </button>
              )}
            </form>
          )}
            </div>
          </aside>
        </div>
      </div>

      {/* MOBILE / TABLET FLOATING CART BUTTON */}
      {!mobileCartOpen && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-6 sm:right-6 z-40 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full max-w-lg mx-auto flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#1E1617] hover:bg-stone-900 text-white shadow-2xl border border-white/10 active:scale-[0.99] transition cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="relative w-10 h-10 rounded-xl bg-[#B84A62] flex items-center justify-center text-lg shrink-0">
                🛒
                {selectedItems.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-white text-[#B84A62] text-[11px] font-extrabold flex items-center justify-center shadow">
                    {summary.totalQty}
                  </span>
                )}
              </span>
              <div className="text-left min-w-0">
                <div className="text-xs font-bold leading-tight truncate">
                  {selectedItems.length > 0
                    ? `${selectedItems.length} ${selectedItems.length === 1 ? "Service" : "Services"} Selected`
                    : step === "success"
                    ? "Order Placed!"
                    : "Your Cart is Empty"}
                </div>
                <div className="text-[11px] text-stone-300 truncate">
                  {selectedItems.length > 0
                    ? `${formatINR(summary.grandTotal)} • ${summary.totalDuration} min`
                    : step === "success"
                    ? "Tap to view order details"
                    : "Add services to book"}
                </div>
              </div>
            </div>
            <span className="px-3.5 py-2 rounded-xl bg-[#B84A62] text-white text-xs font-bold shrink-0">
              {selectedItems.length > 0 ? "View Cart →" : "Open Cart"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
