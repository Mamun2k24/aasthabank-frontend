import React, { useEffect, useState, useRef } from "react";
import { toast } from "react-toastify";
import { Megaphone } from "lucide-react";
import AnnouncementBar from "../AnnouncementBar/AnnouncementBar";
import {
  ANNOUNCEMENT_SPEED_MIN,
  ANNOUNCEMENT_SPEED_MAX,
  ANNOUNCEMENT_SPEED_PRESETS,
  normalizeAnnouncementSpeed,
  announcementDuration,
} from "../AnnouncementBar/announcementSpeed";
import useGeneralSettings, { useLogoSource } from "../../hooks/useGeneralSettings";

const LOGOS = [
  { type: "header", field: "headerLogoUrl", label: "Website Header Logo" },
  { type: "footer", field: "footerLogoUrl", label: "Website Footer Logo" },
  { type: "dashboard", field: "dashboardLogoUrl", label: "Dashboard Header Logo" },
  { type: "favicon", field: "faviconUrl", label: "Website Favicon" },
];

const textForm = (data = {}) => ({
  announcementEnabled: data.announcementEnabled === true,
  announcementText: data.announcementText || "",
  announcementSpeed: normalizeAnnouncementSpeed(data.announcementSpeed),
  phone: data.phone || "",
  email: data.email || "",
  address: data.address || "",
  description: data.description || "",
  openTime: data.openTime || "",
  facebookUrl: data.facebookUrl || "",
  instagramUrl: data.instagramUrl || "",
  whatsappUrl: data.whatsappUrl || "",
  youtubeUrl: data.youtubeUrl || "",
});

const ALLOWED_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif", "image/avif",
];

function LogoSlot({ type, label, url, busy, actionPending, onUpload, onDelete }) {
  const fileInputRef = useRef(null);
  const { src: preview, onError: onPreviewError } = useLogoSource(url);
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <div className="border border-dashed border-slate-200 rounded-xl p-3 flex flex-wrap gap-3 items-center bg-slate-50/50">
        <div className={`w-28 h-14 flex items-center justify-center rounded-lg p-2 ${type === "footer" ? "bg-[#0B1341]" : "bg-white"}`}>
          {preview ? (
            <img src={preview} onError={onPreviewError} alt={label} className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-slate-400 text-[11px] text-center">{url ? "Preview unavailable" : "No logo uploaded"}</span>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={type === "favicon" ? "image/png" : ALLOWED_TYPES.join(",")}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onUpload(type, file);
          }}
          className="hidden"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 bg-white border border-slate-200 text-indigo-600 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            {actionPending ? "Please wait..." : url ? (type === "favicon" ? "Replace Favicon" : "Replace Logo") : (type === "favicon" ? "Upload Favicon" : "Upload Logo")}
          </button>
          {url && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(type)}
              className="px-3 py-1.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg text-sm font-medium hover:bg-rose-100 disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>
      {type === "favicon" && (
        <p className="text-[11px] text-slate-400">Recommended: square PNG, 32×32 or 48×48 px.</p>
      )}
    </div>
  );
}

