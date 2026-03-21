import { useState, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/store/auth-context";
import {
  ArrowLeft, Send, Megaphone, Users, Shield, Radio,
  CheckSquare, Clock, Eye, MousePointer, AlertTriangle,
  ChevronDown, Loader2, Wifi, Battery, Signal,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface BroadcastRecord {
  id: string;
  headline: string;
  body: string;
  audience: string;
  deliveryMethods: string;
  status: string;
  recipientCount: number;
  readCount: number;
  clickCount: number;
  sentAt: string;
}

const AUDIENCE_OPTIONS = [
  { value: "all", label: "All Users", icon: <Users size={15} /> },
  { value: "vehicle_owners", label: "Vehicle Owners Only", icon: <Shield size={15} /> },
  { value: "admin_staff", label: "Admin Staff Only", icon: <Radio size={15} /> },
];

const AUDIENCE_LABELS: Record<string, string> = {
  all: "All Users",
  vehicle_owners: "Vehicle Owners",
  admin_staff: "Admin Staff",
};

function readRate(b: BroadcastRecord) {
  if (!b.recipientCount) return "—";
  const r = (b.readCount / b.recipientCount) * 100;
  return `${r.toFixed(0)}%`;
}
function engagementRate(b: BroadcastRecord) {
  if (!b.readCount) return "—";
  const e = (b.clickCount / b.readCount) * 100;
  return `${e.toFixed(0)}%`;
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

/* ── Phone Mockup ─────────────────────────────────────────────────────────── */
function PhoneMockup({ headline, body }: { headline: string; body: string }) {
  return (
    <div className="flex flex-col items-center">
      <p className="text-slate-500 text-xs uppercase tracking-widest mb-4 font-medium">Live Preview</p>

      {/* Phone frame */}
      <div
        className="relative rounded-[44px] overflow-hidden shadow-[0_0_60px_rgba(99,102,241,0.25),0_0_120px_rgba(99,102,241,0.08)]"
        style={{
          width: 280,
          height: 580,
          background: "linear-gradient(160deg, #1e293b 0%, #0f172a 100%)",
          border: "2px solid rgba(99,102,241,0.3)",
        }}
      >
        {/* Dynamic island */}
        <div className="flex justify-center pt-4">
          <div
            className="rounded-full"
            style={{ width: 120, height: 34, background: "#000" }}
          />
        </div>

        {/* Status bar */}
        <div className="flex items-center justify-between px-7 mt-2">
          <span className="text-white text-xs font-semibold">9:41</span>
          <div className="flex items-center gap-1">
            <Signal size={12} className="text-white" />
            <Wifi size={12} className="text-white" />
            <Battery size={12} className="text-white" />
          </div>
        </div>

        {/* Lock screen wallpaper gradient */}
        <div
          className="absolute inset-0 -z-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 80%, rgba(79,70,229,0.18) 0%, transparent 70%)",
          }}
        />

        {/* Notification card */}
        <div
          className="mx-4 mt-5 rounded-2xl p-4 z-10 relative"
          style={{
            background: "rgba(30,41,59,0.85)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(99,102,241,0.3)",
          }}
        >
          <div className="flex items-start gap-3">
            {/* App icon */}
            <div
              className="rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                width: 40, height: 40,
                background: "linear-gradient(135deg, #4f46e5, #6366f1)",
              }}
            >
              <Shield size={20} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-white text-xs font-bold tracking-wide">ROKNE</span>
                <span className="text-slate-400 text-[10px]">now</span>
              </div>
              <p className="text-white text-xs font-semibold leading-snug mb-1 line-clamp-1">
                {headline || "Headline will appear here…"}
              </p>
              <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-3">
                {body || "Your message body will appear here as you type it in the composer on the left."}
              </p>
            </div>
          </div>
        </div>

        {/* In-App banner preview */}
        <div
          className="mx-4 mt-3 rounded-2xl z-10 relative overflow-hidden"
          style={{
            background: "rgba(79,70,229,0.15)",
            border: "1px solid rgba(79,70,229,0.4)",
          }}
        >
          <div className="px-4 py-2">
            <div className="flex items-center gap-2 mb-1">
              <Megaphone size={12} className="text-indigo-400" />
              <span className="text-indigo-400 text-[10px] uppercase tracking-widest font-bold">In-App Banner</span>
            </div>
            <p className="text-white text-xs font-medium line-clamp-1">
              {headline || "Banner headline…"}
            </p>
            <p className="text-slate-400 text-[10px] mt-0.5 line-clamp-2">
              {body || "Banner body text…"}
            </p>
          </div>
          <div
            className="absolute bottom-0 left-0 right-0 h-0.5"
            style={{ background: "linear-gradient(90deg, transparent, #4f46e5, transparent)" }}
          />
        </div>

        {/* Home indicator */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center">
          <div className="rounded-full" style={{ width: 130, height: 5, background: "rgba(255,255,255,0.3)" }} />
        </div>
      </div>

      {/* Glow below phone */}
      <div
        className="mt-4 rounded-full"
        style={{
          width: 160, height: 8,
          background: "rgba(99,102,241,0.3)",
          filter: "blur(12px)",
        }}
      />
    </div>
  );
}

