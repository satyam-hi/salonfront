"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  API_BASE,
  formatINR,
  formatStatusLabel,
  getSessionCookies,
  getOrderServiceItems,
} from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";
import StarRating from "@/app/component/salon/StarRating";
import PushNotificationCard from "@/app/component/salon/PushNotificationCard";

function CustomerDashboardContent() {
  const searchParams = useSearchParams();
  const focusAppointmentId = searchParams.get("appointmentId") || "";

  const [session, setSession] = useState(null);
  const [tab, setTab] = useState("orders");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [appointments, setAppointments] = useState([]);
  const [counts, setCounts] = useState({
    ALL: 0,
    PENDING: 0,
    ACCEPTED: 0,
    ASSIGNED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    REJECTED: 0,
    CANCELLED: 0,
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [highlightedId, setHighlightedId] = useState(focusAppointmentId);

  // Profile
  const [profile, setProfile] = useState({
    name: "",
    mobile: "",
    email: "",
    address: "",
    cityId: "",
    localAreaId: "",
  });
  const [cities, setCities] = useState([]);
  const [areas, setAreas] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);

  // Review modal
  const [reviewOrder, setReviewOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    getSessionCookies().then((s) => setSession(s));
    fetch(`${API_BASE}/api/city`)
      .then((r) => r.json())
      .then((d) => setCities(d.citys || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (focusAppointmentId) {
      setTab("orders");
      setStatusFilter("ALL");
      setHighlightedId(focusAppointmentId);
    }
  }, [focusAppointmentId]);

  useEffect(() => {
    if (!profile.cityId) {
      setAreas([]);
      return;
    }
    fetch(`${API_BASE}/api/local-aria?cityId=${profile.cityId}`)
      .then((r) => r.json())
      .then((d) => setAreas(d.localAreas || []))
      .catch(() => {});
  }, [profile.cityId]);

  const loadOrders = useCallback(async (tok, status) => {
    if (!tok) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/salon/customer/appointments?status=${status}`,
        { headers: { Authorization: `Bearer ${tok}` } }
      );
      const data = await res.json();
      if (data.success) {
        setAppointments(data.appointments || []);
        setCounts(data.counts || {});
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session?.token) return;
    loadOrders(session.token, statusFilter);
    fetch(`${API_BASE}/api/user/user/${session.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.user) {
          setProfile({
            name: d.user.name || "",
            mobile: d.user.mobile || "",
            email: d.user.email || "",
            address: d.user.address || "",
            cityId: d.user.cityId || "",
            localAreaId: d.user.localAreaId || "",
          });
        }
      })
      .catch(() => {});
  }, [session, statusFilter, loadOrders]);

  // Scroll to deep-linked order from Web Push click
  useEffect(() => {
    if (!highlightedId || loading || appointments.length === 0) return;
    const el = document.getElementById(`order-${highlightedId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedId, loading, appointments]);

  const handleCancel = async (appointmentId) => {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;
    const reason =
      prompt("Reason for cancellation (optional):", "Change of plans") ||
      "Cancelled by customer";
    try {
      const res = await fetch(
        `${API_BASE}/api/salon/customer/appointments/${appointmentId}/cancel`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ reason }),
        }
      );
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
      if (data.success) loadOrders(session.token, statusFilter);
    } catch {
      setMsg({ type: "error", text: "Failed to cancel appointment" });
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`${API_BASE}/api/salon/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          appointmentId: reviewOrder.appointmentId,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
      if (data.success) {
        setReviewOrder(null);
        setComment("");
        setRating(5);
        loadOrders(session.token, statusFilter);
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/api/user/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          name: profile.name,
          mobile: profile.mobile,
          address: profile.address,
          cityId: profile.cityId || null,
          localAreaId: profile.localAreaId || null,
        }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const tabs = [
    "ALL",
    "PENDING",
    "ASSIGNED",
    "ACCEPTED",
    "IN_PROGRESS",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1617]">
            Customer Dashboard
          </h1>
          <p className="text-sm text-stone-500">
            Welcome back{profile.name ? `, ${profile.name}` : ""}! Track appointments, multi-service bookings, and notifications.
          </p>
        </div>
        <Link
          href="/partners"
          className="px-4 py-2 rounded-full bg-[#B84A62] text-white text-sm font-semibold hover:bg-[#9D3B51] transition text-center"
        >
          + Book New Service
        </Link>
      </div>

      {/* WEB PUSH NOTIFICATIONS CARD */}
      {session?.token && (
        <PushNotificationCard role="customer" token={session.token} />
      )}

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-sm border flex justify-between items-center ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg(null)} className="font-bold cursor-pointer">
            ×
          </button>
        </div>
      )}

      {/* SUMMARY STATS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {tabs.map((s) => (
          <button
            key={s}
            onClick={() => {
              setTab("orders");
              setStatusFilter(s);
            }}
            className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
              tab === "orders" && statusFilter === s
                ? "bg-[#1E1617] text-white border-[#1E1617]"
                : "bg-white text-[#1E1617] border-[#EDE4E0] hover:border-[#B84A62]"
            }`}
          >
            <div className="text-[10px] opacity-75 font-semibold truncate">{formatStatusLabel(s)}</div>
            <div className="text-xl font-extrabold mt-0.5">
              {counts[s] || 0}
            </div>
          </button>
        ))}
      </div>

      {/* PANEL SWITCH */}
      <div className="flex gap-2 border-b border-stone-200">
        <button
          onClick={() => setTab("orders")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
            tab === "orders"
              ? "border-[#B84A62] text-[#B84A62]"
              : "border-transparent text-stone-500"
          }`}
        >
          My Appointments ({counts.ALL || 0})
        </button>
        <button
          onClick={() => setTab("profile")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
            tab === "profile"
              ? "border-[#B84A62] text-[#B84A62]"
              : "border-transparent text-stone-500"
          }`}
        >
          Profile Settings
        </button>
      </div>

      {tab === "orders" ? (
        loading ? (
          <div className="text-center py-12 text-stone-500 text-sm">
            Loading appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EDE4E0] p-12 text-center">
            <div className="text-4xl mb-3">📅</div>
            <h3 className="font-bold text-lg text-[#1E1617]">
              No {statusFilter === "ALL" ? "" : statusFilter.toLowerCase()} appointments found
            </h3>
            <p className="text-sm text-stone-500 mt-1 mb-4">
              Explore top-ranked salon professionals near you and book your first service.
            </p>
            <Link
              href="/partners"
              className="inline-block px-5 py-2.5 rounded-full bg-[#B84A62] text-white text-sm font-semibold"
            >
              Find Salons
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => {
              const items = getOrderServiceItems(apt);
              const isHighlighted = highlightedId === apt.appointmentId;
              return (
                <div
                  key={apt.appointmentId}
                  id={`order-${apt.appointmentId}`}
                  className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col md:flex-row justify-between gap-4 transition ${
                    isHighlighted
                      ? "border-[#B84A62] ring-4 ring-[#B84A62]/15"
                      : "border-[#EDE4E0]"
                  }`}
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-stone-400">
                        {apt.appointmentId}
                      </span>
                      <StatusBadge status={apt.status} />
                      <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 font-medium">
                        {apt.serviceType === "home"
                          ? "🏠 Home Service"
                          : "🏬 Salon Visit"}
                      </span>
                      {items.length > 1 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-[#FAF0F2] text-[#B84A62] font-semibold">
                          {items.length} Services
                        </span>
                      )}
                      {apt.reassignedAt && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                          Partner Updated
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-stone-600">
                      Partner:{" "}
                      <Link
                        href={`/partners/${apt.partnerId}`}
                        className="font-semibold text-[#B84A62] hover:underline"
                      >
                        {apt.salonName || apt.partnerName}
                      </Link>
                    </p>

                    {/* Partner Mobile Number — shown ONLY when order status is ASSIGNED, ACCEPTED, or IN_PROGRESS */}
                    {["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(
                      String(apt.status || "").toUpperCase()
                    ) &&
                      apt.partnerMobile && (
                        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                          <span className="font-semibold">📞 Partner Mobile:</span>
                          <a
                            href={`tel:${apt.partnerMobile}`}
                            className="font-bold text-emerald-800 hover:underline tracking-wide"
                          >
                            {apt.partnerMobile}
                          </a>
                          <a
                            href={`tel:${apt.partnerMobile}`}
                            className="ml-1 px-2.5 py-0.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition"
                          >
                            Call
                          </a>
                        </div>
                      )}

                    {/* All included services breakdown */}
                    <div className="rounded-xl bg-[#FAF7F5] border border-[#EDE4E0] p-3 space-y-1.5 text-xs">
                      {items.map((item, idx) => (
                        <div
                          key={`${item.serviceId}-${idx}`}
                          className="flex justify-between items-center gap-2"
                        >
                          <div>
                            <span className="font-semibold text-[#1E1617]">
                              {item.serviceName}
                            </span>
                            {item.quantity > 1 && (
                              <span className="text-stone-500">
                                {" "}× {item.quantity}
                              </span>
                            )}
                            {item.variant && (
                              <span className="text-stone-400">
                                {" "}({item.variant})
                              </span>
                            )}
                            <span className="text-stone-400 ml-1.5">
                              • {item.lineDurationMinutes || item.durationMinutes} min
                            </span>
                          </div>
                          <span className="font-bold text-[#1E1617] shrink-0">
                            {formatINR(item.lineFinalPrice)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <p className="text-sm text-stone-600">
                      📅 <strong>{apt.appointmentDate}</strong> • ⏰{" "}
                      <strong>
                        {apt.startTime} – {apt.endTime}
                      </strong>{" "}
                      ({apt.serviceDurationMinutes} min total)
                    </p>
                    {apt.customerAddress && (
                      <p className="text-xs text-stone-500">
                        📍 {apt.customerAddress}
                      </p>
                    )}
                    {apt.cancellationReason && (
                      <p className="text-xs text-rose-600">
                        Reason: {apt.cancellationReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 shrink-0">
                    <div className="text-left md:text-right">
                      <div className="text-xl font-extrabold text-[#1E1617]">
                        {formatINR(apt.finalPrice)}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        Subtotal {formatINR(apt.partnerPrice)} +{" "}
                        {formatINR(apt.markupAmount)} fee
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {["PENDING", "ACCEPTED", "ASSIGNED"].includes(apt.status) && (
                        <button
                          onClick={() => handleCancel(apt.appointmentId)}
                          className="px-4 py-1.5 rounded-full border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                      {apt.status === "COMPLETED" && !apt.isReviewed && (
                        <button
                          onClick={() => {
                            setReviewOrder(apt);
                            setRating(5);
                            setComment("");
                          }}
                          className="px-4 py-1.5 rounded-full bg-[#C89553] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          ★ Rate & Review
                        </button>
                      )}
                      {apt.isReviewed && (
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                          ✓ Reviewed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl bg-white rounded-2xl border border-[#EDE4E0] p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#1E1617]">
            Personal Information
          </h2>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Email (cannot be changed)
            </label>
            <input
              type="email"
              disabled
              value={profile.email}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-100 text-sm text-stone-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Mobile Number
            </label>
            <input
              type="text"
              required
              value={profile.mobile}
              onChange={(e) =>
                setProfile({ ...profile, mobile: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                City
              </label>
              <select
                value={profile.cityId}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    cityId: e.target.value,
                    localAreaId: "",
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              >
                <option value="">Select City</option>
                {cities.map((c) => (
                  <option key={c.sctyid} value={c.sctyid}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Local Area
              </label>
              <select
                value={profile.localAreaId}
                onChange={(e) =>
                  setProfile({ ...profile, localAreaId: e.target.value })
                }
                disabled={!profile.cityId}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50"
              >
                <option value="">Select Area</option>
                {areas.map((a) => (
                  <option key={a.sloctyid} value={a.sloctyid}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Default Home Service Address
            </label>
            <textarea
              rows={3}
              value={profile.address}
              onChange={(e) =>
                setProfile({ ...profile, address: e.target.value })
              }
              placeholder="Flat/House No., Street, Landmark..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>
      )}

      {/* REVIEW MODAL */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-xl font-bold text-[#1E1617]">
              Rate Your Experience
            </h3>
            <p className="text-sm text-stone-500">
              {reviewOrder.serviceName} with{" "}
              <strong>{reviewOrder.salonName}</strong>
            </p>
            <div className="text-center py-2">
              <StarRating
                value={rating}
                size="lg"
                interactive
                onChange={setRating}
              />
              <p className="text-xs text-stone-500 mt-1">
                {rating} out of 5 stars
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Write a review
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className="flex-1 py-2.5 rounded-xl bg-[#B84A62] text-white text-sm font-semibold hover:bg-[#9D3B51] disabled:opacity-50 cursor-pointer"
              >
                {submittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-stone-500">
          Loading customer dashboard...
        </div>
      }
    >
      <CustomerDashboardContent />
    </Suspense>
  );
}
