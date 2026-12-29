"use client";

import { useEffect, useState, useCallback } from "react";
import {
  API_BASE,
  formatINR,
  formatStatusLabel,
  getAdminCookie,
  getOrderServiceItems,
} from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";
import ConfirmModal from "@/app/component/salon/ConfirmModal";
import ToastContainer, { useToasts } from "@/app/component/salon/ToastContainer";

const STATUS_TABS = [
  "ALL",
  "PENDING",
  "ACCEPTED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const TERMINAL_STATUSES = ["COMPLETED", "REJECTED", "CANCELLED"];

const ADMIN_NEXT_STATUSES = {
  PENDING: ["ACCEPTED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"],
  ASSIGNED: ["ACCEPTED", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"],
  ACCEPTED: ["ASSIGNED", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "REJECTED", "CANCELLED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export default function AdminOrdersPage() {
  const { toasts, addToast, removeToast } = useToasts();

  const [adminCode, setAdminCode] = useState("");
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState("ALL");
  const [serviceType, setServiceType] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Order Details Drawer/Modal
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsData, setDetailsData] = useState(null);

  // Reassign Partner Modal
  const [reassignOrder, setReassignOrder] = useState(null);
  const [eligiblePartners, setEligiblePartners] = useState([]);
  const [eligibleLoading, setEligibleLoading] = useState(false);
  const [partnerSearch, setPartnerSearch] = useState("");
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [reassignReason, setReassignReason] = useState("");
  const [reassignConfirming, setReassignConfirming] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // Reject / Cancel Confirmation Modal
  const [confirmAction, setConfirmAction] = useState(null); // { type: "reject"|"cancel", order }

  // Status Change Modal
  const [statusModalOrder, setStatusModalOrder] = useState(null);
  const [targetStatus, setTargetStatus] = useState("");
  const [statusReason, setStatusReason] = useState("");

  const loadOrders = useCallback(
    async (code, opts = {}) => {
      if (!code) return;
      setLoading(true);
      try {
        const q = new URLSearchParams();
        q.set("status", opts.status ?? status);
        if (opts.serviceType ?? serviceType) q.set("serviceType", opts.serviceType ?? serviceType);
        q.set("sortBy", opts.sortBy ?? sortBy);
        const term = opts.search ?? appliedSearch;
        if (term.trim()) q.set("search", term.trim());
        q.set("page", String(opts.page ?? page));
        q.set("limit", "20");

        const res = await fetch(`${API_BASE}/api/super-admin/orders?${q.toString()}`, {
          headers: { Authorization: code },
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          addToast(data.message || "Failed to load orders", "error");
          return;
        }
        setOrders(data.orders || []);
        setCounts(data.counts || {});
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch {
        addToast("Server unreachable while loading orders", "error");
      } finally {
        setLoading(false);
      }
    },
    [status, serviceType, sortBy, appliedSearch, page, addToast]
  );

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      setAdminCode(admincode || "");
    });
  }, []);

  useEffect(() => {
    if (adminCode) {
      loadOrders(adminCode);
    }
  }, [adminCode, loadOrders]);

  const openOrderDetails = async (appointmentId) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsData(null);
    try {
      const res = await fetch(`${API_BASE}/api/super-admin/orders/${appointmentId}`, {
        headers: { Authorization: adminCode },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        addToast(data.message || "Failed to load order details", "error");
        setDetailsOpen(false);
        return;
      }
      setDetailsData(data);
    } catch {
      addToast("Could not fetch order details", "error");
      setDetailsOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const fetchEligiblePartners = useCallback(
    async (appointmentId, q = "") => {
      setEligibleLoading(true);
      try {
        const res = await fetch(
          `${API_BASE}/api/super-admin/orders/${appointmentId}/eligible-partners?search=${encodeURIComponent(q)}`,
          { headers: { Authorization: adminCode } }
        );
        const data = await res.json();
        if (!res.ok || !data.success) {
          addToast(data.message || "Could not load eligible partners", "error");
          return;
        }
        setEligiblePartners(data.partners || []);
      } catch {
        addToast("Failed to load partners", "error");
      } finally {
        setEligibleLoading(false);
      }
    },
    [adminCode, addToast]
  );

  const openReassignModal = (order) => {
    setReassignOrder(order);
    setPartnerSearch("");
    setSelectedPartner(null);
    setReassignReason("");
    setReassignConfirming(false);
    fetchEligiblePartners(order.appointmentId, "");
  };

  const handleConfirmReassign = async () => {
    if (!reassignOrder || !selectedPartner) return;
    setActionBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/super-admin/orders/${reassignOrder.appointmentId}/reassign`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: adminCode,
          },
          body: JSON.stringify({
            newPartnerId: selectedPartner.sprovid,
            reason: reassignReason.trim() || "Reassigned by Super Admin",
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        addToast(data.message || "Reassignment failed", "error");
        return;
      }
      addToast(data.message || "Order reassigned successfully!", "success");
      const updatedId = reassignOrder.appointmentId;
      setReassignOrder(null);
      setReassignConfirming(false);
      loadOrders(adminCode);
      if (detailsOpen && detailsData?.order?.appointmentId === updatedId) {
        openOrderDetails(updatedId);
      }
    } catch {
      addToast("Network error during reassignment", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectOrCancel = async (reason) => {
    if (!confirmAction) return;
    const { type, order } = confirmAction;
    setActionBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/super-admin/orders/${order.appointmentId}/${type}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: adminCode,
          },
          body: JSON.stringify({ reason }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        addToast(data.message || `Failed to ${type} order`, "error");
        return;
      }
      addToast(data.message || `Order ${type}ed successfully`, "success");
      setConfirmAction(null);
      loadOrders(adminCode);
      if (detailsOpen && detailsData?.order?.appointmentId === order.appointmentId) {
        openOrderDetails(order.appointmentId);
      }
    } catch {
      addToast(`Network error while attempting to ${type} order`, "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!statusModalOrder || !targetStatus) return;
    if ((targetStatus === "REJECTED" || targetStatus === "CANCELLED") && statusReason.trim().length < 3) {
      addToast(`Please provide a reason to mark as ${formatStatusLabel(targetStatus)}.`, "warning");
      return;
    }
    setActionBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/super-admin/orders/${statusModalOrder.appointmentId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: adminCode,
          },
          body: JSON.stringify({
            status: targetStatus,
            reason: statusReason.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        addToast(data.message || "Failed to update order status", "error");
        return;
      }
      addToast(data.message || "Status updated successfully", "success");
      const updatedId = statusModalOrder.appointmentId;
      setStatusModalOrder(null);
      setTargetStatus("");
      setStatusReason("");
      loadOrders(adminCode);
      if (detailsOpen && detailsData?.order?.appointmentId === updatedId) {
        openOrderDetails(updatedId);
      }
    } catch {
      addToast("Network error while updating status", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search);
  };

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1617]">
            Order Management
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Reject, cancel, reassign partners, update statuses, and inspect full order audit trails.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(adminCode)}
          className="self-start lg:self-auto px-4 py-2 rounded-xl bg-white border border-stone-200 hover:border-[#B84A62] text-xs font-semibold text-stone-700 shadow-sm cursor-pointer"
        >
          ↻ Refresh Orders
        </button>
      </div>

      {/* STATUS SUMMARY TABS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setPage(1);
              setStatus(s);
            }}
            className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
              status === s
                ? "bg-[#1E1617] text-white border-[#1E1617] shadow-sm"
                : "bg-white text-[#1E1617] border-[#EDE4E0] hover:border-[#B84A62]"
            }`}
          >
            <div className="text-[10px] font-semibold uppercase tracking-wide opacity-75 truncate">
              {formatStatusLabel(s)}
            </div>
            <div className="text-xl font-extrabold mt-0.5">{counts[s] || 0}</div>
          </button>
        ))}
      </div>

      {/* SEARCH & FILTERS */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-[#EDE4E0] p-4 shadow-sm flex flex-wrap gap-3 items-center"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order ID, customer, mobile, partner, or service..."
          className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-[#B84A62]"
        />
        <select
          value={serviceType}
          onChange={(e) => {
            setPage(1);
            setServiceType(e.target.value);
          }}
          className="px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none"
        >
          <option value="">All Modes</option>
          <option value="home">🏠 Home Service</option>
          <option value="shop">🏬 Salon Visit</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => {
            setPage(1);
            setSortBy(e.target.value);
          }}
          className="px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="appointment_date">Sort: Slot Time</option>
          <option value="highest_amount">Sort: Highest Amount</option>
          <option value="lowest_amount">Sort: Lowest Amount</option>
        </select>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1E1617] hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer"
        >
          Search
        </button>
        {(appliedSearch || serviceType || status !== "ALL") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setAppliedSearch("");
              setServiceType("");
              setStatus("ALL");
              setPage(1);
            }}
            className="text-xs font-semibold text-[#B84A62] hover:underline cursor-pointer"
          >
            Clear
          </button>
        )}
      </form>

      {/* ORDERS LIST — DESKTOP TABLE */}
      <div className="hidden lg:block bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 text-xs text-stone-500 uppercase border-b border-stone-100">
            <tr>
              <th className="p-4">Order & Services</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Assigned Partner</th>
              <th className="p-4">Slot</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-stone-400">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-12 text-center text-stone-500">
                  <div className="text-3xl mb-2">📭</div>
                  No orders matched your current filters.
                </td>
              </tr>
            ) : (
              orders.map((o) => {
                const items = getOrderServiceItems(o);
                const isTerminal = TERMINAL_STATUSES.includes(o.status);
                return (
                  <tr key={o.appointmentId} className="hover:bg-[#FAF7F5]/60 transition">
                    <td className="p-4 max-w-[230px]">
                      <div className="font-bold text-[#1E1617] truncate" title={o.serviceName}>
                        {o.serviceName}
                      </div>
                      <div className="text-[11px] font-mono text-stone-400 mt-0.5">
                        {o.appointmentId}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-medium">
                          {o.serviceType === "home" ? "🏠 Home" : "🏬 Salon"}
                        </span>
                        {items.length > 1 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-[#B84A62] font-semibold">
                            {items.length} services
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-xs">
                      <div className="font-semibold text-[#1E1617]">{o.customerName}</div>
                      <div className="text-stone-500">{o.customerMobile}</div>
                    </td>
                    <td className="p-4 text-xs">
                      <div className="font-semibold text-[#1E1617]">{o.salonName || o.partnerName}</div>
                      <div className="text-stone-500 capitalize">{o.partnerType}</div>
                      {o.previousPartnerName && (
                        <div className="text-[10px] text-indigo-700 font-medium mt-0.5">
                          ↻ From: {o.previousPartnerName}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-xs whitespace-nowrap">
                      <div className="font-medium text-[#1E1617]">{o.appointmentDate}</div>
                      <div className="text-stone-500">
                        {o.startTime}–{o.endTime}
                      </div>
                    </td>
                    <td className="p-4 text-xs whitespace-nowrap">
                      <div className="font-extrabold text-[#1E1617]">{formatINR(o.finalPrice)}</div>
                      <div className="text-stone-400">
                        Base {formatINR(o.partnerPrice)}
                      </div>
                      <span
                        className={`inline-block mt-0.5 text-[10px] font-semibold ${
                          o.paymentStatus === "paid" ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {o.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                      </span>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={o.status} />
                      {o.cancelledBy && (
                        <div className="text-[10px] text-stone-400 mt-1">by {o.cancelledBy}</div>
                      )}
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openOrderDetails(o.appointmentId)}
                          className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold cursor-pointer"
                        >
                          Details
                        </button>
                        {!isTerminal && (
                          <>
                            <button
                              type="button"
                              onClick={() => openReassignModal(o)}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold cursor-pointer"
                            >
                              Reassign
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusModalOrder(o);
                                setTargetStatus(ADMIN_NEXT_STATUSES[o.status]?.[0] || "");
                                setStatusReason("");
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer"
                            >
                              Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "reject", order: o })}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "cancel", order: o })}
                              className="px-2.5 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ORDERS LIST — MOBILE & TABLET CARDS */}
      <div className="lg:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center text-stone-400 bg-white rounded-2xl border">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-stone-500 bg-white rounded-2xl border">
            No orders matched your current filters.
          </div>
        ) : (
          orders.map((o) => {
            const isTerminal = TERMINAL_STATUSES.includes(o.status);
            return (
              <div
                key={o.appointmentId}
                className="bg-white rounded-2xl border border-[#EDE4E0] p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#1E1617] text-sm">{o.serviceName}</div>
                    <div className="text-[11px] font-mono text-stone-400">{o.appointmentId}</div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 bg-[#FAF7F5] rounded-xl p-3">
                  <div>
                    <span className="text-stone-400 block">Customer</span>
                    <strong>{o.customerName}</strong>
                    <div className="text-[11px]">{o.customerMobile}</div>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Partner</span>
                    <strong>{o.salonName || o.partnerName}</strong>
                    {o.previousPartnerName && (
                      <div className="text-[10px] text-indigo-700">↻ {o.previousPartnerName}</div>
                    )}
                  </div>
                  <div>
                    <span className="text-stone-400 block">Slot</span>
                    <strong>{o.appointmentDate}</strong> {o.startTime}
                  </div>
                  <div>
                    <span className="text-stone-400 block">Total</span>
                    <strong className="text-[#1E1617]">{formatINR(o.finalPrice)}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openOrderDetails(o.appointmentId)}
                    className="flex-1 min-w-[80px] py-2 rounded-xl bg-stone-100 text-xs font-semibold cursor-pointer"
                  >
                    Details
                  </button>
                  {!isTerminal && (
                    <>
                      <button
                        type="button"
                        onClick={() => openReassignModal(o)}
                        className="flex-1 min-w-[80px] py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold cursor-pointer"
                      >
                        Reassign
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusModalOrder(o);
                          setTargetStatus(ADMIN_NEXT_STATUSES[o.status]?.[0] || "");
                          setStatusReason("");
                        }}
                        className="py-2 px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer"
                      >
                        Status
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: "reject", order: o })}
                        className="py-2 px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: "cancel", order: o })}
                        className="py-2 px-3 rounded-xl border border-stone-200 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* PAGINATION */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium disabled:opacity-40 cursor-pointer"
          >
            ← Prev
          </button>
          <span className="text-sm text-stone-600">
            Page <strong>{pagination.page}</strong> of {pagination.totalPages} ({pagination.total} orders)
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium disabled:opacity-40 cursor-pointer"
          >
            Next →
          </button>
        </div>
      )}

      {/* ORDER DETAILS & AUDIT TIMELINE MODAL */}
      {detailsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDetailsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5"
          >
            {detailsLoading || !detailsData ? (
              <p className="py-12 text-center text-stone-500">Loading order details...</p>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-[#1E1617]">
                        Order {detailsData.order.appointmentId}
                      </h2>
                      <StatusBadge status={detailsData.order.status} />
                    </div>
                    <p className="text-xs text-stone-500 mt-1">
                      Placed on {new Date(detailsData.order.createdAt).toLocaleString()} •{" "}
                      {detailsData.order.serviceType === "home" ? "🏠 Home Service" : "🏬 Salon Visit"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(false)}
                    className="text-2xl text-stone-400 hover:text-stone-700 leading-none cursor-pointer"
                  >
                    ×
                  </button>
                </div>

                {/* Quick Admin Actions inside Details */}
                {!TERMINAL_STATUSES.includes(detailsData.order.status) && (
                  <div className="flex flex-wrap gap-2 bg-[#FAF7F5] p-3 rounded-2xl border border-[#EDE4E0]">
                    <button
                      type="button"
                      onClick={() => openReassignModal(detailsData.order)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      ↻ Reassign Partner
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusModalOrder(detailsData.order);
                        setTargetStatus(ADMIN_NEXT_STATUSES[detailsData.order.status]?.[0] || "");
                        setStatusReason("");
                      }}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Change Status
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: "reject", order: detailsData.order })}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Reject Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: "cancel", order: detailsData.order })}
                      className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  </div>
                )}

                {/* Customer & Partner Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl border border-[#EDE4E0] bg-stone-50/70 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Customer</div>
                    <div className="text-sm font-bold text-[#1E1617]">{detailsData.order.customerName}</div>
                    <div>📞 {detailsData.order.customerMobile}</div>
                    {detailsData.order.customerEmail && <div>✉️ {detailsData.order.customerEmail}</div>}
                    {detailsData.order.customerAddress && (
                      <div className="pt-1 text-stone-600">📍 {detailsData.order.customerAddress}</div>
                    )}
                  </div>
                  <div className="p-4 rounded-2xl border border-[#EDE4E0] bg-stone-50/70 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Assigned Partner</div>
                    <div className="text-sm font-bold text-[#1E1617]">
                      {detailsData.order.salonName || detailsData.order.partnerName}
                    </div>
                    <div className="capitalize">{detailsData.order.partnerType}</div>
                    {detailsData.partner?.mobile && <div>📞 {detailsData.partner.mobile}</div>}
                    {detailsData.partner?.email && <div>✉️ {detailsData.partner.email}</div>}
                    {detailsData.previousPartner && (
                      <div className="pt-1 text-indigo-700 font-semibold">
                        Previously: {detailsData.previousPartner.salonName || detailsData.previousPartner.name}
                      </div>
                    )}
                  </div>
                </div>

                {/* Slot & Reason Notes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-[#EDE4E0]">
                    <span className="text-stone-400 block">Date</span>
                    <strong className="text-[#1E1617]">{detailsData.order.appointmentDate}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#EDE4E0]">
                    <span className="text-stone-400 block">Time</span>
                    <strong className="text-[#1E1617]">
                      {detailsData.order.startTime}–{detailsData.order.endTime}
                    </strong>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#EDE4E0]">
                    <span className="text-stone-400 block">Duration</span>
                    <strong className="text-[#1E1617]">{detailsData.order.serviceDurationMinutes} min</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#EDE4E0]">
                    <span className="text-stone-400 block">Payment</span>
                    <strong
                      className={
                        detailsData.order.paymentStatus === "paid" ? "text-emerald-700" : "text-amber-700"
                      }
                    >
                      {detailsData.order.paymentStatus?.toUpperCase()}
                    </strong>
                  </div>
                </div>

                {(detailsData.order.rejectionReason || detailsData.order.cancellationReason) && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                    <strong>{detailsData.order.status === "REJECTED" ? "Rejection Reason" : "Cancellation Reason"}:</strong>{" "}
                    {detailsData.order.rejectionReason || detailsData.order.cancellationReason}
                    {detailsData.order.cancelledBy && ` (by ${detailsData.order.cancelledBy})`}
                  </div>
                )}

                {/* Services Breakdown */}
                <div>
                  <h3 className="font-bold text-sm text-[#1E1617] mb-2">Services & Pricing Breakdown</h3>
                  <div className="rounded-2xl border border-[#EDE4E0] overflow-hidden text-xs">
                    {getOrderServiceItems(detailsData.order).map((item, idx) => (
                      <div
                        key={`${item.serviceId}-${idx}`}
                        className="p-3 flex justify-between items-center border-b border-stone-100 last:border-b-0"
                      >
                        <div>
                          <span className="font-semibold text-[#1E1617]">{item.serviceName}</span>
                          {item.quantity > 1 && <span className="text-stone-500"> × {item.quantity}</span>}
                          {item.variant && <span className="text-stone-400"> ({item.variant})</span>}
                          <span className="text-stone-400 ml-2">
                            {item.lineDurationMinutes || item.durationMinutes} min
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-[#1E1617]">{formatINR(item.lineFinalPrice)}</div>
                          <div className="text-[10px] text-stone-400">Base: {formatINR(item.linePartnerPrice)}</div>
                        </div>
                      </div>
                    ))}
                    <div className="p-3 bg-[#FAF7F5] space-y-1">
                      <div className="flex justify-between text-stone-600">
                        <span>Partner Subtotal</span>
                        <span>{formatINR(detailsData.order.partnerPrice)}</span>
                      </div>
                      <div className="flex justify-between text-stone-600">
                        <span>Platform Markup ({detailsData.order.markupPercent}%)</span>
                        <span>{formatINR(detailsData.order.markupAmount)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-extrabold text-[#1E1617] pt-1 border-t border-stone-200">
                        <span>Customer Total Paid</span>
                        <span>{formatINR(detailsData.order.finalPrice)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reassignment History */}
                {detailsData.order.reassignmentHistory?.length > 0 && (
                  <div>
                    <h3 className="font-bold text-sm text-[#1E1617] mb-2">
                      Partner Reassignment History ({detailsData.order.reassignmentHistory.length})
                    </h3>
                    <div className="space-y-2">
                      {detailsData.order.reassignmentHistory.map((r, i) => (
                        <div key={i} className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs">
                          <div className="font-semibold text-indigo-950">
                            {r.fromPartnerName} → {r.toPartnerName}
                          </div>
                          <div className="text-indigo-800 mt-0.5">
                            By {r.changedBy} • {new Date(r.at).toLocaleString()} • {formatStatusLabel(r.previousStatus)} →{" "}
                            {formatStatusLabel(r.newStatus)}
                          </div>
                          {r.reason && <div className="text-indigo-700 mt-0.5">Reason: {r.reason}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Complete Activity / Status Timeline */}
                <div>
                  <h3 className="font-bold text-sm text-[#1E1617] mb-2">Activity & Status History</h3>
                  <div className="space-y-2 border-l-2 border-[#EDE4E0] pl-4 ml-1">
                    {[...(detailsData.order.statusHistory || [])].reverse().map((h, idx) => (
                      <div key={idx} className="relative text-xs">
                        <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#B84A62] ring-4 ring-white" />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={h.status} />
                          <span className="text-stone-500">
                            by <strong>{h.changedBy}</strong> ({h.role})
                          </span>
                          <span className="text-stone-400">
                            {new Date(h.at).toLocaleString()}
                          </span>
                        </div>
                        {h.reason && <p className="text-stone-600 mt-0.5">{h.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* REASSIGN PARTNER MODAL */}
      {reassignOrder && (
        <div
          className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !actionBusy && setReassignOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#EDE4E0] overflow-hidden"
          >
            <div className="p-5 border-b border-stone-100 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#1E1617]">Reassign Partner</h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Order <strong>{reassignOrder.appointmentId}</strong> • {reassignOrder.appointmentDate}{" "}
                  {reassignOrder.startTime}–{reassignOrder.endTime} • Currently:{" "}
                  <strong>{reassignOrder.salonName || reassignOrder.partnerName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassignOrder(null)}
                className="text-2xl text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                ×
              </button>
            </div>

            {reassignConfirming && selectedPartner ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-950 space-y-1.5">
                  <div className="font-bold">Confirm Partner Transfer</div>
                  <p>
                    Transfer order <strong>{reassignOrder.appointmentId}</strong> from{" "}
                    <strong>{reassignOrder.salonName || reassignOrder.partnerName}</strong> to{" "}
                    <strong>{selectedPartner.salonName || selectedPartner.name}</strong>?
                  </p>
                  <p className="text-xs text-indigo-800">
                    The previous partner will lose access to process this order. Notifications will be sent
                    to both partners and the customer.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Reason / Note (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={reassignReason}
                    onChange={(e) => setReassignReason(e.target.value)}
                    placeholder="e.g., Original partner unavailable, reassigning to nearby available pro..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setReassignConfirming(false)}
                    className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleConfirmReassign}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {actionBusy ? "Reassigning..." : "Confirm Reassignment"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-stone-100 flex gap-2">
                  <input
                    value={partnerSearch}
                    onChange={(e) => {
                      setPartnerSearch(e.target.value);
                      fetchEligiblePartners(reassignOrder.appointmentId, e.target.value);
                    }}
                    placeholder="Search approved partners by name, salon, phone, email..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {eligibleLoading ? (
                    <p className="py-10 text-center text-sm text-stone-400">Checking partner availability...</p>
                  ) : eligiblePartners.length === 0 ? (
                    <p className="py-10 text-center text-sm text-stone-500">
                      No other approved active partners found.
                    </p>
                  ) : (
                    eligiblePartners.map((p) => {
                      const isSelected = selectedPartner?.sprovid === p.sprovid;
                      return (
                        <button
                          key={p.sprovid}
                          type="button"
                          disabled={p.hasSlotConflict}
                          onClick={() => setSelectedPartner(p)}
                          className={`w-full text-left p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            p.hasSlotConflict
                              ? "bg-stone-50 border-stone-200 opacity-60 cursor-not-allowed"
                              : isSelected
                              ? "bg-indigo-50 border-indigo-500 ring-2 ring-indigo-200 cursor-pointer"
                              : "bg-white border-[#EDE4E0] hover:border-indigo-400 cursor-pointer"
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-[#1E1617]">
                                {p.salonName || p.name}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  p.isOnline
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-stone-200 text-stone-600"
                                }`}
                              >
                                {p.isOnline ? "● Online" : "Offline"}
                              </span>
                              {!p.supportsServiceType && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                  Check {reassignOrder.serviceType} support
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-stone-600">
                              📞 {p.mobile} • ✉️ {p.email}
                            </div>
                            <div className="text-[11px] text-stone-500">
                              {[p.localAreaName, p.cityName].filter(Boolean).join(", ") || "No area"} • ★{" "}
                              {p.averageRating || 0} ({p.totalReviews || 0}) • 🏆 {p.rankingPoints || 0} pts
                            </div>
                          </div>

                          <div className="shrink-0">
                            {p.hasSlotConflict ? (
                              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                                Slot Conflict
                              </span>
                            ) : isSelected ? (
                              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-600 text-white">
                                Selected ✓
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Available
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="p-4 border-t border-stone-100 flex items-center justify-between gap-3 bg-stone-50">
                  <span className="text-xs text-stone-500">
                    {selectedPartner
                      ? `Selected: ${selectedPartner.salonName || selectedPartner.name}`
                      : "Select an available partner above"}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setReassignOrder(null)}
                      className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!selectedPartner}
                      onClick={() => setReassignConfirming(true)}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Continue →
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* STATUS UPDATE MODAL */}
      {statusModalOrder && (
        <div
          className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !actionBusy && setStatusModalOrder(null)}
        >
          <form
            onSubmit={handleStatusUpdate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#EDE4E0] space-y-4"
          >
            <div>
              <h3 className="text-lg font-extrabold text-[#1E1617]">Update Order Status</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Order <strong>{statusModalOrder.appointmentId}</strong> (Current:{" "}
                <strong>{formatStatusLabel(statusModalOrder.status)}</strong>)
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">New Status</label>
              <select
                required
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              >
                {(ADMIN_NEXT_STATUSES[statusModalOrder.status] || []).map((st) => (
                  <option key={st} value={st}>
                    {formatStatusLabel(st)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Admin Note / Reason{" "}
                {(targetStatus === "REJECTED" || targetStatus === "CANCELLED") && (
                  <span className="text-rose-600">*</span>
                )}
              </label>
              <textarea
                rows={2}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Add audit trail note..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setStatusModalOrder(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionBusy || !targetStatus}
                className="px-5 py-2 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {actionBusy ? "Updating..." : "Update Status"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REJECT / CANCEL CONFIRMATION MODAL */}
      <ConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.type === "reject" ? "Reject Order" : "Cancel Order"}
        description={
          confirmAction
            ? `Are you sure you want to ${confirmAction.type} order ${confirmAction.order.appointmentId} (${confirmAction.order.serviceName})? Both customer and partner will be notified, and the time slot will be released.`
            : ""
        }
        confirmLabel={confirmAction?.type === "reject" ? "Reject Order" : "Cancel Order"}
        variant="danger"
        showReasonInput
        reasonRequired
        reasonLabel={confirmAction?.type === "reject" ? "Rejection Reason" : "Cancellation Reason"}
        reasonPlaceholder={
          confirmAction?.type === "reject"
            ? "Explain why this order is being rejected..."
            : "Explain why this order is being cancelled..."
        }
        loading={actionBusy}
        onConfirm={handleRejectOrCancel}
        onClose={() => !actionBusy && setConfirmAction(null)}
      />
    </div>
  );
}
