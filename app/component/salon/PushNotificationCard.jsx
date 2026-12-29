"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE } from "@/lib/api";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getDeviceLabel() {
  if (typeof navigator === "undefined") return "Browser";
  const ua = navigator.userAgent || "";
  if (/Edg\//.test(ua)) return "Edge Browser";
  if (/Chrome\//.test(ua)) return "Chrome Browser";
  if (/Firefox\//.test(ua)) return "Firefox Browser";
  if (/Safari\//.test(ua)) return "Safari Browser";
  return "Web Browser";
}

export default function PushNotificationCard({ role = "customer", token, compact = false }) {
  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState("default");
  const [subscribed, setSubscribed] = useState(false);
  const [activeDevices, setActiveDevices] = useState(0);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  const apiPrefix = role === "partner" ? "/api/salon/partner/push" : "/api/salon/customer/push";
  const dismissKey = `saty_salon_push_dismissed_${role}`;

  const checkStatus = useCallback(async () => {
    if (typeof window === "undefined") return;

    const isSupported =
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;

    setSupported(isSupported);
    if (!isSupported) {
      setLoading(false);
      return;
    }

    setPermission(Notification.permission);
    if (localStorage.getItem(dismissKey) === "1") {
      setDismissed(true);
    }

    if (!token) {
      setLoading(false);
      return;
    }

    try {
      let existingEndpoint = "";
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) existingEndpoint = sub.endpoint;
      }

      const q = existingEndpoint ? `?endpoint=${encodeURIComponent(existingEndpoint)}` : "";
      const res = await fetch(`${API_BASE}${apiPrefix}/status${q}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setActiveDevices(data.activeDevices || 0);
        setSubscribed(Boolean(data.subscribedOnThisDevice));
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, dismissKey, token]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleEnable = async () => {
    if (!supported || !token) return;
    setWorking(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        setMsg({
          type: "error",
          text:
            perm === "denied"
              ? "Notifications are blocked by your browser. You can allow them in browser site settings."
              : "Notification permission was not granted.",
        });
        return;
      }

      // Fetch public VAPID key (never uses private key on frontend)
      let vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
      if (!vapidKey) {
        const keyRes = await fetch(`${API_BASE}/api/salon/push/vapid-public-key`);
        const keyData = await keyRes.json();
        if (!keyData.success || !keyData.publicKey) {
          setMsg({
            type: "error",
            text: "Push notifications are not configured on the server yet (missing VAPID public key).",
          });
          return;
        }
        vapidKey = keyData.publicKey;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const res = await fetch(`${API_BASE}${apiPrefix}/subscribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          deviceLabel: getDeviceLabel(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMsg({ type: "error", text: data.message || "Failed to save notification subscription." });
        return;
      }

      setSubscribed(true);
      setActiveDevices(data.activeDevices || 1);
      setDismissed(false);
      localStorage.removeItem(dismissKey);
      setMsg({ type: "success", text: "Push notifications enabled! You will receive alerts even when closed." });
    } catch (err) {
      setMsg({
        type: "error",
        text: err?.message || "Could not enable push notifications on this browser.",
      });
    } finally {
      setWorking(false);
    }
  };

  const handleDisable = async () => {
    setWorking(true);
    setMsg(null);
    try {
      let endpoint = "";
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          endpoint = sub.endpoint;
          await sub.unsubscribe().catch(() => {});
        }
      }

      const res = await fetch(`${API_BASE}${apiPrefix}/unsubscribe`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ endpoint }),
      });
      const data = await res.json();
      if (data.success) {
        setSubscribed(false);
        setActiveDevices((prev) => Math.max(0, prev - 1));
        setMsg({ type: "success", text: "Notifications disabled on this device." });
      }
    } finally {
      setWorking(false);
    }
  };

  const handleTest = async () => {
    setWorking(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}${apiPrefix}/test`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMsg({ type: data.success ? "success" : "error", text: data.message });
    } finally {
      setWorking(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(dismissKey, "1");
  };

  if (loading || !token) return null;
  if (!supported) {
    if (compact) return null;
    return (
      <div className="p-3.5 rounded-2xl bg-stone-100 border border-stone-200 text-xs text-stone-600">
        ℹ️ Your browser does not support background Web Push notifications. In-app updates will still appear here.
      </div>
    );
  }

  // Respect dismissed state for unsubscribed prompt (never repeatedly nag)
  if (compact && dismissed && !subscribed) return null;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm ${
        subscribed
          ? "bg-emerald-50/70 border-emerald-200"
          : permission === "denied"
          ? "bg-amber-50/70 border-amber-200"
          : "bg-white border-[#EDE4E0]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="text-xl shrink-0">
            {subscribed ? "🔔" : permission === "denied" ? "🔕" : "📲"}
          </span>
          <div>
            <h3 className="font-bold text-sm text-[#1E1617]">
              {subscribed
                ? "Instant Booking Alerts Enabled"
                : permission === "denied"
                ? "Browser Notifications Blocked"
                : role === "partner"
                ? "Get Instant New Order Alerts"
                : "Get Instant Booking Confirmations"}
            </h3>
            <p className="text-xs text-stone-600 mt-0.5">
              {subscribed
                ? `Active on ${activeDevices} device${activeDevices === 1 ? "" : "s"}. You will be notified even when the site is closed.`
                : permission === "denied"
                ? "To receive background alerts, allow Notifications for this site in your browser settings."
                : role === "partner"
                ? "Receive push notifications whenever a customer places a new order, even when the tab is closed."
                : "Receive push notifications as soon as a salon partner accepts, rejects, or completes your booking."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {subscribed ? (
            <>
              <button
                type="button"
                disabled={working}
                onClick={handleTest}
                className="px-3.5 py-1.5 rounded-full bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
              >
                Send Test
              </button>
              <button
                type="button"
                disabled={working}
                onClick={handleDisable}
                className="px-3.5 py-1.5 rounded-full border border-stone-200 bg-white text-stone-600 text-xs font-semibold hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 cursor-pointer"
              >
                Disable
              </button>
            </>
          ) : permission !== "denied" ? (
            <>
              <button
                type="button"
                disabled={working}
                onClick={handleEnable}
                className="px-4 py-2 rounded-full bg-[#B84A62] hover:bg-[#9D3B51] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {working ? "Enabling..." : "Enable Alerts"}
              </button>
              {compact && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-2.5 py-1.5 text-xs text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  Later
                </button>
              )}
            </>
          ) : null}
        </div>
      </div>

      {msg && (
        <p
          className={`mt-2.5 text-xs px-3 py-1.5 rounded-lg ${
            msg.type === "success"
              ? "bg-emerald-100 text-emerald-900"
              : "bg-rose-100 text-rose-800"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}
