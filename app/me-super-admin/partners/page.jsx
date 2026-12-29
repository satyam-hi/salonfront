"use client";

import { useEffect, useState, useCallback } from "react";
import { API_BASE, formatINR, getAdminCookie, extractYouTubeId } from "@/lib/api";
import StatusBadge from "@/app/component/salon/StatusBadge";
import ConfirmModal from "@/app/component/salon/ConfirmModal";
import ToastContainer, { useToasts } from "@/app/component/salon/ToastContainer";

const MAX_VIDEOS = 5;

export default function AdminPartnersPage() {
  const { toasts, addToast, removeToast } = useToasts();
  const [adminCode, setAdminCode] = useState("");
  const [partners, setPartners] = useState([]);
  const [filters, setFilters] = useState({ search: "", partnerType: "", approvalStatus: "" });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  // YouTube Video Manager Modal state
  const [videoPartner, setVideoPartner] = useState(null);
  const [videos, setVideos] = useState([]);
  const [videoForm, setVideoForm] = useState({ url: "", title: "", description: "" });
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [deleteVideoTarget, setDeleteVideoTarget] = useState(null);

  const load = useCallback(async (code, f) => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (f.search) q.set("search", f.search);
      if (f.partnerType) q.set("partnerType", f.partnerType);
      if (f.approvalStatus) q.set("approvalStatus", f.approvalStatus);
      const res = await fetch(`${API_BASE}/api/super-admin/partners?${q.toString()}`, {
        headers: { Authorization: code },
      });
      const data = await res.json();
      if (data.success) setPartners(data.partners || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getAdminCookie().then(({ admincode }) => {
      setAdminCode(admincode);
      if (admincode) load(admincode, filters);
    });
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateApproval = async (sprovid, approvalStatus) => {
    const res = await fetch(`${API_BASE}/api/super-admin/partners/${sprovid}/approval`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ approvalStatus }),
    });
    const data = await res.json();
    addToast(data.message || "Updated", data.success ? "success" : "error");
    if (data.success) load(adminCode, filters);
  };

  const toggleActive = async (p) => {
    const res = await fetch(`${API_BASE}/api/super-admin/partners/${p.sprovid}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: adminCode },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    const data = await res.json();
    addToast(data.message || "Updated", data.success ? "success" : "error");
    if (data.success) load(adminCode, filters);
  };

  const viewDetails = async (sprovid) => {
    const res = await fetch(`${API_BASE}/api/super-admin/partners/${sprovid}`, {
      headers: { Authorization: adminCode },
    });
    const data = await res.json();
    if (data.success) setSelected(data);
  };

  const openVideoManager = (partner) => {
    setVideoPartner(partner);
    setVideos(Array.isArray(partner.youtubeVideos) ? partner.youtubeVideos : []);
    setVideoForm({ url: "", title: "", description: "" });
    setEditingVideoId(null);
    setVideoError("");
  };

  const syncPartnerVideosLocally = (sprovid, nextVideos) => {
    setVideos(nextVideos);
    setPartners((prev) =>
      prev.map((p) => (p.sprovid === sprovid ? { ...p, youtubeVideos: nextVideos } : p))
    );
    if (selected?.partner?.sprovid === sprovid) {
      setSelected((prev) => ({
        ...prev,
        partner: { ...prev.partner, youtubeVideos: nextVideos },
      }));
    }
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    if (!videoPartner) return;
    setVideoError("");

    if (!editingVideoId && videos.length >= MAX_VIDEOS) {
      const text = `Maximum ${MAX_VIDEOS} YouTube videos allowed per partner. Delete an existing video to add a new one.`;
      setVideoError(text);
      addToast(text, "warning");
      return;
    }

    const ytId = extractYouTubeId(videoForm.url);
    if (!ytId) {
      setVideoError("Please enter a valid YouTube link (watch, youtu.be, Shorts, Embed, or Live).");
      return;
    }

    setVideoBusy(true);
    try {
      const isEdit = Boolean(editingVideoId);
      const url = isEdit
        ? `${API_BASE}/api/super-admin/partners/${videoPartner.sprovid}/videos/${editingVideoId}`
        : `${API_BASE}/api/super-admin/partners/${videoPartner.sprovid}/videos`;

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: adminCode,
        },
        body: JSON.stringify(videoForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setVideoError(data.message || "Failed to save video.");
        addToast(data.message || "Failed to save video.", "error");
        return;
      }

      syncPartnerVideosLocally(videoPartner.sprovid, data.youtubeVideos || []);
      setVideoForm({ url: "", title: "", description: "" });
      setEditingVideoId(null);
      addToast(data.message || "Video saved!", "success");
    } catch {
      setVideoError("Server error while saving video.");
    } finally {
      setVideoBusy(false);
    }
  };

  const handleDeleteVideo = async () => {
    if (!videoPartner || !deleteVideoTarget) return;
    setVideoBusy(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/super-admin/partners/${videoPartner.sprovid}/videos/${deleteVideoTarget.videoId}`,
        {
          method: "DELETE",
          headers: { Authorization: adminCode },
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        addToast(data.message || "Failed to delete video.", "error");
        return;
      }
      syncPartnerVideosLocally(videoPartner.sprovid, data.youtubeVideos || []);
      if (editingVideoId === deleteVideoTarget.videoId) {
        setEditingVideoId(null);
        setVideoForm({ url: "", title: "", description: "" });
      }
      setVideoError("");
      setDeleteVideoTarget(null);
      addToast(data.message || "Video removed.", "success");
    } finally {
      setVideoBusy(false);
    }
  };

  const previewYouTubeId = extractYouTubeId(videoForm.url);

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1617]">Partner Management</h1>
        <p className="text-sm text-stone-500">
          Approve registrations, manage salon & individual pros, showcase YouTube videos (max 5), and monitor rankings.
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => { e.preventDefault(); load(adminCode, filters); }}
        className="bg-white rounded-2xl border border-[#EDE4E0] p-4 flex flex-wrap gap-3 items-center"
      >
        <input
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          placeholder="Search name, salon, email..."
          className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm flex-1 min-w-[200px]"
        />
        <select
          value={filters.partnerType}
          onChange={(e) => { const nf = { ...filters, partnerType: e.target.value }; setFilters(nf); load(adminCode, nf); }}
          className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
        >
          <option value="">All Types</option>
          <option value="individual">Individual Pros</option>
          <option value="salon">Salon Owners</option>
        </select>
        <select
          value={filters.approvalStatus}
          onChange={(e) => { const nf = { ...filters, approvalStatus: e.target.value }; setFilters(nf); load(adminCode, nf); }}
          className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
        >
          <option value="">All Approvals</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#1E1617] text-white text-sm font-semibold cursor-pointer">
          Filter
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-[#EDE4E0] overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-stone-50 text-xs text-stone-500 uppercase">
            <tr>
              <th className="p-4">Partner</th>
              <th className="p-4">Location</th>
              <th className="p-4">Rank & Rating</th>
              <th className="p-4">Sales / Videos</th>
              <th className="p-4">Approval</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">Loading...</td></tr>
            ) : partners.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-stone-400">No partners found.</td></tr>
            ) : (
              partners.map((p) => {
                const videoCount = Array.isArray(p.youtubeVideos) ? p.youtubeVideos.length : 0;
                return (
                  <tr key={p.sprovid}>
                    <td className="p-4">
                      <div className="font-bold text-[#1E1617]">{p.salonName || p.name}</div>
                      <div className="text-xs text-stone-500">
                        {p.partnerType === "salon" ? "🏬 Salon" : "👤 Individual"} • {p.email}
                      </div>
                    </td>
                    <td className="p-4 text-xs text-stone-600">
                      {[p.localAreaName, p.cityName].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="p-4 text-xs">
                      <div className="font-bold text-[#B84A62]">🏆 {p.rankingPoints || 0} pts</div>
                      <div className="text-stone-500">★ {p.averageRating || 0} ({p.totalReviews || 0})</div>
                    </td>
                    <td className="p-4 text-xs space-y-1">
                      <div className="font-bold">{formatINR(p.totalCompletedSales || 0)}</div>
                      {p.commissionDueAmount > 0 && (
                        <div className="text-rose-600 font-semibold">Due: {formatINR(p.commissionDueAmount)}</div>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-semibold">
                        ▶ {videoCount}/{MAX_VIDEOS} videos
                      </span>
                    </td>
                    <td className="p-4 space-y-1">
                      <StatusBadge status={p.approvalStatus} />
                      <div className="text-[11px] text-stone-500">
                        {p.isActive ? (p.isOnline ? "● Online" : "Offline") : "Deactivated"}
                      </div>
                    </td>
                    <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => openVideoManager(p)}
                        className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                      >
                        🎬 Videos
                      </button>
                      {p.approvalStatus !== "approved" && (
                        <button onClick={() => updateApproval(p.sprovid, "approved")} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                          Approve
                        </button>
                      )}
                      {p.approvalStatus === "pending" && (
                        <button onClick={() => updateApproval(p.sprovid, "rejected")} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">
                          Reject
                        </button>
                      )}
                      <button onClick={() => toggleActive(p)} className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer">
                        {p.isActive ? "Disable" : "Enable"}
                      </button>
                      <button onClick={() => viewDetails(p.sprovid)} className="px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-semibold cursor-pointer">
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* DETAILS MODAL */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="text-xl font-bold">{selected.partner.salonName || selected.partner.name}</h3>
                <p className="text-xs text-stone-500">{selected.partner.email} • {selected.partner.mobile} • {selected.partner.sprovid}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-2xl text-stone-400 cursor-pointer">×</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Sales:</strong> {formatINR(selected.partner.totalCompletedSales)}</div>
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Comm Paid:</strong> {formatINR(selected.partner.totalCommissionPaid)}</div>
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Points:</strong> {selected.partner.rankingPoints} pts</div>
              <div className="p-3 rounded-xl bg-stone-50 border"><strong>Videos:</strong> {(selected.partner.youtubeVideos || []).length}/{MAX_VIDEOS}</div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => openVideoManager(selected.partner)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                🎬 Manage YouTube Showcase ({(selected.partner.youtubeVideos || []).length}/{MAX_VIDEOS})
              </button>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-2">Services ({selected.services.length})</h4>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {selected.services.map((s) => (
                  <div key={s.sserviceid} className="p-2.5 rounded-lg bg-[#FAF7F5] border flex justify-between">
                    <span>{s.name} ({s.durationMinutes}m)</span>
                    <strong>{formatINR(s.partnerPrice)}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-2">Commission Payments ({selected.commissionPayments.length})</h4>
              {selected.commissionPayments.length === 0 ? (
                <p className="text-xs text-stone-400">No commission invoices.</p>
              ) : (
                <div className="space-y-1.5 text-xs">
                  {selected.commissionPayments.map((cp) => (
                    <div key={cp.paymentId} className="p-2.5 rounded-lg border flex justify-between items-center">
                      <span>{cp.paymentId} — {formatINR(cp.amountDue)} ({cp.commissionRate}%)</span>
                      <StatusBadge status={cp.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MANAGE YOUTUBE VIDEOS MODAL */}
      {videoPartner && (
        <div
          className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !videoBusy && setVideoPartner(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#EDE4E0] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-[#1E1617]">
                    YouTube Video Showcase
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      videos.length >= MAX_VIDEOS
                        ? "bg-amber-50 text-amber-800 border-amber-300"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    {videos.length} / {MAX_VIDEOS} Videos
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Partner: <strong>{videoPartner.salonName || videoPartner.name}</strong> • Videos appear embedded on their service page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVideoPartner(null)}
                className="text-2xl text-stone-400 hover:text-stone-700 cursor-pointer leading-none"
              >
                ×
              </button>
            </div>

            {/* Limit Warning Banner */}
            {!editingVideoId && videos.length >= MAX_VIDEOS && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
                ⚠️ Maximum {MAX_VIDEOS} YouTube videos allowed per partner. Delete an existing video before adding a new one.
              </div>
            )}

            {/* Add / Edit Form */}
            <form onSubmit={handleSaveVideo} className="bg-[#FAF7F5] rounded-2xl border border-[#EDE4E0] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#1E1617]">
                  {editingVideoId ? "Edit YouTube Video" : "Add YouTube Video Link"}
                </h3>
                {editingVideoId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVideoId(null);
                      setVideoForm({ url: "", title: "", description: "" });
                      setVideoError("");
                    }}
                    className="text-xs font-semibold text-stone-500 hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  YouTube URL *
                </label>
                <input
                  type="text"
                  required
                  value={videoForm.url}
                  onChange={(e) => {
                    setVideoForm({ ...videoForm, url: e.target.value });
                    if (videoError) setVideoError("");
                  }}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/... or Shorts"
                  disabled={!editingVideoId && videos.length >= MAX_VIDEOS}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm outline-none focus:border-[#B84A62] disabled:opacity-60"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Title (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={videoForm.title}
                    onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                    placeholder="e.g., Bridal Makeup Transformation"
                    disabled={!editingVideoId && videos.length >= MAX_VIDEOS}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm outline-none focus:border-[#B84A62] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Short Description (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={videoForm.description}
                    onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                    placeholder="e.g., HD bridal glam completed in 90 mins"
                    disabled={!editingVideoId && videos.length >= MAX_VIDEOS}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm outline-none focus:border-[#B84A62] disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Live Thumbnail Preview when URL is valid */}
              {previewYouTubeId && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-emerald-200">
                  <img
                    src={`https://img.youtube.com/vi/${previewYouTubeId}/hqdefault.jpg`}
                    alt="Preview"
                    className="w-24 aspect-video object-cover rounded-lg shrink-0"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-emerald-700">✓ Valid YouTube video detected</div>
                    <div className="text-stone-500 font-mono">ID: {previewYouTubeId}</div>
                  </div>
                </div>
              )}

              {videoError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                  {videoError}
                </p>
              )}

              <button
                type="submit"
                disabled={videoBusy || (!editingVideoId && videos.length >= MAX_VIDEOS)}
                className="px-5 py-2.5 rounded-xl bg-[#B84A62] hover:bg-[#9D3B51] text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {videoBusy
                  ? "Saving..."
                  : editingVideoId
                  ? "Save Video Changes"
                  : "+ Add Video"}
              </button>
            </form>

            {/* Saved Videos List */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-[#1E1617]">
                Added Videos ({videos.length})
              </h3>
              {videos.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-stone-200 text-stone-400 text-sm">
                  No YouTube videos added yet for this partner.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {videos.map((v, idx) => (
                    <div
                      key={v.videoId}
                      className="rounded-2xl border border-[#EDE4E0] overflow-hidden bg-white flex flex-col"
                    >
                      <div className="relative aspect-video bg-stone-200">
                        <img
                          src={`https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`}
                          alt={v.title || `Video ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="p-3 flex flex-col flex-1 gap-2">
                        <div>
                          <div className="font-bold text-sm text-[#1E1617] line-clamp-1">
                            {v.title || `Showcase Video ${idx + 1}`}
                          </div>
                          {v.description && (
                            <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                              {v.description}
                            </p>
                          )}
                          <a
                            href={v.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-blue-600 hover:underline break-all mt-1 inline-block"
                          >
                            {v.url}
                          </a>
                        </div>
                        <div className="flex gap-2 mt-auto pt-2 border-t border-stone-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideoId(v.videoId);
                              setVideoForm({
                                url: v.url || "",
                                title: v.title || "",
                                description: v.description || "",
                              });
                              setVideoError("");
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteVideoTarget(v)}
                            className="flex-1 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Video Confirmation */}
      <ConfirmModal
        open={Boolean(deleteVideoTarget)}
        title="Delete YouTube Video"
        description={`Remove "${deleteVideoTarget?.title || "this video"}" from ${videoPartner?.salonName || videoPartner?.name}'s showcase?`}
        confirmLabel="Delete Video"
        variant="danger"
        loading={videoBusy}
        onConfirm={handleDeleteVideo}
        onClose={() => !videoBusy && setDeleteVideoTarget(null)}
      />
    </div>
  );
}
