"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, formatINR, getSessionCookies } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";

export default function PartnerEarningsPage() {
  const [session, setSession] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [pointsData, setPointsData] = useState(null);
  const [tab, setTab] = useState("commission"); // "commission" | "ledger" | "points"
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadData = useCallback(async (tok) => {
    setLoading(true);
    try {
      const [eRes, pRes] = await Promise.all([
        fetch(`${API_BASE}/api/providers/me/earnings`, { headers: { Authorization: `Bearer ${tok}` } }),
        fetch(`${API_BASE}/api/providers/me/points`, { headers: { Authorization: `Bearer ${tok}` } }),
      ]);
      const eJson = await eRes.json();
      const pJson = await pRes.json();
      if (eJson.success) setEarnings(eJson);
      if (pJson.success) setPointsData(pJson);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getSessionCookies().then((s) => {
      setSession(s);
      if (s?.token) loadData(s.token);
    });
  }, [loadData]);

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });

  const handlePayRazorpay = async (payment) => {
    setPaying(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/salon/partner/commission/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ paymentId: payment.paymentId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMsg({ type: "error", text: data.message || "Could not start Razorpay checkout" });
        setPaying(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setMsg({ type: "error", text: "Failed to load Razorpay SDK" });
        setPaying(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "saty-salon Commission",
        description: `Platform commission (${payment.commissionRate}%) on ${formatINR(payment.salesAmountCovered)}`,
        order_id: data.order.id,
        handler: async (response) => {
          const vRes = await fetch(`${API_BASE}/api/salon/partner/commission/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({
              paymentId: payment.paymentId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const vData = await vRes.json();
          setMsg({ type: vData.success ? "success" : "error", text: vData.message });
          loadData(session.token);
          setPaying(false);
        },
        modal: {
          ondismiss: async () => {
            await fetch(`${API_BASE}/api/salon/partner/commission/fail`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.token}`,
              },
              body: JSON.stringify({ paymentId: payment.paymentId, reason: "Checkout closed by user" }),
            });
            setPaying(false);
            loadData(session.token);
          },
        },
      });
      rzp.open();
    } catch {
      setMsg({ type: "error", text: "Error initiating payment" });
      setPaying(false);
    }
  };

  const handleDemoPay = async (payment, simulateFailure = false) => {
    setPaying(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/salon/partner/commission/demo-pay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ paymentId: payment.paymentId, simulateFailure }),
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
      loadData(session.token);
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <p className="text-center text-stone-500 py-10">Loading earnings & points...</p>;

  const summary = earnings?.summary || {};
  const pending = earnings?.pendingPayment;
  const pct = Math.min(100, Math.round(((summary.unpaidSalesAccumulated || 0) / (summary.salesThreshold || 5000)) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Sales, Commission & Ranking Points</h1>
        <p className="text-sm text-stone-500">
          Generate up to {formatINR(summary.salesThreshold || 5000)} in completed sales before{" "}
          {summary.commissionPercent || 10}% platform commission becomes payable.
        </p>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-sm border flex justify-between ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg(null)} className="font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Total Completed Sales</p>
          {/* <p className="text-2xl font-extrabold text-[#1E1617] mt-1">{formatINR(summary.totalCompletedSales)}</p> */}
          <p className="text-2xl font-extrabold text-[#1E1617] mt-1">
            {formatINR(summary.totalCompletedSales * 1.10)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Unsettled Sales / Threshold</p>
          {/* <p className="text-2xl font-extrabold text-[#B84A62] mt-1">
            {formatINR(summary.unpaidSalesAccumulated)} / {formatINR(summary.salesThreshold || 5000)}
          </p> */}
           <p className="text-2xl font-extrabold text-[#B84A62] mt-1">
            {formatINR(summary.unpaidSalesAccumulated * 1.10)} / {formatINR(summary.salesThreshold || 5000)}
          </p>
          <div className="w-full h-2 rounded-full bg-stone-100 mt-2 overflow-hidden">
            <div className="h-full bg-[#B84A62]" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Commission Paid</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatINR(summary.totalCommissionPaid)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5">
          <p className="text-xs text-stone-500">Ranking Points</p>
          <p className="text-2xl font-extrabold text-[#C89553] mt-1">🏆 {pointsData?.rankingPoints || 0} pts</p>
          <p className="text-xs text-stone-400">
            ★ {pointsData?.averageRating || 0} ({pointsData?.totalReviews || 0} reviews)
          </p>
        </div>
      </div>

      {/* DUE COMMISSION PAYMENT CARD */}
      {pending && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Action Required — Order Acceptance Paused
              </span>
              <h2 className="text-xl font-extrabold text-rose-950 mt-1">
                Platform Commission Due: {formatINR(pending.amountDue)}
              </h2>
              <p className="text-sm text-rose-800 mt-0.5">
                {pending.commissionRate}% commission on {formatINR(pending.salesAmountCovered)} completed sales
                (Ref: {pending.paymentId})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handlePayRazorpay(pending)}
                disabled={paying}
                className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                {paying ? "Processing..." : "Pay via Razorpay"}
              </button>
              {summary.allowDemoPayment && (
                <>
                  <button
                    onClick={() => handleDemoPay(pending, false)}
                    disabled={paying}
                    className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Verify Demo Payment
                  </button>
                  <button
                    onClick={() => handleDemoPay(pending, true)}
                    disabled={paying}
                    className="px-4 py-2.5 rounded-full border border-rose-300 text-rose-800 text-xs font-semibold cursor-pointer"
                  >
                    Test Failure
                  </button>
                </>
              )}
            </div>
          </div>
          {pending.failureReason && (
            <p className="text-xs text-rose-700">Last attempt error: {pending.failureReason}</p>
          )}
        </div>
      )}

      {/* TABS */}
      <div className="flex gap-2 border-b border-stone-200">
        {[
          { id: "commission", label: `Commission Payments (${earnings?.payments?.length || 0})` },
          { id: "ledger", label: `Sales Ledger (${earnings?.ledger?.length || 0})` },
          { id: "points", label: `Points History (${pointsData?.transactions?.length || 0})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
              tab === t.id ? "border-[#B84A62] text-[#B84A62]" : "border-transparent text-stone-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "commission" && (
        <div className="bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 text-xs text-stone-500 uppercase">
              <tr>
                <th className="p-4">Payment ID</th>
                <th className="p-4">Sales Covered</th>
                <th className="p-4">Rate</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Gateway / Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(earnings?.payments || []).length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-stone-400">No commission invoices yet.</td></tr>
              ) : (
                earnings.payments.map((p) => (
                  <tr key={p.paymentId}>
                    <td className="p-4 font-mono text-xs">{p.paymentId}</td>
                    <td className="p-4">{formatINR(p.salesAmountCovered)}</td>
                    <td className="p-4">{p.commissionRate}%</td>
                    <td className="p-4 font-bold">{formatINR(p.amountDue)}</td>
                    <td className="p-4"><StatusBadge status={p.status} /></td>
                    <td className="p-4 text-xs text-stone-500">
                      {p.paymentGateway || "—"} {p.transactionReference ? `(${p.transactionReference})` : ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "ledger" && (
        <div className="bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 text-xs text-stone-500 uppercase">
              <tr>
                <th className="p-4">Appointment</th>
                <th className="p-4">Service</th>
                <th className="p-4">Partner Sale</th>
                <th className="p-4">Customer Markup</th>
                <th className="p-4">Total Charged</th>
                <th className="p-4">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(earnings?.ledger || []).length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-stone-400">No completed sales recorded yet.</td></tr>
              ) : (
                earnings.ledger.map((l) => (
                  <tr key={l.ledgerId}>
                    <td className="p-4 font-mono text-xs">{l.appointmentId}</td>
                    <td className="p-4">{l.serviceName}</td>
                    <td className="p-4 font-bold">{formatINR(l.partnerSaleAmount)}</td>
                    <td className="p-4 text-xs text-stone-500">{formatINR(l.markupAmount)} ({l.markupPercent}%)</td>
                    <td className="p-4">{formatINR(l.finalAmount)}</td>
                    <td className="p-4">
                      <StatusBadge
                        status={l.commissionSettled ? "PAID" : l.commissionPaymentId ? "PENDING" : "ACTIVE"}
                        label={l.commissionSettled ? "Settled" : l.commissionPaymentId ? "Invoiced" : "Accumulating"}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "points" && (
        <div className="bg-white rounded-2xl border border-[#EDE4E0] p-5 space-y-3">
          {(pointsData?.transactions || []).length === 0 ? (
            <p className="text-center text-stone-400 py-8 text-sm">Complete orders and collect reviews to earn ranking points!</p>
          ) : (
            pointsData.transactions.map((tx) => (
              <div key={tx.transactionId} className="flex justify-between items-center p-3.5 rounded-xl bg-[#FAF7F5] border border-[#EDE4E0]">
                <div>
                  <p className="font-semibold text-sm text-[#1E1617]">{tx.description || tx.type}</p>
                  <p className="text-xs text-stone-400">
                    {new Date(tx.createdAt).toLocaleString()} • Balance after: {tx.balanceAfter} pts
                  </p>
                </div>
                <span className={`text-base font-extrabold ${tx.points >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