export default function GeneralSetting() {
  const {
    data, isLoading, isError, refetch, updateGeneralSettings, uploadLogo, deleteLogo,
  } = useGeneralSettings();

  const [form, setForm] = useState(() => textForm());
  const dirty = useRef(false);
  const busy = updateGeneralSettings.isPending ||
    uploadLogo.isPending || deleteLogo.isPending;

  useEffect(() => {
    // Refetching a logo should not clear unsaved contact/social edits.
    if (data && !dirty.current) setForm(textForm(data));
  }, [data]);

  const onChange = (e) => {
    dirty.current = true;
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const setAnnouncementSpeed = (value) => {
    dirty.current = true;
    setForm((previous) => ({ ...previous, announcementSpeed: normalizeAnnouncementSpeed(value) }));
  };

  const onLogoUpload = (type, file) => {
    if (type === "favicon" && file.type !== "image/png") {
      toast.error("Please select a PNG favicon.");
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Please select JPG, PNG, WebP, GIF or AVIF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Logo must be 5 MB or smaller.");
      return;
    }
    uploadLogo.mutate({ type, file }, {
      onSuccess: () => toast.success(type === "favicon" ? "Favicon uploaded successfully" : "Logo uploaded successfully"),
      onError: (err) => toast.error(err?.response?.data?.message || err.message || "Logo upload failed"),
    });
  };

  const onLogoDelete = (type) => {
    if (!window.confirm(type === "favicon" ? "Remove the website favicon?" : "Remove this logo?")) return;
    deleteLogo.mutate(type, {
      onSuccess: () => toast.success(type === "favicon" ? "Favicon removed" : "Logo removed"),
      onError: (err) => toast.error(err?.response?.data?.message || err.message || "Failed to remove logo"),
    });
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (form.announcementEnabled && !form.announcementText.trim()) {
      toast.error("Enter an announcement before enabling the bar.");
      return;
    }
    updateGeneralSettings.mutate(form, {
      onSuccess: (res) => {
        dirty.current = false;
        setForm(textForm(res?.data || form));
        toast.success(res?.message || "Settings updated successfully");
      },
      onError: (err) => toast.error(err?.response?.data?.message || "Update failed"),
    });
  };

  const resetForm = () => {
    dirty.current = false;
    setForm(textForm(data));
    toast.info("Reset done");
  };

  if (isError && !data) {
    return (
      <div className="p-6 bg-white rounded-2xl border border-slate-100 space-y-3">
        <p className="text-sm text-rose-600">Unable to load general settings.</p>
        <button type="button" onClick={() => refetch()} className="text-indigo-600 font-medium">
          Try again
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto p-6 bg-white rounded-2xl border border-slate-100 shadow-sm animate-pulse space-y-6">
        <div className="h-12 bg-slate-200 rounded-xl w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-slate-100 rounded-2xl" />
          <div className="h-64 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 lg:px-1 mt-2.5 space-y-6">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            {/* Settings Icon */}
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">General Settings</h1>
            <p className="text-sm text-slate-500">Manage your website branding, contact information and social media links.</p>
          </div>
        </div>
        <div className="self-start sm:self-center flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full font-medium text-xs border border-emerald-100">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Ready
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        
        {/* Two Columns Grid: Branding & Contact Info */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Section: Branding */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
              <span className="text-indigo-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 002-2H4a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              </span>
              <div>
                <h3 className="font-bold text-slate-800">Branding</h3>
                <p className="text-xs text-slate-400">Manage the website logos and favicon independently.</p>
              </div>
            </div>

            <div className="space-y-4">
              {LOGOS.map(({ type, field, label }) => (
                <LogoSlot
                  key={type}
                  type={type}
                  label={label}
                  url={data?.[field] || (type === "header" ? data?.logoUrl : "")}
                  busy={busy}
                  actionPending={
                    (uploadLogo.isPending && uploadLogo.variables?.type === type) ||
                    (deleteLogo.isPending && deleteLogo.variables === type)
                  }
                  onUpload={onLogoUpload}
                  onDelete={onLogoDelete}
                />
              ))}
              <p className="text-[11px] text-slate-400">Logos: JPG, PNG, WebP, GIF, AVIF. Favicon: PNG only. Max 5 MB. Changes save immediately.</p>
            </div>
          </div>

          {/* Section: Contact Information & Open Time */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
              <span className="text-indigo-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
              </span>
              <div>
                <h3 className="font-bold text-slate-800">Contact Information</h3>
                <p className="text-xs text-slate-400">Update your contact details.</p>
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Phone</label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                </span>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none text-slate-700 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                  placeholder="017xxxxxxxx"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Email</label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                </span>
                <input
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none text-slate-700 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                  placeholder="support@aasthabank.com"
                />
              </div>
            </div>

            {/* Open Time */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Open Time</label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </span>
                <input
                  name="openTime"
                  value={form.openTime}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none text-slate-700 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition"
                  placeholder="Sat - Thu : 9 AM - 10 PM"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section: Website Announcement */}
        <section className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-50">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">Website Announcement</h3>
                <p className="text-xs text-slate-500">Manage the scrolling message above the website header.</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className={`text-xs font-semibold ${form.announcementEnabled ? "text-emerald-700" : "text-slate-500"}`}>
                {form.announcementEnabled ? "On" : "Off"}
              </span>
              <button type="button" role="switch"
                aria-label="Enable website announcement"
                aria-checked={form.announcementEnabled}
                disabled={busy}
                onClick={() => {
                  dirty.current = true;
                  setForm((previous) => ({ ...previous, announcementEnabled: !previous.announcementEnabled }));
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 ${form.announcementEnabled ? "bg-emerald-500" : "bg-slate-300"}`}>
                <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${form.announcementEnabled ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between gap-2">
              <label htmlFor="announcement-text" className="text-sm font-semibold text-slate-700">Announcement text</label>
              <span className="text-xs text-slate-400">{form.announcementText.length}/300</span>
            </div>
            <textarea
              id="announcement-text"
              name="announcementText"
              value={form.announcementText}
              onChange={onChange}
              maxLength={300}
              rows={3}
              disabled={busy}
              placeholder="Write an offer, delivery update or notice in Bangla or English..."
              className="w-full resize-y px-4 py-3 border border-slate-200 rounded-xl outline-none text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="announcement-speed" className="text-sm font-semibold text-slate-700">Scroll speed</label>
              <span className="rounded-md bg-white border border-slate-200 px-2 py-1 text-xs font-bold text-indigo-700">
                {form.announcementSpeed} px/sec
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ANNOUNCEMENT_SPEED_PRESETS.map(({ label, value }) => (
                <button key={value} type="button"
                  aria-pressed={form.announcementSpeed === value}
                  disabled={busy}
                  onClick={() => setAnnouncementSpeed(value)}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${form.announcementSpeed === value ? "bg-indigo-50 border-indigo-400 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:border-indigo-300"}`}>
                  {label}
                </button>
              ))}
            </div>
            <input id="announcement-speed" type="range"
              min={ANNOUNCEMENT_SPEED_MIN} max={ANNOUNCEMENT_SPEED_MAX} step={1}
              value={form.announcementSpeed}
              disabled={busy}
              onChange={(event) => setAnnouncementSpeed(Number(event.target.value))}
              className="w-full accent-indigo-600"
              aria-valuetext={`${form.announcementSpeed} pixels per second`}
            />
            <div className="flex justify-between text-xs text-slate-500">
              <span>Slower · 20</span><span>Faster · 100</span>
            </div>
            <p className="text-xs text-slate-500">
              At this speed, text travels 1,000 px in about {announcementDuration(1000, form.announcementSpeed).toFixed(1)} seconds.
              Full repeating-loop time depends on the message and screen width.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">Live scrolling preview</p>
            {form.announcementEnabled && form.announcementText.trim() ? (
              <div className="rounded-lg overflow-hidden min-w-0">
                <AnnouncementBar enabled={true} text={form.announcementText} speed={form.announcementSpeed} />
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                {form.announcementEnabled ? "Enter a message to preview." : "The announcement bar is hidden."}
              </div>
            )}
          </div>
          <p className="text-xs text-slate-500">Click Save Changes to publish the message and speed. Turning the bar off retains both settings.</p>
        </section>

        {/* Section: Address */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
            <span className="text-indigo-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </span>
            <div>
              <h3 className="font-bold text-slate-800">Address</h3>
              <p className="text-xs text-slate-400">Your store or office address.</p>
            </div>
          </div>
          <textarea
            name="address"
            value={form.address}
            onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
            rows={3}
            className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none text-slate-700 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition resize-none"
            placeholder="Dhaka, Bangladesh"
          />
        </div>

        {/* Section: Website Description */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
            <span className="text-indigo-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            </span>
            <div>
              <h3 className="font-bold text-slate-800">Website Description</h3>
              <p className="text-xs text-slate-400">Short description about your website.</p>
            </div>
          </div>
          <textarea
            name="description"
            value={form.description}
            onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
            rows={3}
            className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none text-slate-700 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition resize-none"
            placeholder="Tell something about your website..."
          />
        </div>

        {/* Section: Social Media Links */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
            <span className="text-indigo-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/></svg>
            </span>
            <div>
              <h3 className="font-bold text-slate-800">Social Media Links</h3>
              <p className="text-xs text-slate-400">Add your social media profile links.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Facebook */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 flex items-center justify-center bg-[#1877F2]/10 text-[#1877F2] rounded-full shrink-0">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/></svg>
              </div>
              <div className="w-full relative border border-slate-200 rounded-xl px-4 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition">
                <span className="absolute -top-2.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500">Facebook</span>
                <input
                  name="facebookUrl"
                  value={form.facebookUrl}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full bg-transparent outline-none text-slate-700 text-sm py-1"
                  placeholder="https://facebook.com/yourbrand"
                />
              </div>
            </div>

            {/* Instagram */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 flex items-center justify-center bg-[#E4405F]/10 text-[#E4405F] rounded-full shrink-0">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
              </div>
              <div className="w-full relative border border-slate-200 rounded-xl px-4 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition">
                <span className="absolute -top-2.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500">Instagram</span>
                <input
                  name="instagramUrl"
                  value={form.instagramUrl}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full bg-transparent outline-none text-slate-700 text-sm py-1"
                  placeholder="https://instagram.com/yourbrand"
                />
              </div>
            </div>

            {/* WhatsApp */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 flex items-center justify-center bg-[#25D366]/10 text-[#25D366] rounded-full shrink-0">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.703 1.458h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              </div>
              <div className="w-full relative border border-slate-200 rounded-xl px-4 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition">
                <span className="absolute -top-2.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500">WhatsApp</span>
                <input
                  name="whatsappUrl"
                  value={form.whatsappUrl}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full bg-transparent outline-none text-slate-700 text-sm py-1"
                  placeholder="https://wa.me/8801xxxxxxxxx"
                />
              </div>
            </div>

            {/* YouTube */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 flex items-center justify-center bg-[#FF0000]/10 text-[#FF0000] rounded-full shrink-0">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11c1.871.507 9.388.507 9.388.507s7.518 0 9.388-.507a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </div>
              <div className="w-full relative border border-slate-200 rounded-xl px-4 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition">
                <span className="absolute -top-2.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500">YouTube</span>
                <input
                  name="youtubeUrl"
                  value={form.youtubeUrl}
                  onChange={onChange}
                  disabled={updateGeneralSettings.isPending}
                  className="w-full bg-transparent outline-none text-slate-700 text-sm py-1"
                  placeholder="https://youtube.com/@yourbrand"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 disabled:opacity-60 shadow-sm shadow-indigo-600/10 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
            {updateGeneralSettings.isPending ? "Saving Changes..." : "Save Changes"}
          </button>

          <button
            type="button"
            onClick={resetForm}
            disabled={busy}
            className="flex items-center gap-2 px-6 py-2.5 border border-slate-200 text-slate-700 rounded-xl font-bold text-sm bg-white hover:bg-slate-50 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.212 9H18"/></svg>
            Reset
          </button>
        </div>

      </form>
    </div>
  );
}
