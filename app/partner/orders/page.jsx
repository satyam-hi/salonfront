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
import PushNotificationCard from "@/app/component/salon/PushNotificationCard";
import ConfirmModal from "@/app/component/salon/ConfirmModal";
import ToastContainer, { useToasts } from "@/app/component/salon/ToastContainer";

function PartnerOrdersContent() {
  const { toasts, addToast, removeToast } = useToasts();
  const searchParams = useSearchParams();
  const focusAppointmentId = searchParams.get("appointmentId") || "";

  const [session, setSession] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [commissionBlocked, setCommissionBlocked] = useState(false);
  const [highlightedId, setHighlightedId] = useState(focusAppointmentId);
  const [modalAction, setModalAction] = useState(null); // { appointmentId, nextStatus, wasAccepted, title, desc, variant, showReason }
  const [actionBusy, setActionBusy] = useState(false);

  const loadOrders = useCallback(async (tok, status) => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/salon/partner/appointments?status=${status}`,
        { headers: { Authorization: `Bearer ${tok}` } }
      );
      const data = await res.json();
      if (data.success) {
        setOrders(data.appointments || []);
        setCounts(data.counts || {});
      }
    } catch {
      addToast("Could not load orders from server.", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (focusAppointmentId) {
      setStatusFilter("ALL");
      setHighlightedId(focusAppointmentId);
    }
  }, [focusAppointmentId]);

  useEffect(() => {
    getSessionCookies().then((s) => {
      setSession(s);
      if (s?.token) loadOrders(s.token, statusFilter);
    });
  }, [statusFilter, loadOrders]);

  useEffect(() => {
    if (!highlightedId || loading || orders.length === 0) return;
    const el = document.getElementById(`partner-order-${highlightedId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedId, loading, orders]);

  const executeStatusChange = async (reason = "") => {
    if (!modalAction || !session?.token) return;
    const { appointmentId, nextStatus } = modalAction;
    setActionBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/salon/partner/appointments/${appointmentId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ status: nextStatus, reason }),
        }
      );
      const data = await res.json();
      if (res.status === 402 || data.code === "COMMISSION_DUE") {
        setCommissionBlocked(true);
        addToast(data.message, "warning");
        setModalAction(null);
        return;
      }
      if (!res.ok || !data.success) {
        addToast(data.message || "Could not update order status.", "error");
        return;
      }
      addToast(data.message || "Order updated successfully.", "success");
      setModalAction(null);
      loadOrders(session.token, statusFilter);
    } catch {
      addToast("Network error while updating order.", "error");
    } finally {
      setActionBusy(false);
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
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">
          Order Management
        </h1>
        <p className="text-sm text-stone-500">
          View all services in each booking and accept, start, complete, or reject orders.
        </p>
      </div>

      {/* WEB PUSH NOTIFICATIONS CARD */}
      {session?.token && (
        <PushNotificationCard role="partner" token={session.token} />
      )}

      {commissionBlocked && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 flex flex-wrap justify-between items-center gap-3">
          <span className="text-sm font-semibold">
            ⚠️ Platform commission payment is due. Pay now to unlock accepting new orders.
          </span>
          <Link
            href="/partner/earnings"
            className="px-4 py-2 rounded-full bg-rose-600 text-white text-xs font-bold"
          >
            Pay Commission →
          </Link>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setStatusFilter(t)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
              statusFilter === t
                ? "bg-[#1E1617] text-white border-[#1E1617]"
                : "bg-white text-stone-600 border-stone-200 hover:border-[#B84A62]"
            }`}
          >
            {formatStatusLabel(t)} ({counts[t] || 0})
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-stone-500 py-10">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-12 text-center text-stone-500 text-sm">
          No {statusFilter === "ALL" ? "" : formatStatusLabel(statusFilter).toLowerCase()} appointments found.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((apt) => {
            const items = getOrderServiceItems(apt);
            const isHighlighted = highlightedId === apt.appointmentId;
            return (
              <div
                key={apt.appointmentId}
                id={`partner-order-${apt.appointmentId}`}
                className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col lg:flex-row justify-between gap-4 transition ${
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
                        ↻ Assigned by Admin
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-stone-700">
                    👤 <strong>{apt.customerName}</strong> • 📞{" "}
                    {apt.customerMobile}
                  </p>

                  {/* SERVICE-WISE BREAKDOWN */}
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
                        <div className="text-right shrink-0">
                          <span className="font-bold text-[#1E1617]">
                            {formatINR(item.linePartnerPrice)}
                          </span>
                          <span className="text-stone-400 ml-1">
                            (cust: {formatINR(item.lineFinalPrice)})
                          </span>
                        </div>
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
                  {apt.serviceType === "home" && apt.customerAddress && (
                    <p className="text-xs bg-rose-50 border border-rose-100 text-rose-900 p-2 rounded-lg">
                      📍 Home Address: {apt.customerAddress}
                    </p>
                  )}
                  {apt.notes && (
                    <p className="text-xs text-stone-500">Notes: {apt.notes}</p>
                  )}
                </div>

                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-xs text-stone-500">
                      Your Earning (Subtotal)
                    </p>
                    <p className="text-xl font-extrabold text-[#1E1617]">
                      {formatINR(apt.partnerPrice)}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      Customer total: {formatINR(apt.finalPrice)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(apt.status === "PENDING" || apt.status === "ASSIGNED") && (
                      <>
                        <button
                          onClick={() =>
                            setModalAction({
                              appointmentId: apt.appointmentId,
                              nextStatus: "ACCEPTED",
                              title: "Accept Order",
                              description: `Accept booking ${apt.appointmentId} for ${apt.customerName}?`,
                              confirmLabel: "Accept Order",
                              variant: "primary",
                              showReason: false,
                            })
                          }
                          className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Accept Order
                        </button>
                        {apt.status === "ASSIGNED" && (
                          <button
                            onClick={() =>
                              setModalAction({
                                appointmentId: apt.appointmentId,
                                nextStatus: "IN_PROGRESS",
                                title: "Start Service",
                                description: `Mark booking ${apt.appointmentId} as In Progress? The customer will be notified.`,
                                confirmLabel: "Start Service",
                                variant: "primary",
                                showReason: false,
                              })
                            }
                            className="px-4 py-2 rounded-full bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Start Service
                          </button>
                        )}
                        <button
                          onClick={() =>
                            setModalAction({
                              appointmentId: apt.appointmentId,
                              nextStatus: "REJECTED",
                              title: "Reject Order",
                              description: `Reject booking ${apt.appointmentId}? The time slot will be released.`,
                              confirmLabel: "Reject Order",
                              variant: "danger",
                              showReason: true,
                              reasonLabel: "Rejection Reason",
                            })
                          }
                          className="px-4 py-2 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                        >
                          Reject Order
                        </button>
                      </>
                    )}
                    {apt.status === "ACCEPTED" && (
                      <>
                        <button
                          onClick={() =>
                            setModalAction({
                              appointmentId: apt.appointmentId,
                              nextStatus: "IN_PROGRESS",
                              title: "Start Service",
                              description: `Mark booking ${apt.appointmentId} as In Progress?`,
                              confirmLabel: "Start Service",
                              variant: "primary",
                              showReason: false,
                            })
                          }
                          className="px-4 py-2 rounded-full bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Start Service
                        </button>
                        <button
                          onClick={() =>
                            setModalAction({
                              appointmentId: apt.appointmentId,
                              nextStatus: "COMPLETED",
                              title: "Complete Order",
                              description: `Mark booking ${apt.appointmentId} as COMPLETED? You'll earn +10 ranking points.`,
                              confirmLabel: "Mark Completed",
                              variant: "primary",
                              showReason: false,
                            })
                          }
                          className="px-4 py-2 rounded-full bg-[#B84A62] hover:bg-[#9D3B51] text-white text-xs font-semibold cursor-pointer"
                        >
                          Complete (+10 pts)
                        </button>
                        <button
                          onClick={() =>
                            setModalAction({
                              appointmentId: apt.appointmentId,
                              nextStatus: "CANCELLED",
                              title: "Cancel Accepted Order",
                              description: "Warning: Cancelling an already ACCEPTED order will deduct 5 ranking points.",
                              confirmLabel: "Cancel (-5 pts)",
                              variant: "danger",
                              showReason: true,
                              reasonLabel: "Cancellation Reason",
                            })
                          }
                          className="px-4 py-2 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                        >
                          Cancel (-5 pts)
                        </button>
                      </>
                    )}
                    {apt.status === "IN_PROGRESS" && (
                      <button
                        onClick={() =>
                          setModalAction({
                            appointmentId: apt.appointmentId,
                            nextStatus: "COMPLETED",
                            title: "Complete Order",
                            description: `Mark booking ${apt.appointmentId} as COMPLETED? You'll earn +10 ranking points.`,
                            confirmLabel: "Mark Completed",
                            variant: "primary",
                            showReason: false,
                          })
                        }
                        className="px-4 py-2 rounded-full bg-[#B84A62] hover:bg-[#9D3B51] text-white text-xs font-semibold cursor-pointer"
                      >
                        Mark Completed (+10 pts)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(modalAction)}
        title={modalAction?.title || ""}
        description={modalAction?.description || ""}
        confirmLabel={modalAction?.confirmLabel || "Confirm"}
        variant={modalAction?.variant || "primary"}
        showReasonInput={Boolean(modalAction?.showReason)}
        reasonLabel={modalAction?.reasonLabel || "Reason"}
        loading={actionBusy}
        onConfirm={executeStatusChange}
        onClose={() => !actionBusy && setModalAction(null)}
      />
    </div>
  );
}

export default function PartnerOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-stone-500">
          Loading orders...
        </div>
      }
    >
      <PartnerOrdersContent />
    </Suspense>
  );
}