/* ── Main Component ────────────────────────────────────────────────────────── */
export function Broadcast() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [deliverySms, setDeliverySms] = useState(false);
  const [deliveryInApp, setDeliveryInApp] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [sent, setSent] = useState<{ id: string; recipientCount: number } | null>(null);

  const audienceRef = useRef<HTMLDivElement>(null);

  const { data: history = [] } = useQuery<BroadcastRecord[]>({
    queryKey: ["broadcasts"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/broadcasts`, { credentials: "include" });
      if (!r.ok) throw new Error("fetch failed");
      return r.json();
    },
    refetchInterval: 15_000,
  });

  const { data: userCount } = useQuery<{ total: number }>({
    queryKey: ["user-count"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/health`, { credentials: "include" });
      if (!r.ok) return { total: 0 };
      const d = await r.json();
      return { total: d.activeSessions ?? 0 };
    },
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      const deliveryMethods = [
        ...(deliveryInApp ? ["in_app"] : []),
        ...(deliverySms ? ["sms"] : []),
      ];
      const r = await fetch(`${BASE}/api/admin/broadcasts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ headline, body, audience, deliveryMethods }),
      });
      if (!r.ok) {
        const e = await r.json();
        throw new Error(e.error ?? "send failed");
      }
      return r.json() as Promise<{ id: string; recipientCount: number }>;
    },
    onSuccess: (data) => {
      setSent(data);
      setHeadline("");
      setBody("");
      setConfirmed(false);
      qc.invalidateQueries({ queryKey: ["broadcasts"] });
    },
  });

  const canSend =
    headline.trim().length > 0 &&
    body.trim().length > 0 &&
    (deliveryInApp || deliverySms) &&
    confirmed &&
    !sendMutation.isPending;

  const displayCount = userCount?.total ?? "—";

  return (
    <div
      className="min-h-screen pb-10"
      style={{ background: "#0f172a" }}
    >
      {/* Top bar */}
      <div
        className="flex items-center gap-3 px-6 py-4 sticky top-0 z-40"
        style={{
          background: "rgba(15,23,42,0.9)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(51,65,85,0.6)",
        }}
      >
        <button
          onClick={() => navigate("/admin")}
          className="rounded-xl p-2 text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-2.5">
          <div
            className="rounded-xl p-2"
            style={{ background: "rgba(79,70,229,0.2)", border: "1px solid rgba(99,102,241,0.3)" }}
          >
            <Megaphone size={18} className="text-indigo-400" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-none">Global Broadcast</p>
            <p className="text-slate-500 text-xs mt-0.5">Announcement & Notification Center</p>
          </div>
        </div>

        {sent && (
          <div
            className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-emerald-300"
            style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)" }}
          >
            <CheckSquare size={14} />
            Broadcast sent to {sent.recipientCount} users
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        {/* Two-column composer + preview */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* ── Composer ─────────────────────────────────────────── */}
          <div className="lg:col-span-3 space-y-4">
            <div
              className="rounded-3xl p-8"
              style={{
                background: "rgba(30,41,59,0.4)",
                border: "1px solid rgba(51,65,85,0.5)",
              }}
            >
              <div className="flex items-center gap-3 mb-7">
                <Radio size={18} className="text-indigo-400" />
                <h2 className="text-white font-semibold text-lg">Compose Announcement</h2>
              </div>

              {/* Headline */}
              <div className="mb-5">
                <label className="block text-slate-400 text-xs uppercase tracking-widest font-medium mb-2">
                  Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={e => setHeadline(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Important Update regarding SOS features"
                  className="w-full rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm outline-none transition-all focus:ring-2 focus:ring-indigo-500/50"
                  style={{
                    background: "rgba(15,23,42,0.6)",
                    border: "1px solid rgba(51,65,85,0.7)",
                  }}
                />
                <p className="text-right text-slate-600 text-xs mt-1">{headline.length}/120</p>
              </div>

              {/* Body */}
              <div className="mb-5">
                <label className="block text-slate-400 text-xs uppercase tracking-widest font-medium mb-2">
                  Message Body
                </label>
                <textarea
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  maxLength={500}
                  rows={5}
                  placeholder="Write the full message here. Be clear, concise, and actionable."
                  className="w-full rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm outline-none resize-none transition-all focus:ring-2 focus:ring-indigo-500/50"
                  style={{
                    background: "rgba(15,23,42,0.6)",
                    border: "1px solid rgba(51,65,85,0.7)",
                  }}
                />
                <p className="text-right text-slate-600 text-xs mt-1">{body.length}/500</p>
              </div>

              {/* Audience */}
              <div className="mb-5">
                <label className="block text-slate-400 text-xs uppercase tracking-widest font-medium mb-2">
                  Target Audience
                </label>
                <div className="relative" ref={audienceRef}>
                  <button
                    type="button"
                    onClick={() => setAudienceOpen(v => !v)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm text-white transition-all"
                    style={{
                      background: "rgba(15,23,42,0.6)",
                      border: "1px solid rgba(51,65,85,0.7)",
                    }}
                  >
                    <span className="flex items-center gap-2 text-slate-300">
                      {AUDIENCE_OPTIONS.find(o => o.value === audience)?.icon}
                      {AUDIENCE_OPTIONS.find(o => o.value === audience)?.label}
                    </span>
                    <ChevronDown size={16} className={`text-slate-400 transition-transform ${audienceOpen ? "rotate-180" : ""}`} />
                  </button>
                  {audienceOpen && (
                    <div
                      className="absolute top-full left-0 right-0 mt-1 rounded-xl overflow-hidden z-50"
                      style={{
                        background: "#1e293b",
                        border: "1px solid rgba(51,65,85,0.8)",
                        boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
                      }}
                    >
                      {AUDIENCE_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => { setAudience(opt.value); setAudienceOpen(false); }}
                          className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-slate-300 hover:bg-indigo-500/10 hover:text-white transition-colors"
                        >
                          {opt.icon}
                          {opt.label}
                          {audience === opt.value && (
                            <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Delivery method */}
              <div className="mb-7">
                <label className="block text-slate-400 text-xs uppercase tracking-widest font-medium mb-3">
                  Delivery Method
                </label>
                <div className="space-y-2.5">
                  {[
                    {
                      id: "in_app",
                      label: "In-App Dashboard Banner",
                      desc: "Shown as a sticky banner on every user's dashboard",
                      checked: deliveryInApp,
                      set: setDeliveryInApp,
                    },
                    {
                      id: "sms",
                      label: "SMS Broadcast",
                      desc: "Sends via Twilio to registered phone numbers",
                      checked: deliverySms,
                      set: setDeliverySms,
                    },
                  ].map(m => (
                    <label
                      key={m.id}
                      className="flex items-start gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all"
                      style={{
                        background: m.checked ? "rgba(79,70,229,0.12)" : "rgba(15,23,42,0.4)",
                        border: `1px solid ${m.checked ? "rgba(99,102,241,0.4)" : "rgba(51,65,85,0.5)"}`,
                      }}
                    >
                      <div className="relative mt-0.5 flex-shrink-0">
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={m.checked}
                          onChange={e => m.set(e.target.checked)}
                        />
                        <div
                          className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                          style={{
                            background: m.checked ? "#4f46e5" : "rgba(30,41,59,0.8)",
                            border: `1px solid ${m.checked ? "#4f46e5" : "rgba(71,85,105,0.8)"}`,
                          }}
                        >
                          {m.checked && <CheckSquare size={13} className="text-white" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium leading-snug">{m.label}</p>
                        <p className="text-slate-500 text-xs mt-0.5">{m.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div
                className="mb-6"
                style={{ height: 1, background: "linear-gradient(90deg, transparent, rgba(51,65,85,0.6), transparent)" }}
              />

              {/* Safety confirmation */}
              <label
                className="flex items-start gap-3 px-4 py-4 rounded-2xl cursor-pointer mb-5 transition-all"
                style={{
                  background: confirmed ? "rgba(245,158,11,0.08)" : "rgba(15,23,42,0.6)",
                  border: `1px solid ${confirmed ? "rgba(245,158,11,0.4)" : "rgba(71,85,105,0.5)"}`,
                }}
              >
                <div className="relative mt-0.5 flex-shrink-0">
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={confirmed}
                    onChange={e => setConfirmed(e.target.checked)}
                  />
                  <div
                    className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                    style={{
                      background: confirmed ? "#f59e0b" : "rgba(30,41,59,0.8)",
                      border: `1px solid ${confirmed ? "#f59e0b" : "rgba(71,85,105,0.8)"}`,
                    }}
                  >
                    {confirmed && <CheckSquare size={13} className="text-amber-900" />}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <AlertTriangle size={13} className="text-amber-400" />
                    <p className="text-amber-300 text-sm font-semibold">Authorization Required</p>
                  </div>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    I understand this broadcast will be sent to{" "}
                    <span className="text-amber-300 font-bold">{displayCount} users</span>{" "}
                    instantly and cannot be recalled. This action will be permanently logged.
                  </p>
                </div>
              </label>

              {/* Send button */}
              <button
                type="button"
                onClick={() => sendMutation.mutate()}
                disabled={!canSend}
                className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl text-white font-bold text-base transition-all"
                style={{
                  background: canSend
                    ? "linear-gradient(135deg, #4338ca, #4f46e5, #6366f1)"
                    : "rgba(30,41,59,0.6)",
                  border: canSend
                    ? "1px solid rgba(99,102,241,0.6)"
                    : "1px solid rgba(51,65,85,0.4)",
                  boxShadow: canSend ? "0 0 20px rgba(79,70,229,0.4), 0 0 60px rgba(79,70,229,0.12)" : "none",
                  cursor: canSend ? "pointer" : "not-allowed",
                  opacity: canSend ? 1 : 0.5,
                }}
              >
                {sendMutation.isPending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Sending broadcast…
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Send Broadcast
                  </>
                )}
              </button>

              {sendMutation.isError && (
                <p className="text-red-400 text-xs text-center mt-3">
                  {(sendMutation.error as Error).message}
                </p>
              )}
            </div>
          </div>

          {/* ── Live Preview ──────────────────────────────────────── */}
          <div className="lg:col-span-2 flex items-start justify-center">
            <div
              className="w-full rounded-3xl p-6 flex flex-col items-center"
              style={{
                background: "rgba(30,41,59,0.4)",
                border: "1px solid rgba(51,65,85,0.5)",
              }}
            >
              <PhoneMockup headline={headline} body={body} />

              <div className="mt-6 w-full space-y-2">
                <div
                  className="rounded-xl px-4 py-3 flex items-center justify-between"
                  style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.4)" }}
                >
                  <span className="text-slate-400 text-xs">Audience</span>
                  <span className="text-indigo-300 text-xs font-medium">
                    {AUDIENCE_LABELS[audience] ?? "All Users"}
                  </span>
                </div>
                <div
                  className="rounded-xl px-4 py-3 flex items-center justify-between"
                  style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.4)" }}
                >
                  <span className="text-slate-400 text-xs">Delivery</span>
                  <span className="text-indigo-300 text-xs font-medium">
                    {[deliveryInApp && "In-App", deliverySms && "SMS"].filter(Boolean).join(" + ") || "—"}
                  </span>
                </div>
                <div
                  className="rounded-xl px-4 py-3 flex items-center justify-between"
                  style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.4)" }}
                >
                  <span className="text-slate-400 text-xs">Status</span>
                  <span className={`text-xs font-medium ${confirmed ? "text-amber-300" : "text-slate-600"}`}>
                    {confirmed ? "Ready to send" : "Awaiting confirmation"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── History Table ─────────────────────────────────────────────────── */}
        <div
          className="mt-8 rounded-3xl overflow-hidden"
          style={{
            background: "rgba(30,41,59,0.4)",
            border: "1px solid rgba(51,65,85,0.5)",
          }}
        >
          <div
            className="flex items-center justify-between px-8 py-5"
            style={{ borderBottom: "1px solid rgba(51,65,85,0.5)" }}
          >
            <div className="flex items-center gap-3">
              <Clock size={16} className="text-slate-400" />
              <h3 className="text-white font-semibold">Broadcast History</h3>
              <span
                className="px-2 py-0.5 rounded-full text-xs font-bold text-indigo-300"
                style={{ background: "rgba(79,70,229,0.15)" }}
              >
                {history.length}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Megaphone size={32} className="text-slate-700 mb-3" />
                <p className="text-slate-500 text-sm">No broadcasts sent yet</p>
                <p className="text-slate-700 text-xs mt-1">Compose your first announcement above</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(51,65,85,0.4)" }}>
                    {["Sent Date", "Headline", "Audience", "Delivery", "Recipients", "Read Rate", "Engagement"].map(h => (
                      <th
                        key={h}
                        className="text-left text-xs uppercase tracking-widest font-medium text-slate-500 px-6 py-3"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((b, i) => {
                    const methods: string[] = (() => {
                      try { return JSON.parse(b.deliveryMethods); } catch { return []; }
                    })();
                    return (
                      <tr
                        key={b.id}
                        className="transition-colors hover:bg-slate-800/20"
                        style={{ borderBottom: i < history.length - 1 ? "1px solid rgba(51,65,85,0.3)" : "none" }}
                      >
                        <td className="px-6 py-4 text-slate-400 text-xs whitespace-nowrap">
                          {fmtDate(b.sentAt)}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-white text-xs font-medium line-clamp-1 max-w-[200px]">{b.headline}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className="px-2.5 py-1 rounded-full text-xs font-medium text-indigo-300"
                            style={{ background: "rgba(79,70,229,0.15)" }}
                          >
                            {AUDIENCE_LABELS[b.audience] ?? b.audience}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {methods.map(m => (
                              <span
                                key={m}
                                className="px-2 py-0.5 rounded-md text-xs text-slate-400"
                                style={{ background: "rgba(30,41,59,0.8)", border: "1px solid rgba(51,65,85,0.5)" }}
                              >
                                {m === "in_app" ? "In-App" : "SMS"}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-300 text-xs font-mono">
                          {b.recipientCount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Eye size={11} className="text-emerald-400" />
                            <span className="text-emerald-300 text-xs font-medium">{readRate(b)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <MousePointer size={11} className="text-indigo-400" />
                            <span className="text-indigo-300 text-xs font-medium">{engagementRate(b)}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
