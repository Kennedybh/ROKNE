import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Gavel, Lock, Shield, Search, User, Car, FileText,
  MapPin, Clock, Download, ArrowLeft, Eye, EyeOff,
  AlertTriangle, CheckCircle2, Package, Phone, Heart,
  Activity, ChevronRight, Loader2, X, Users, Key,
  Copy, Camera, Image, Cpu, Wifi, Navigation, ChevronDown,
  ChevronUp, MessageSquare, Zap, Radio, ShieldAlert,
  Hash, Send, Globe, ScanSearch, UserCheck, Crosshair,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface CaseUser { id: string; name: string | null; email: string | null; phone: string | null; status: string; deletedAt: string | null; createdAt: string; replitId: string | null }
interface CaseVehicle { id: string; rokneId: string; plateNumber: string; make: string; model: string; color: string; year: number | null; serialId: string | null; createdAt: string }
interface CaseOrder { id: string; serialId: string | null; qty: number; status: string; shippingAddress: string | null; createdAt: string }
interface InteractionLog { id: string; type: string; message: string; meta: Record<string, unknown> | null; createdAt: string }
interface ScanEvent { id: string; eventType: string; message: string; ipAddress?: string; timestamp: string }
interface CaseFile {
  user: CaseUser; vehicles: CaseVehicle[]; orders: CaseOrder[];
  emergencyContacts: { name: string; relation: string; phone: string }[];
  medical: { bloodType: string | null; allergies: string | null; criticalInfo: string | null } | null;
  interactionLogs: InteractionLog[]; scanHistory: ScanEvent[]; accessLoggedAt: string;
}
interface SearchResult { users: { id: string; name: string | null; email: string | null; status: string; deletedAt: string | null; createdAt: string }[]; vehicles: CaseVehicle[]; orders: CaseOrder[] }
interface AuditLog { id: string; adminName: string | null; reason: string; targetQuery: string | null; ipAddress: string | null; createdAt: string }
interface ScanImage { id: string; vehicleId: string | null; rokneId: string | null; mimeType: string; exifData: Record<string, unknown> | null; lat: string | null; lon: string | null; accuracy: string | null; sha256Hash: string | null; capturedAt: string }
interface LeToken { token: string; expiresAt: string; expiryHours: number; subjectName: string | null; caseNumber?: string; licensePlate?: string }

/* ─── Event type config ─────────────────────────────────────────────────── */
const EVENT_CONFIG: Record<string, { color: string; bg: string; border: string; icon: typeof Activity; label: string }> = {
  sms:               { color: "#818cf8", bg: "rgba(79,70,229,0.12)",  border: "rgba(79,70,229,0.3)",  icon: MessageSquare, label: "SMS Alert" },
  call:              { color: "#22d3ee", bg: "rgba(6,182,212,0.12)",  border: "rgba(6,182,212,0.3)",  icon: Phone,         label: "Phone Call" },
  crash:             { color: "#f87171", bg: "rgba(239,68,68,0.12)",  border: "rgba(239,68,68,0.4)",  icon: Zap,           label: "Crash Alert" },
  crash_alert:       { color: "#f87171", bg: "rgba(239,68,68,0.12)",  border: "rgba(239,68,68,0.4)",  icon: Zap,           label: "Crash Alert" },
  bystander_ping:    { color: "#34d399", bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.3)", icon: MapPin,        label: "Bystander Ping" },
  bystander_emergency: { color: "#f87171", bg: "rgba(239,68,68,0.15)", border: "rgba(239,68,68,0.5)", icon: ShieldAlert,   label: "Bystander Emergency" },
  broadcast:         { color: "#c084fc", bg: "rgba(168,85,247,0.12)", border: "rgba(168,85,247,0.3)", icon: Radio,         label: "Broadcast" },
  admin_action:      { color: "#fbbf24", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.3)", icon: Shield,        label: "Admin Action" },
};
function eventCfg(type: string) {
  const key = Object.keys(EVENT_CONFIG).find(k => type.toLowerCase().startsWith(k)) ?? "";
  return EVENT_CONFIG[key] ?? { color: "#94a3b8", bg: "rgba(51,65,85,0.4)", border: "rgba(71,85,105,0.5)", icon: Activity, label: type.replace(/_/g, " ").toUpperCase() };
}

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function fmtMs(iso: string) {
  const d = new Date(iso);
  const ms = String(d.getMilliseconds()).padStart(3, "0");
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }) + `.${ms}`;
}
function daysUntilExpiry(deletedAt: string) {
  const holdEnd = new Date(new Date(deletedAt).getTime() + 30 * 24 * 60 * 60 * 1000);
  return Math.max(0, Math.ceil((holdEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
}
function getTimeUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return `${h}h ${m}m remaining`;
}

/* ─── Section card ───────────────────────────────────────────────────────── */
function Section({ icon, title, badge, children }: { icon: React.ReactNode; title: string; badge?: number | string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(30,41,59,0.5)", border: "1px solid rgba(51,65,85,0.6)" }}>
      <div className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.5)", background: "rgba(15,23,42,0.4)" }}>
        <span className="text-red-400">{icon}</span>
        <span className="text-white font-semibold text-sm">{title}</span>
        {badge !== undefined && (
          <span className="ml-auto px-2.5 py-0.5 rounded-full text-xs font-bold text-red-300" style={{ background: "rgba(239,68,68,0.12)" }}>{badge}</span>
        )}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div className="flex items-start gap-3 py-2" style={{ borderBottom: "1px solid rgba(51,65,85,0.25)" }}>
      <span className="text-slate-500 text-xs w-32 flex-shrink-0 pt-0.5 uppercase tracking-wider">{label}</span>
      <span className={`text-slate-200 text-xs flex-1 break-all ${mono ? "font-mono" : ""}`}>{value || <span className="text-slate-600 italic">Not provided</span>}</span>
    </div>
  );
}

/* ─── Access Barrier ─────────────────────────────────────────────────────── */
function AccessBarrier({ onGranted }: { onGranted: (passcode: string) => void }) {
  const [passcode, setPasscode] = useState("");
  const [reason, setReason] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!reason.trim()) { setError("A reason for access is required."); return; }
    if (!passcode.trim()) { setError("Enter the confidential passcode."); return; }
    setLoading(true); setError("");
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ passcode, reason }),
      });
      if (r.ok) { onGranted(passcode); }
      else {
        const e = await r.json();
        setError(e.message ?? "Access denied.");
      }
    } catch { setError("Network error. Try again."); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "radial-gradient(ellipse at center top, rgba(127,29,29,0.25) 0%, #0f172a 60%)" }}>
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-5">
            <div className="absolute inset-0 rounded-full animate-pulse" style={{ background: "rgba(239,68,68,0.2)", filter: "blur(20px)" }} />
            <div className="relative flex items-center justify-center w-20 h-20 rounded-full" style={{ background: "linear-gradient(135deg, #7f1d1d, #991b1b)", border: "2px solid rgba(239,68,68,0.5)" }}>
              <Gavel size={32} className="text-red-200" />
            </div>
          </div>
          <h1 className="text-white font-black text-2xl tracking-widest uppercase" style={{ fontFamily: "Montserrat, sans-serif", letterSpacing: "0.3em" }}>CONFIDENTIAL</h1>
          <p className="text-red-400 text-xs mt-1 tracking-widest uppercase font-semibold">Evidence & Legal Compliance Panel</p>
          <div className="flex items-center gap-2 mt-4 px-4 py-2 rounded-full" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)" }}>
            <Lock size={11} className="text-red-400" />
            <span className="text-red-300 text-xs">Access logged and audited — Authorized use only</span>
          </div>
        </div>
        <div className="rounded-3xl p-8" style={{ background: "rgba(30,41,59,0.7)", border: "1px solid rgba(127,29,29,0.5)", backdropFilter: "blur(20px)" }}>
          <div className="mb-5">
            <label className="block text-slate-400 text-xs uppercase tracking-widest font-medium mb-2">Reason for Access</label>
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              rows={3}
              placeholder="e.g. Police request case #2025-KW-04471 — Traffic fatality investigation"
              className="w-full rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm outline-none resize-none focus:ring-2 focus:ring-red-500/40 transition-all"
              style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.7)" }}
            />
          </div>
          <div className="mb-6">
            <label className="block text-slate-400 text-xs uppercase tracking-widest font-medium mb-2">Super-Admin Passcode</label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                value={passcode}
                onChange={e => setPasscode(e.target.value)}
                onKeyDown={e => e.key === "Enter" && submit()}
                placeholder="Enter confidential passcode"
                className="w-full rounded-xl px-4 py-3 pr-11 text-white placeholder-slate-600 text-sm font-mono outline-none focus:ring-2 focus:ring-red-500/40 transition-all"
                style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.7)" }}
              />
              <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {error && (
            <div className="flex items-center gap-2 mb-4 px-4 py-2.5 rounded-xl" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
              <span className="text-red-300 text-xs">{error}</span>
            </div>
          )}
          <button
            onClick={submit}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl text-white font-bold text-sm transition-all"
            style={{ background: loading ? "rgba(30,41,59,0.6)" : "linear-gradient(135deg, #7f1d1d, #b91c1c)", border: "1px solid rgba(239,68,68,0.4)", boxShadow: loading ? "none" : "0 0 20px rgba(239,68,68,0.25)", cursor: loading ? "not-allowed" : "pointer" }}
          >
            {loading ? <><Loader2 size={16} className="animate-spin" /> Verifying…</> : <><Lock size={16} /> Request Access</>}
          </button>
          <p className="text-slate-600 text-xs text-center mt-5 leading-relaxed">
            This panel is governed by ROKNE Privacy Policy and applicable data protection laws.
            Unauthorized access is a criminal offense.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Forensic Timeline (replaces ScanHistoryMap) ────────────────────────── */
function ForensicTimeline({ logs, scanEvents }: { logs: InteractionLog[]; scanEvents: ScanEvent[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  /* Merge interaction logs + scan events into one timeline, newest first */
  type TimelineEvent = {
    id: string;
    type: string;
    message: string;
    meta: Record<string, unknown> | null;
    ts: string;
    source: "log" | "scan";
    ip?: string;
  };

  const events: TimelineEvent[] = [
    ...logs.map(l => ({ id: l.id, type: l.type, message: l.message, meta: l.meta, ts: l.createdAt, source: "log" as const })),
    ...scanEvents.map(s => ({ id: s.id, type: s.eventType, message: s.message, meta: null, ts: s.timestamp, source: "scan" as const, ip: s.ipAddress })),
  ].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());

  if (!events.length) {
    return (
      <div className="text-center py-8">
        <Clock size={28} className="text-slate-700 mx-auto mb-2" />
        <p className="text-slate-600 text-xs italic">No events recorded on this case.</p>
      </div>
    );
  }

  return (
    <div className="relative pl-6">
      {/* Vertical rail */}
      <div className="absolute left-2.5 top-3 bottom-3 w-px" style={{ background: "linear-gradient(180deg, rgba(239,68,68,0.6) 0%, rgba(51,65,85,0.3) 100%)" }} />

      <div className="space-y-1">
        {events.map((ev, i) => {
          const cfg = eventCfg(ev.type);
          const IconComp = cfg.icon;
          const expanded = expandedId === ev.id;
          const hasMeta = ev.meta && Object.keys(ev.meta).length > 0;
          return (
            <div key={ev.id} className="relative">
              {/* Dot on rail */}
              <div className="absolute -left-6 top-3.5 flex items-center justify-center w-5 h-5 rounded-full z-10" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                <IconComp size={10} style={{ color: cfg.color }} />
              </div>

              <div
                className="ml-2 rounded-xl transition-all cursor-pointer"
                style={{ background: expanded ? cfg.bg : "rgba(15,23,42,0.5)", border: `1px solid ${expanded ? cfg.border : "rgba(51,65,85,0.35)"}`, marginBottom: 4 }}
                onClick={() => setExpandedId(expanded ? null : ev.id)}
              >
                <div className="flex items-center gap-3 px-4 py-2.5">
                  {/* Type badge */}
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase flex-shrink-0" style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                    {cfg.label}
                  </span>
                  {i === 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold text-red-300 flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)" }}>LATEST</span>
                  )}
                  {/* Message preview */}
                  <p className="text-slate-300 text-xs flex-1 truncate">{ev.message}</p>
                  {/* ms timestamp */}
                  <span className="text-slate-600 text-xs font-mono flex-shrink-0 hidden sm:block">{fmtMs(ev.ts)}</span>
                  {(hasMeta || ev.ip) && (
                    <span className="text-slate-600 flex-shrink-0">{expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}</span>
                  )}
                </div>

                {/* Expanded detail */}
                {expanded && (
                  <div className="px-4 pb-3 space-y-2">
                    {/* Always show full ms timestamp */}
                    <div className="flex items-center gap-2">
                      <Clock size={11} className="text-slate-500" />
                      <span className="text-slate-400 text-xs font-mono">{fmtMs(ev.ts)}</span>
                      <span className="text-slate-600 text-xs">(UTC{new Date(ev.ts).getTimezoneOffset() >= 0 ? "-" : "+"}{Math.abs(new Date(ev.ts).getTimezoneOffset() / 60)})</span>
                    </div>

                    {ev.ip && (
                      <div className="flex items-center gap-2">
                        <Wifi size={11} className="text-slate-500" />
                        <span className="text-slate-400 text-xs font-mono">{ev.ip}</span>
                      </div>
                    )}

                    {ev.meta && Object.keys(ev.meta).length > 0 && (
                      <div className="rounded-lg px-3 py-2" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.4)" }}>
                        <p className="text-slate-500 text-xs uppercase tracking-widest mb-1.5 font-medium">Attached Metadata</p>
                        {Object.entries(ev.meta).map(([k, v]) => (
                          <div key={k} className="flex items-start gap-3 py-1" style={{ borderBottom: "1px solid rgba(51,65,85,0.2)" }}>
                            <span className="text-slate-600 text-xs w-28 flex-shrink-0 font-mono">{k}</span>
                            <span className="text-slate-300 text-xs font-mono break-all">{JSON.stringify(v)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* GPS from meta if present */}
                    {ev.meta?.["lat"] && ev.meta?.["lon"] && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
                        <Navigation size={11} className="text-emerald-400 flex-shrink-0" />
                        <span className="text-emerald-300 text-xs font-mono">
                          {Number(ev.meta["lat"]).toFixed(6)}, {Number(ev.meta["lon"]).toFixed(6)}
                          {ev.meta["accuracy"] && <span className="text-emerald-500 ml-2">± {ev.meta["accuracy"]}m</span>}
                        </span>
                        <a
                          href={`https://maps.google.com/?q=${ev.meta["lat"]},${ev.meta["lon"]}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-auto text-emerald-400 text-xs hover:text-emerald-300 flex-shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          Open Map →
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Forensic Metadata Card ─────────────────────────────────────────────── */
function ForensicMetadataCard({ logs, scanEvents }: { logs: InteractionLog[]; scanEvents: ScanEvent[] }) {
  const [open, setOpen] = useState(false);

  /* Extract all unique IPs */
  const ips = new Set<string>();
  logs.forEach(l => {
    const m = l.meta;
    if (!m) return;
    for (const key of ["ip", "ipAddress", "ip_address", "clientIp"]) {
      if (typeof m[key] === "string") ips.add(m[key] as string);
    }
  });
  scanEvents.forEach(s => { if (s.ipAddress) ips.add(s.ipAddress); });

  /* Extract GPS points */
  interface GpsPoint { lat: number; lon: number; accuracy?: number; ts: string; type: string }
  const gpsPoints: GpsPoint[] = logs
    .filter(l => l.meta?.["lat"] && l.meta?.["lon"])
    .map(l => ({
      lat: Number(l.meta!["lat"]),
      lon: Number(l.meta!["lon"]),
      accuracy: l.meta!["accuracy"] ? Number(l.meta!["accuracy"]) : undefined,
      ts: l.createdAt,
      type: l.type,
    }));

  /* Extract user-agent / device info */
  const userAgents = new Set<string>();
  const deviceModels = new Set<string>();
  logs.forEach(l => {
    const m = l.meta;
    if (!m) return;
    for (const key of ["userAgent", "user_agent", "ua"]) {
      if (typeof m[key] === "string") userAgents.add(m[key] as string);
    }
    for (const key of ["deviceModel", "device_model", "device"]) {
      if (typeof m[key] === "string") deviceModels.add(m[key] as string);
    }
  });

  const eventCounts = logs.reduce<Record<string, number>>((acc, l) => {
    acc[l.type] = (acc[l.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(30,41,59,0.5)", border: "1px solid rgba(51,65,85,0.6)" }}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-800/30"
        style={{ borderBottom: open ? "1px solid rgba(51,65,85,0.5)" : "none", background: "rgba(15,23,42,0.4)" }}
      >
        <Cpu size={15} className="text-indigo-400" />
        <span className="text-white font-semibold text-sm">Technical Forensic Metadata</span>
        <span className="text-slate-500 text-xs ml-1">(hidden by default)</span>
        <span className="ml-auto text-slate-500">{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
      </button>

      {open && (
        <div className="p-5 space-y-5">
          {/* IP Addresses */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Wifi size={13} className="text-indigo-400" />
              <p className="text-slate-400 text-xs uppercase tracking-widest font-medium">IP Addresses ({ips.size})</p>
            </div>
            {ips.size === 0
              ? <p className="text-slate-600 text-xs italic">No IP addresses captured in events.</p>
              : <div className="flex flex-wrap gap-2">
                {[...ips].map(ip => (
                  <span key={ip} className="px-3 py-1.5 rounded-lg text-xs font-mono" style={{ background: "rgba(79,70,229,0.1)", border: "1px solid rgba(79,70,229,0.25)", color: "#a5b4fc" }}>{ip}</span>
                ))}
              </div>}
          </div>

          {/* Device / OS */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Cpu size={13} className="text-indigo-400" />
              <p className="text-slate-400 text-xs uppercase tracking-widest font-medium">Device & OS</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="px-4 py-3 rounded-xl" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>
                <p className="text-slate-500 text-xs uppercase tracking-widest mb-1">Device Model</p>
                <p className="text-slate-300 text-xs font-mono">{[...deviceModels][0] ?? <span className="italic text-slate-600">Not captured — enable device logging</span>}</p>
              </div>
              <div className="px-4 py-3 rounded-xl" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>
                <p className="text-slate-500 text-xs uppercase tracking-widest mb-1">User Agent</p>
                <p className="text-slate-300 text-xs font-mono break-all">{[...userAgents][0] ?? <span className="italic text-slate-600">Not captured</span>}</p>
              </div>
            </div>
          </div>

          {/* GPS coordinates */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Navigation size={13} className="text-indigo-400" />
              <p className="text-slate-400 text-xs uppercase tracking-widest font-medium">Last Known GPS Coordinates ({gpsPoints.length} fix{gpsPoints.length !== 1 ? "es" : ""})</p>
            </div>
            {gpsPoints.length === 0
              ? <p className="text-slate-600 text-xs italic">No GPS coordinates captured in events. Crash alerts include GPS when location is shared.</p>
              : <div className="space-y-2">
                {gpsPoints.slice(0, 5).map((pt, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: "rgba(16,185,129,0.07)", border: "1px solid rgba(16,185,129,0.2)" }}>
                    <Navigation size={12} className="text-emerald-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-emerald-300 text-xs font-mono">
                        {pt.lat.toFixed(6)}, {pt.lon.toFixed(6)}
                        {pt.accuracy !== undefined && <span className="text-emerald-500 ml-2">accurate within {pt.accuracy}m</span>}
                      </p>
                      <p className="text-slate-500 text-xs">{fmtMs(pt.ts)} · <span className="font-bold uppercase text-slate-400">{pt.type}</span></p>
                    </div>
                    <a href={`https://maps.google.com/?q=${pt.lat},${pt.lon}`} target="_blank" rel="noopener noreferrer" className="text-emerald-400 text-xs hover:text-emerald-300 flex-shrink-0">
                      Map →
                    </a>
                  </div>
                ))}
              </div>}
          </div>

          {/* Event frequency */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Activity size={13} className="text-indigo-400" />
              <p className="text-slate-400 text-xs uppercase tracking-widest font-medium">Event Frequency Breakdown</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(eventCounts).sort(([, a], [, b]) => b - a).map(([type, count]) => {
                const cfg = eventCfg(type);
                return (
                  <div key={type} className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                    <span className="text-xs font-bold" style={{ color: cfg.color }}>{count}</span>
                    <span className="text-xs uppercase tracking-wide" style={{ color: cfg.color }}>{type.replace(/_/g, " ")}</span>
                  </div>
                );
              })}
              {Object.keys(eventCounts).length === 0 && <p className="text-slate-600 text-xs italic">No events recorded.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── LE Access Token Generator ──────────────────────────────────────────── */
function LeTokenGenerator({ userId, licensePlate }: { userId: string; licensePlate?: string }) {
  const [token, setToken] = useState<LeToken | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [error, setError] = useState("");
  const [caseNumber, setCaseNumber] = useState("");
  const [expiryHours, setExpiryHours] = useState<24 | 48>(24);
  const [showForm, setShowForm] = useState(false);

  async function generate() {
    setLoading(true); setError("");
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/case/${userId}/access-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ caseNumber: caseNumber.trim() || undefined, licensePlate, expiryHours }),
      });
      if (r.ok) {
        setToken(await r.json());
        setShowForm(false);
      } else {
        const e = await r.json();
        setError(e.error ?? "Failed to generate token.");
      }
    } catch { setError("Network error."); }
    finally { setLoading(false); }
  }

  const caseUrl = token ? `${window.location.origin}${BASE}/api/legal/case/${token.token}` : "";

  function copy() {
    if (!caseUrl) return;
    navigator.clipboard.writeText(caseUrl).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); });
  }
  function copyToken() {
    if (!token?.token) return;
    navigator.clipboard.writeText(token.token).then(() => { setCopiedHash(true); setTimeout(() => setCopiedHash(false), 2500); });
  }

  return (
    <div className="mt-4 rounded-2xl overflow-hidden" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(79,70,229,0.3)" }}>
      <div className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: showForm || token ? "1px solid rgba(79,70,229,0.25)" : "none", background: "rgba(30,41,59,0.4)" }}>
        <Key size={14} className="text-indigo-400" />
        <span className="text-white font-semibold text-sm">Law Enforcement Secure Access Portal</span>
        <span className="text-slate-500 text-xs ml-1">— Read-only · Click-logged</span>
        {!token && !showForm && (
          <button onClick={() => setShowForm(true)} className="ml-auto flex items-center gap-2 px-4 py-1.5 rounded-xl text-white text-xs font-bold transition-all" style={{ background: "linear-gradient(135deg, #3730a3, #4f46e5)", border: "1px solid rgba(99,102,241,0.5)", cursor: "pointer", boxShadow: "0 0 12px rgba(79,70,229,0.3)" }}>
            <Key size={12} /> Generate Access Key
          </button>
        )}
        {token && <button onClick={() => setToken(null)} className="ml-auto text-slate-500 hover:text-slate-300"><X size={14} /></button>}
      </div>

      {/* Configuration form */}
      {showForm && !token && (
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1.5">Case / Reference Number</label>
              <input
                type="text"
                value={caseNumber}
                onChange={e => setCaseNumber(e.target.value)}
                placeholder="e.g. KW-2025-04471"
                className="w-full rounded-xl px-3 py-2.5 text-white placeholder-slate-600 text-sm outline-none"
                style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }}
              />
            </div>
            <div>
              <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1.5">Link Expiry</label>
              <div className="flex gap-2">
                {([24, 48] as const).map(h => (
                  <button key={h} onClick={() => setExpiryHours(h)} className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-all" style={{ background: expiryHours === h ? "rgba(79,70,229,0.2)" : "rgba(15,23,42,0.6)", border: `1px solid ${expiryHours === h ? "rgba(99,102,241,0.6)" : "rgba(51,65,85,0.5)"}`, color: expiryHours === h ? "#818cf8" : "#64748b" }}>
                    {h}h
                  </button>
                ))}
              </div>
            </div>
          </div>
          {error && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <AlertTriangle size={13} className="text-red-400" />
              <span className="text-red-300 text-xs">{error}</span>
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-slate-400 text-xs" style={{ background: "rgba(30,41,59,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>Cancel</button>
            <button onClick={generate} disabled={loading} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-white text-xs font-bold transition-all" style={{ background: loading ? "rgba(30,41,59,0.6)" : "linear-gradient(135deg, #3730a3, #4f46e5)", border: "1px solid rgba(99,102,241,0.5)", cursor: loading ? "not-allowed" : "pointer" }}>
              {loading ? <><Loader2 size={12} className="animate-spin" /> Generating…</> : <><Globe size={12} /> Generate {expiryHours}h Police Access Link</>}
            </button>
          </div>
        </div>
      )}

      {/* Generated token display */}
      {token && (
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)" }}>
            <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-emerald-300 text-xs font-bold">Access key generated · {getTimeUntil(token.expiresAt)}</p>
              <p className="text-slate-500 text-xs">
                {token.caseNumber && <span className="mr-2">Case #{token.caseNumber}</span>}
                {token.subjectName && <span>Subject: <span className="text-slate-300">{token.subjectName}</span></span>}
              </p>
            </div>
          </div>

          {/* Token ID for reference */}
          <div>
            <p className="text-slate-500 text-xs uppercase tracking-widest mb-2 font-medium">Unique Token ID</p>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }}>
              <Hash size={12} className="text-indigo-400 flex-shrink-0" />
              <span className="text-slate-400 text-xs font-mono flex-1 truncate">{token.token}</span>
              <button onClick={copyToken} className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold flex-shrink-0" style={{ background: copiedHash ? "rgba(16,185,129,0.15)" : "rgba(79,70,229,0.12)", border: `1px solid ${copiedHash ? "rgba(16,185,129,0.3)" : "rgba(79,70,229,0.25)"}`, color: copiedHash ? "#34d399" : "#818cf8" }}>
                {copiedHash ? <CheckCircle2 size={10} /> : <Copy size={10} />}
              </button>
            </div>
          </div>

          {/* Shareable URL */}
          <div>
            <p className="text-slate-500 text-xs uppercase tracking-widest mb-2 font-medium">Shareable Police URL — Expires {fmtDate(token.expiresAt)}</p>
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }}>
              <span className="text-slate-400 text-xs font-mono flex-1 break-all">{caseUrl}</span>
              <button onClick={copy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold flex-shrink-0 transition-all" style={{ background: copied ? "rgba(16,185,129,0.15)" : "rgba(79,70,229,0.15)", border: `1px solid ${copied ? "rgba(16,185,129,0.3)" : "rgba(79,70,229,0.3)"}`, color: copied ? "#34d399" : "#818cf8" }}>
                {copied ? <><CheckCircle2 size={11} /> Copied!</> : <><Copy size={11} /> Copy</>}
              </button>
            </div>
            <p className="text-slate-600 text-xs mt-2">Every access is logged with the officer's IP address and user agent. Identity, vehicles, and interaction logs are included. Medical data is excluded.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Evidence Image Archive ─────────────────────────────────────────────── */
function ImageArchive({ userId }: { userId: string }) {
  const [selectedImage, setSelectedImage] = useState<{ id: string; dataUri: string; exifData: Record<string, unknown> | null; lat: string | null; lon: string | null; accuracy: string | null; sha256Hash: string | null; hashIntact: boolean; capturedAt: string } | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const { data: images = [], isLoading } = useQuery<ScanImage[]>({
    queryKey: ["scan-images", userId],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/scan-images/${userId}`, { credentials: "include" });
      return r.ok ? r.json() : [];
    },
  });

  async function viewImage(imageId: string) {
    if (loadingId) return;
    setLoadingId(imageId);
    try {
      const r = await fetch(`${BASE}/api/admin/scan-images/${userId}/${imageId}`, { credentials: "include" });
      if (r.ok) setSelectedImage(await r.json());
    } finally { setLoadingId(null); }
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(30,41,59,0.5)", border: "1px solid rgba(51,65,85,0.6)" }}>
        <div className="flex items-center gap-3 px-5 py-3.5" style={{ background: "rgba(15,23,42,0.4)" }}>
          <Image size={15} className="text-red-400" />
          <span className="text-white font-semibold text-sm">Evidence Photo Archive</span>
        </div>
        <div className="flex items-center justify-center py-10">
          <Loader2 size={18} className="text-slate-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(30,41,59,0.5)", border: "1px solid rgba(51,65,85,0.6)" }}>
      <div className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.5)", background: "rgba(15,23,42,0.4)" }}>
        <Camera size={15} className="text-red-400" />
        <span className="text-white font-semibold text-sm">Evidence Photo Archive</span>
        <span className="ml-auto px-2.5 py-0.5 rounded-full text-xs font-bold text-red-300" style={{ background: "rgba(239,68,68,0.12)" }}>{images.length}</span>
      </div>

      <div className="p-5">
        {images.length === 0 ? (
          <div className="text-center py-8">
            <Camera size={28} className="text-slate-700 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No evidence photos on file</p>
            <p className="text-slate-700 text-xs mt-1">Photos taken during bystander scans appear here with EXIF metadata intact</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {images.map(img => (
              <button
                key={img.id}
                onClick={() => viewImage(img.id)}
                className="relative rounded-xl overflow-hidden text-left transition-all hover:scale-105"
                style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)", aspectRatio: "4/3" }}
              >
                {loadingId === img.id
                  ? <div className="absolute inset-0 flex items-center justify-center"><Loader2 size={18} className="text-slate-400 animate-spin" /></div>
                  : <div className="absolute inset-0 flex items-center justify-center">
                    <Camera size={22} className="text-slate-600" />
                  </div>}
                <div className="absolute bottom-0 inset-x-0 px-2 py-1.5" style={{ background: "linear-gradient(0deg, rgba(15,23,42,0.95) 0%, transparent 100%)" }}>
                  {img.sha256Hash && (
                    <div className="flex items-center gap-1 mb-0.5">
                      <Hash size={8} className="text-emerald-400" />
                      <span className="text-emerald-400 text-xs font-bold" style={{ fontSize: 9 }}>SHA-256 ✓</span>
                    </div>
                  )}
                  {img.lat && img.lon && (
                    <div className="flex items-center gap-1 mb-0.5">
                      <Navigation size={9} className="text-emerald-400" />
                      <span className="text-emerald-300 text-xs font-mono">{Number(img.lat).toFixed(4)},{Number(img.lon).toFixed(4)}</span>
                    </div>
                  )}
                  <p className="text-slate-400 text-xs truncate">{fmtDate(img.capturedAt)}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Full image viewer */}
        {selectedImage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }}>
            <div className="w-full max-w-2xl rounded-3xl overflow-hidden" style={{ background: "rgba(15,23,42,0.98)", border: "1px solid rgba(51,65,85,0.7)" }}>
              <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(51,65,85,0.5)" }}>
                <div className="flex items-center gap-2">
                  <Camera size={16} className="text-red-400" />
                  <span className="text-white font-semibold text-sm">Evidence Photo — EXIF Verified</span>
                </div>
                <button onClick={() => setSelectedImage(null)} className="text-slate-500 hover:text-white"><X size={18} /></button>
              </div>
              <div className="p-5 space-y-4">
                <img src={selectedImage.dataUri} alt="Evidence" className="w-full rounded-2xl object-contain max-h-96" style={{ background: "rgba(0,0,0,0.3)" }} />
                <div className="space-y-2">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText size={13} className="text-indigo-400" />
                    <p className="text-slate-400 text-xs uppercase tracking-widest font-medium">EXIF Metadata</p>
                  </div>
                  {selectedImage.lat && selectedImage.lon && (
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
                      <Navigation size={12} className="text-emerald-400" />
                      <span className="text-emerald-300 text-xs font-mono">
                        {Number(selectedImage.lat).toFixed(6)}, {Number(selectedImage.lon).toFixed(6)}
                        {selectedImage.accuracy && <span className="text-emerald-500 ml-2">accurate within {selectedImage.accuracy}m</span>}
                      </span>
                    </div>
                  )}
                  <div className="flex items-start gap-3 py-2" style={{ borderBottom: "1px solid rgba(51,65,85,0.25)" }}>
                    <span className="text-slate-500 text-xs w-28 flex-shrink-0">Captured</span>
                    <span className="text-slate-200 text-xs font-mono">{fmtMs(selectedImage.capturedAt)}</span>
                  </div>

                  {/* SHA-256 Watermark — court admissibility certificate */}
                  <div className="mt-3 rounded-xl overflow-hidden" style={{ border: `1px solid ${selectedImage.hashIntact ? "rgba(16,185,129,0.35)" : "rgba(239,68,68,0.4)"}`, background: selectedImage.hashIntact ? "rgba(16,185,129,0.06)" : "rgba(239,68,68,0.08)" }}>
                    <div className="flex items-center gap-2.5 px-4 py-2.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.25)" }}>
                      <Hash size={13} className={selectedImage.hashIntact ? "text-emerald-400" : "text-red-400"} />
                      <span className="text-xs font-bold" style={{ color: selectedImage.hashIntact ? "#34d399" : "#f87171" }}>
                        {selectedImage.hashIntact ? "SHA-256 Verified — Evidence Intact" : "HASH MISMATCH — Possible Tampering"}
                      </span>
                      <span className="ml-auto text-xs text-slate-500">Court-admissible digital watermark</span>
                    </div>
                    {selectedImage.sha256Hash ? (
                      <div className="flex items-center gap-3 px-4 py-3">
                        <span className="text-xs font-mono break-all" style={{ color: selectedImage.hashIntact ? "#6ee7b7" : "#fca5a5" }}>{selectedImage.sha256Hash}</span>
                        <button
                          onClick={() => selectedImage.sha256Hash && navigator.clipboard.writeText(selectedImage.sha256Hash)}
                          className="flex-shrink-0 p-1.5 rounded-lg transition-all"
                          style={{ background: "rgba(51,65,85,0.4)", border: "1px solid rgba(71,85,105,0.5)" }}
                        >
                          <Copy size={10} className="text-slate-400" />
                        </button>
                      </div>
                    ) : (
                      <p className="px-4 py-3 text-slate-600 text-xs italic">Hash not computed at upload time.</p>
                    )}
                  </div>

                  {selectedImage.exifData && Object.keys(selectedImage.exifData).length > 0 && (
                    <div className="rounded-xl px-4 py-3" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>
                      {Object.entries(selectedImage.exifData).slice(0, 20).map(([k, v]) => (
                        <div key={k} className="flex items-start gap-3 py-1.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.2)" }}>
                          <span className="text-slate-500 text-xs w-36 flex-shrink-0 font-mono">{k}</span>
                          <span className="text-slate-300 text-xs font-mono break-all">{JSON.stringify(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(!selectedImage.exifData || Object.keys(selectedImage.exifData).length === 0) && (
                    <p className="text-slate-600 text-xs italic">No EXIF data embedded. Photo was captured without location/device metadata.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Incident Reconstruction Timeline (Gantt-style) ────────────────────── */
interface GanttProps { interactionLogs: InteractionLog[]; scanHistory: ScanEvent[] }
function IncidentGanttTimeline({ interactionLogs, scanHistory }: GanttProps) {
  const EVENT_ROWS = ["sms", "call", "crash", "bystander", "broadcast", "admin"] as const;

  const now = new Date();
  const minus2h = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const toISO = (d: Date) => d.toISOString().slice(0, 16);

  const [fromDT, setFromDT] = useState(toISO(minus2h));
  const [toDT, setToDT] = useState(toISO(now));
  const [plotted, setPlotted] = useState(false);
  const [hoveredEvent, setHoveredEvent] = useState<string | null>(null);

  // Merge all events
  const allEvents = [
    ...interactionLogs.map(l => ({ id: `il-${l.id}`, type: l.type as string, ts: l.createdAt, label: l.type.toUpperCase(), detail: (l as Record<string, unknown>).message as string | null ?? "" })),
    ...scanHistory.map(s => ({ id: `sh-${s.id}`, type: s.type as string || "bystander", ts: s.scannedAt, label: "QR SCAN", detail: `${s.scannerLocation?.city ?? ""} ${s.scannerLocation?.country ?? ""}`.trim() || "Location unknown" })),
  ];

  const windowStart = new Date(fromDT).getTime();
  const windowEnd = new Date(toDT).getTime();
  const duration = Math.max(windowEnd - windowStart, 1);

  const filteredEvents = allEvents.filter(e => {
    const t = new Date(e.ts).getTime();
    return t >= windowStart && t <= windowEnd;
  });

  const eventsForRow = (row: string) => filteredEvents.filter(e => {
    if (row === "bystander") return e.type === "bystander" || e.label === "QR SCAN";
    return e.type === row;
  });

  return (
    <div className="mt-6 rounded-2xl overflow-hidden" style={{ background: "rgba(15,23,42,0.55)", border: "1px solid rgba(51,65,85,0.6)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.4)", background: "rgba(30,41,59,0.4)" }}>
        <Activity size={14} className="text-indigo-400" />
        <span className="text-white font-semibold text-sm">Incident Reconstruction Timeline</span>
        <span className="text-slate-500 text-xs ml-1">— Gantt view · ms-precise</span>
      </div>

      {/* Time window controls */}
      <div className="px-5 py-4 flex flex-wrap items-end gap-3" style={{ borderBottom: "1px solid rgba(51,65,85,0.3)" }}>
        <div>
          <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1">From</label>
          <input
            type="datetime-local"
            value={fromDT}
            onChange={e => setFromDT(e.target.value)}
            className="rounded-xl px-3 py-2 text-white text-xs outline-none"
            style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)", colorScheme: "dark" }}
          />
        </div>
        <div>
          <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1">To</label>
          <input
            type="datetime-local"
            value={toDT}
            onChange={e => setToDT(e.target.value)}
            className="rounded-xl px-3 py-2 text-white text-xs outline-none"
            style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)", colorScheme: "dark" }}
          />
        </div>
        <button onClick={() => setPlotted(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-bold" style={{ background: "linear-gradient(135deg, #3730a3, #4f46e5)", border: "1px solid rgba(99,102,241,0.5)" }}>
          <ScanSearch size={12} /> Plot Timeline
        </button>
        {filteredEvents.length > 0 && (
          <span className="text-emerald-400 text-xs ml-auto">{filteredEvents.length} event{filteredEvents.length !== 1 ? "s" : ""} in window</span>
        )}
      </div>

      {/* Gantt chart */}
      {plotted && (
        <div className="p-5">
          {filteredEvents.length === 0 ? (
            <p className="text-slate-600 text-sm text-center py-8">No events found in the selected time window.</p>
          ) : (
            <div className="space-y-2">
              {/* Time axis labels */}
              <div className="ml-24 flex justify-between mb-3">
                <span className="text-slate-600 text-xs font-mono">{new Date(windowStart).toLocaleTimeString()}</span>
                <span className="text-slate-600 text-xs font-mono">{new Date(windowEnd).toLocaleTimeString()}</span>
              </div>

              {EVENT_ROWS.map(row => {
                const cfg = EVENT_CONFIG[row];
                const rowEvents = eventsForRow(row);
                return (
                  <div key={row} className="flex items-center gap-3">
                    {/* Row label */}
                    <div className="flex items-center gap-1.5 w-24 flex-shrink-0">
                      <cfg.icon size={11} style={{ color: cfg.color }} />
                      <span className="text-xs font-mono truncate" style={{ color: cfg.color }}>{cfg.label.split(" ")[0]}</span>
                    </div>
                    {/* Timeline track */}
                    <div className="relative flex-1 rounded-full h-6" style={{ background: "rgba(15,23,42,0.8)", border: "1px solid rgba(51,65,85,0.5)" }}>
                      {rowEvents.length === 0 ? (
                        <div className="absolute inset-0 flex items-center px-3">
                          <span className="text-slate-700 text-xs">—</span>
                        </div>
                      ) : (
                        rowEvents.map(ev => {
                          const xPct = ((new Date(ev.ts).getTime() - windowStart) / duration) * 100;
                          return (
                            <div
                              key={ev.id}
                              onMouseEnter={() => setHoveredEvent(ev.id)}
                              onMouseLeave={() => setHoveredEvent(null)}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full cursor-pointer transition-transform hover:scale-150"
                              style={{ left: `${Math.min(Math.max(xPct, 1), 99)}%`, background: cfg.color, boxShadow: hoveredEvent === ev.id ? `0 0 8px ${cfg.color}` : "none" }}
                            />
                          );
                        })
                      )}
                    </div>
                    {/* Count badge */}
                    <span className="text-xs w-5 text-right flex-shrink-0" style={{ color: rowEvents.length > 0 ? cfg.color : "#334155" }}>
                      {rowEvents.length > 0 ? rowEvents.length : "–"}
                    </span>
                  </div>
                );
              })}

              {/* Hovered event tooltip */}
              {hoveredEvent && (() => {
                const ev = filteredEvents.find(e => e.id === hoveredEvent);
                if (!ev) return null;
                const cfg = EVENT_CONFIG[ev.type] ?? EVENT_CONFIG.bystander;
                return (
                  <div className="mt-4 flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                    <cfg.icon size={13} style={{ color: cfg.color }} className="mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-bold" style={{ color: cfg.color }}>{ev.label}</p>
                      <p className="text-slate-400 text-xs mt-0.5">{fmtMs(ev.ts)}</p>
                      {ev.detail && <p className="text-slate-500 text-xs mt-0.5">{ev.detail}</p>}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {!plotted && (
        <p className="text-slate-600 text-xs text-center py-6">Set a time window above and click "Plot Timeline" to reconstruct the incident chronology.</p>
      )}
    </div>
  );
}

/* ─── Guardian Network Search ────────────────────────────────────────────── */
interface GuardianHit {
  userId: string;
  name: string | null;
  email: string | null;
  distanceMeters: number;
  hitCount: number;
  firstSeen: string;
  lastSeen: string;
  phone?: string | null;
}

function GuardianSearch({ passcode }: { passcode: string }) {
  const now = new Date();
  const minus1h = new Date(now.getTime() - 60 * 60 * 1000);
  const toISO = (d: Date) => d.toISOString().slice(0, 16);

  const [centerLat, setCenterLat] = useState("");
  const [centerLon, setCenterLon] = useState("");
  const [radius, setRadius] = useState("500");
  const [fromDT, setFromDT] = useState(toISO(minus1h));
  const [toDT, setToDT] = useState(toISO(now));
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GuardianHit[] | null>(null);
  const [error, setError] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [alertMsg, setAlertMsg] = useState("You were in the vicinity of a vehicle incident. Please contact authorities if you witnessed anything unusual.");
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertResult, setAlertResult] = useState<{ sent: number; failed: number } | null>(null);

  function useGPS() {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setCenterLat(pos.coords.latitude.toString());
        setCenterLon(pos.coords.longitude.toString());
        setGpsLoading(false);
      },
      () => { setError("GPS not available."); setGpsLoading(false); },
      { timeout: 8000, enableHighAccuracy: true }
    );
  }

  async function search() {
    if (!centerLat || !centerLon) { setError("Enter GPS coordinates or use current location."); return; }
    setLoading(true); setError(""); setResults(null); setSelected(new Set()); setAlertResult(null);
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/guardian-search`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-confidential-passcode": passcode },
        credentials: "include",
        body: JSON.stringify({
          centerLat: parseFloat(centerLat),
          centerLon: parseFloat(centerLon),
          radiusMeters: parseInt(radius),
          fromTime: new Date(fromDT).toISOString(),
          toTime: new Date(toDT).toISOString(),
        }),
      });
      if (r.ok) {
        const d = await r.json();
        setResults(d.results ?? []);
      } else {
        const e = await r.json();
        setError(e.error ?? "Search failed.");
      }
    } catch { setError("Network error."); }
    finally { setLoading(false); }
  }

  function toggleSelect(id: string) {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  async function sendAlert() {
    if (selected.size === 0 || !alertMsg.trim()) return;
    setAlertLoading(true); setAlertResult(null);
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/guardian-alert`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-confidential-passcode": passcode },
        credentials: "include",
        body: JSON.stringify({ userIds: Array.from(selected), message: alertMsg.trim() }),
      });
      if (r.ok) {
        const d = await r.json();
        setAlertResult({ sent: d.sent ?? 0, failed: d.failed ?? 0 });
        setSelected(new Set());
      } else setError("Failed to send alert.");
    } catch { setError("Alert network error."); }
    finally { setAlertLoading(false); }
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(15,23,42,0.55)", border: "1px solid rgba(51,65,85,0.6)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.4)", background: "rgba(30,41,59,0.4)" }}>
        <Globe size={14} className="text-cyan-400" />
        <span className="text-white font-semibold text-sm">Guardian Network Proximity Search</span>
        <span className="text-slate-500 text-xs ml-1">— Haversine · SMS-enabled</span>
      </div>

      {/* Search form */}
      <div className="p-5 space-y-4">
        {/* GPS row */}
        <div>
          <label className="block text-slate-500 text-xs uppercase tracking-widest mb-2">Incident GPS Coordinates</label>
          <div className="flex gap-2 flex-wrap items-center">
            <input placeholder="Latitude" value={centerLat} onChange={e => setCenterLat(e.target.value)} className="rounded-xl px-3 py-2 text-white text-xs outline-none w-32" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }} />
            <input placeholder="Longitude" value={centerLon} onChange={e => setCenterLon(e.target.value)} className="rounded-xl px-3 py-2 text-white text-xs outline-none w-32" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }} />
            <button onClick={useGPS} disabled={gpsLoading} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold" style={{ background: "rgba(6,182,212,0.12)", border: "1px solid rgba(6,182,212,0.3)", color: "#22d3ee" }}>
              {gpsLoading ? <Loader2 size={11} className="animate-spin" /> : <Crosshair size={11} />} Use My GPS
            </button>
          </div>
        </div>

        {/* Radius + time window */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1.5">Search Radius</label>
            <select value={radius} onChange={e => setRadius(e.target.value)} className="w-full rounded-xl px-3 py-2 text-white text-xs outline-none" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }}>
              {[["100", "100 m"], ["250", "250 m"], ["500", "500 m"], ["1000", "1 km"], ["2000", "2 km"]].map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1.5">From</label>
            <input type="datetime-local" value={fromDT} onChange={e => setFromDT(e.target.value)} className="w-full rounded-xl px-3 py-2 text-white text-xs outline-none" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)", colorScheme: "dark" }} />
          </div>
          <div>
            <label className="block text-slate-500 text-xs uppercase tracking-widest mb-1.5">To</label>
            <input type="datetime-local" value={toDT} onChange={e => setToDT(e.target.value)} className="w-full rounded-xl px-3 py-2 text-white text-xs outline-none" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)", colorScheme: "dark" }} />
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
            <AlertTriangle size={13} className="text-red-400" />
            <span className="text-red-300 text-xs">{error}</span>
          </div>
        )}

        <button onClick={search} disabled={loading} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-sm font-bold transition-all" style={{ background: loading ? "rgba(30,41,59,0.6)" : "linear-gradient(135deg, #0e7490, #0891b2)", border: "1px solid rgba(6,182,212,0.4)", cursor: loading ? "not-allowed" : "pointer" }}>
          {loading ? <><Loader2 size={14} className="animate-spin" /> Searching…</> : <><Search size={14} /> Search Guardian Network</>}
        </button>
      </div>

      {/* Results */}
      {results !== null && (
        <div style={{ borderTop: "1px solid rgba(51,65,85,0.5)" }}>
          <div className="px-5 py-3 flex items-center gap-2">
            <UserCheck size={13} className="text-cyan-400" />
            <span className="text-white text-sm font-semibold">{results.length} Guardian{results.length !== 1 ? "s" : ""} Found</span>
            {results.length > 0 && <span className="text-slate-500 text-xs ml-2">within {parseInt(radius) >= 1000 ? `${parseInt(radius)/1000}km` : `${radius}m`}</span>}
          </div>

          {results.length === 0 ? (
            <p className="text-slate-600 text-sm text-center py-8 px-5">No ROKNE users detected in the specified area during the time window.</p>
          ) : (
            <div className="px-5 pb-3 space-y-2">
              {results.map(hit => (
                <div key={hit.userId} onClick={() => toggleSelect(hit.userId)} className="flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all" style={{ background: selected.has(hit.userId) ? "rgba(6,182,212,0.12)" : "rgba(15,23,42,0.6)", border: `1px solid ${selected.has(hit.userId) ? "rgba(6,182,212,0.4)" : "rgba(51,65,85,0.5)"}` }}>
                  <div className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: selected.has(hit.userId) ? "#0891b2" : "rgba(51,65,85,0.6)", border: `1px solid ${selected.has(hit.userId) ? "#0891b2" : "rgba(71,85,105,0.5)"}` }}>
                    {selected.has(hit.userId) && <CheckCircle2 size={11} className="text-white" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-xs font-semibold truncate">{hit.name ?? "Anonymous Guardian"}</p>
                    <p className="text-slate-500 text-xs truncate">{hit.email ?? "No email"}</p>
                  </div>
                  <div className="text-right flex-shrink-0 space-y-0.5">
                    <p className="text-cyan-400 text-xs font-mono">{Math.round(hit.distanceMeters)}m away</p>
                    <p className="text-slate-500 text-xs">{hit.hitCount} event{hit.hitCount !== 1 ? "s" : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Alert composer */}
          {selected.size > 0 && (
            <div className="mx-5 mb-5 rounded-xl overflow-hidden" style={{ border: "1px solid rgba(6,182,212,0.3)", background: "rgba(6,182,212,0.05)" }}>
              <div className="flex items-center gap-2 px-4 py-2.5" style={{ borderBottom: "1px solid rgba(51,65,85,0.4)" }}>
                <Send size={12} className="text-cyan-400" />
                <span className="text-cyan-300 text-xs font-bold">Send Guardian Alert — {selected.size} selected</span>
              </div>
              <div className="p-4 space-y-3">
                <textarea value={alertMsg} onChange={e => setAlertMsg(e.target.value)} rows={3} className="w-full rounded-xl px-3 py-2.5 text-white text-xs outline-none resize-none" style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }} />
                {alertResult && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: alertResult.failed > 0 ? "rgba(245,158,11,0.1)" : "rgba(16,185,129,0.1)", border: `1px solid ${alertResult.failed > 0 ? "rgba(245,158,11,0.3)" : "rgba(16,185,129,0.3)"}` }}>
                    <CheckCircle2 size={12} className={alertResult.failed > 0 ? "text-amber-400" : "text-emerald-400"} />
                    <span className="text-xs" style={{ color: alertResult.failed > 0 ? "#fbbf24" : "#34d399" }}>
                      {alertResult.sent} sent · {alertResult.failed} failed
                    </span>
                  </div>
                )}
                <button onClick={sendAlert} disabled={alertLoading || !alertMsg.trim()} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-xs font-bold" style={{ background: alertLoading ? "rgba(30,41,59,0.6)" : "linear-gradient(135deg, #0e7490, #0891b2)", border: "1px solid rgba(6,182,212,0.4)", cursor: alertLoading ? "not-allowed" : "pointer" }}>
                  {alertLoading ? <><Loader2 size={11} className="animate-spin" /> Sending…</> : <><Send size={11} /> Dispatch SMS Alert</>}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export function Confidential() {
  const [, navigate] = useLocation();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [grantedPasscode, setGrantedPasscode] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [searchReason, setSearchReason] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [activeCase, setActiveCase] = useState<CaseFile | null>(null);
  const [activeCaseUserId, setActiveCaseUserId] = useState<string | null>(null);
  const [caseLoading, setCaseLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [showAudit, setShowAudit] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: auditLogs = [] } = useQuery<AuditLog[]>({
    queryKey: ["confidential-audit"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/confidential/audit`, { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
    enabled: isAuthorized && showAudit,
  });

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setSearchResults(null); return; }
    setSearchLoading(true);
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/search?q=${encodeURIComponent(q)}&reason=${encodeURIComponent(searchReason || "Search")}`, { credentials: "include" });
      if (r.ok) setSearchResults(await r.json());
    } finally { setSearchLoading(false); }
  }, [searchReason]);

  function handleSearchInput(val: string) {
    setSearchQ(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 400);
  }

  async function openCase(userId: string) {
    setCaseLoading(true); setActiveCaseUserId(userId); setActiveCase(null);
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/case/${userId}?reason=${encodeURIComponent(searchReason || "Evidence review")}`, { credentials: "include" });
      if (r.ok) setActiveCase(await r.json());
    } finally { setCaseLoading(false); }
  }

  async function exportCase(userId: string) {
    setExportLoading(true);
    try {
      const r = await fetch(`${BASE}/api/admin/confidential/export/${userId}`, { credentials: "include" });
      if (r.ok) {
        const blob = await r.blob();
        const cd = r.headers.get("Content-Disposition") ?? "";
        const name = cd.match(/filename="([^"]+)"/)?.[1] ?? `ROKNE_Evidence_${userId.slice(0, 8)}.txt`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = name; a.click();
        URL.revokeObjectURL(url);
      }
    } finally { setExportLoading(false); }
  }

  if (!isAuthorized) {
    return (
      <div>
        <div className="absolute top-4 left-4 z-50">
          <button onClick={() => navigate("/admin")} className="flex items-center gap-2 text-slate-500 hover:text-slate-300 text-xs transition-colors">
            <ArrowLeft size={14} /> Back to Admin
          </button>
        </div>
        <AccessBarrier onGranted={(pc) => { setIsAuthorized(true); setGrantedPasscode(pc); }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16" style={{ background: "radial-gradient(ellipse at top, rgba(127,29,29,0.12) 0%, #0f172a 40%)" }}>

      {/* Topbar */}
      <div className="flex items-center gap-4 px-6 py-4 sticky top-0 z-40" style={{ background: "rgba(15,23,42,0.95)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(127,29,29,0.4)" }}>
        <button onClick={() => navigate("/admin")} className="rounded-xl p-2 text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="absolute inset-0 rounded-xl animate-pulse" style={{ background: "rgba(239,68,68,0.3)", filter: "blur(8px)" }} />
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl" style={{ background: "linear-gradient(135deg, #7f1d1d, #b91c1c)", border: "1px solid rgba(239,68,68,0.5)" }}>
              <Gavel size={18} className="text-red-200" />
            </div>
          </div>
          <div>
            <p className="text-white font-black text-sm tracking-widest uppercase" style={{ fontFamily: "Montserrat, sans-serif", letterSpacing: "0.2em" }}>CONFIDENTIAL</p>
            <p className="text-red-400/70 text-xs">Evidence & Legal Compliance — Access Authorized</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)" }}>
            <div className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
            <span className="text-red-300 text-xs font-medium">Session Logged</span>
          </div>
          <button onClick={() => setShowAudit(v => !v)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-slate-400 hover:text-white text-xs transition-colors" style={{ background: "rgba(30,41,59,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>
            <Activity size={12} /> Audit Trail
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">

        {/* Audit Trail panel */}
        {showAudit && (
          <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(127,29,29,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
            <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: "1px solid rgba(239,68,68,0.2)" }}>
              <div className="flex items-center gap-2">
                <Activity size={15} className="text-red-400" />
                <span className="text-white font-semibold text-sm">Confidential Access Audit Trail</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold text-red-300" style={{ background: "rgba(239,68,68,0.12)" }}>{auditLogs.length}</span>
              </div>
              <button onClick={() => setShowAudit(false)}><X size={16} className="text-slate-500 hover:text-white" /></button>
            </div>
            <div className="p-4 space-y-2 max-h-64 overflow-y-auto">
              {auditLogs.length === 0
                ? <p className="text-slate-600 text-xs italic text-center py-4">No audit events yet.</p>
                : auditLogs.map(l => (
                  <div key={l.id} className="flex items-start gap-3 px-3 py-2.5 rounded-xl" style={{ background: "rgba(15,23,42,0.5)" }}>
                    <Shield size={13} className="text-red-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-white text-xs font-semibold">{l.adminName ?? "Admin"}</span>
                        <span className="text-slate-500 text-xs">{fmtDate(l.createdAt)}</span>
                        {l.targetQuery && <span className="text-red-400 text-xs font-mono truncate">→ {l.targetQuery}</span>}
                      </div>
                      <p className="text-slate-400 text-xs mt-0.5 truncate">{l.reason}</p>
                      {l.ipAddress && <p className="text-slate-600 text-xs font-mono">{l.ipAddress}</p>}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Search & Reason */}
        <div className="rounded-3xl p-6" style={{ background: "rgba(30,41,59,0.5)", border: "1px solid rgba(127,29,29,0.35)" }}>
          <div className="flex items-center gap-3 mb-5">
            <Search size={16} className="text-red-400" />
            <h2 className="text-white font-semibold">Evidence Search</h2>
            <span className="text-slate-500 text-xs">Search by license plate, serial ID, name, or transaction ID</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="md:col-span-2">
              <input
                type="text"
                value={searchReason}
                onChange={e => setSearchReason(e.target.value)}
                placeholder="Legal case / request reason"
                className="w-full rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm outline-none focus:ring-2 transition-all"
                style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }}
              />
            </div>
            <div className="md:col-span-3 relative">
              <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQ}
                onChange={e => handleSearchInput(e.target.value)}
                placeholder="Plate number, serial ID, transaction ID, name…"
                className="w-full pl-10 pr-4 rounded-xl py-3 text-white placeholder-slate-600 text-sm outline-none focus:ring-2 transition-all"
                style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)" }}
              />
              {searchLoading && <Loader2 size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-red-400 animate-spin" />}
            </div>
          </div>

          {/* Search results */}
          {searchResults && (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {searchResults.users.length > 0 && (
                <div>
                  <p className="text-slate-500 text-xs uppercase tracking-widest mb-2 font-medium">Matched Subjects ({searchResults.users.length})</p>
                  <div className="space-y-2">
                    {searchResults.users.map(u => (
                      <button key={u.id} onClick={() => openCase(u.id)} className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all hover:bg-red-900/10" style={{ background: "rgba(15,23,42,0.5)", border: `1px solid ${activeCaseUserId === u.id ? "rgba(239,68,68,0.5)" : "rgba(51,65,85,0.5)"}` }}>
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(127,29,29,0.4)" }}>
                          <User size={14} className="text-red-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-xs font-medium truncate">{u.name ?? "Unknown"}</p>
                          <p className="text-slate-500 text-xs truncate">{u.email}</p>
                        </div>
                        {u.deletedAt && <span className="text-xs font-bold text-amber-400 flex-shrink-0">HOLD</span>}
                        <ChevronRight size={14} className="text-slate-600 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {searchResults.vehicles.length > 0 && (
                <div>
                  <p className="text-slate-500 text-xs uppercase tracking-widest mb-2 font-medium">Matched Vehicles ({searchResults.vehicles.length})</p>
                  <div className="space-y-2">
                    {searchResults.vehicles.map(v => (
                      <button key={v.id} onClick={() => openCase((searchResults.users.find(() => true)?.id) ?? "")} className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all hover:bg-red-900/10" style={{ background: "rgba(15,23,42,0.5)", border: "1px solid rgba(51,65,85,0.5)" }}>
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(127,29,29,0.4)" }}>
                          <Car size={14} className="text-red-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-xs font-mono font-bold truncate">{v.plateNumber}</p>
                          <p className="text-slate-500 text-xs truncate">{v.year} {v.make} {v.model}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {searchResults.orders.length > 0 && (
                <div>
                  <p className="text-slate-500 text-xs uppercase tracking-widest mb-2 font-medium">Matched Transactions ({searchResults.orders.length})</p>
                  <div className="space-y-2">
                    {searchResults.orders.map(o => (
                      <div key={o.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ background: "rgba(15,23,42,0.5)", border: "1px solid rgba(51,65,85,0.5)" }}>
                        <Package size={14} className="text-red-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-xs font-mono truncate">{o.serialId ?? o.id.slice(0, 16) + "…"}</p>
                          <p className="text-slate-500 text-xs">{o.status.toUpperCase()} · {fmtDate(o.createdAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {searchResults.users.length === 0 && searchResults.vehicles.length === 0 && searchResults.orders.length === 0 && (
                <div className="md:col-span-3 text-center py-8">
                  <Search size={28} className="text-slate-700 mx-auto mb-2" />
                  <p className="text-slate-500 text-sm">No records found for "{searchQ}"</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Case loading */}
        {caseLoading && (
          <div className="flex items-center justify-center py-12 gap-3">
            <Loader2 size={20} className="text-red-400 animate-spin" />
            <span className="text-slate-400 text-sm">Loading case file…</span>
          </div>
        )}

        {/* Case File View */}
        {activeCase && !caseLoading && (
          <div className="space-y-5">
            {/* Case header */}
            <div className="rounded-3xl p-6" style={{ background: "linear-gradient(135deg, rgba(127,29,29,0.3) 0%, rgba(30,41,59,0.6) 100%)", border: "1px solid rgba(239,68,68,0.4)" }}>
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, #7f1d1d, #b91c1c)", border: "1px solid rgba(239,68,68,0.5)" }}>
                    <User size={24} className="text-red-200" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h2 className="text-white font-bold text-xl">{activeCase.user.name ?? "Unknown Subject"}</h2>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${activeCase.user.deletedAt ? "text-amber-300 bg-amber-900/30" : activeCase.user.status === "active" ? "text-emerald-300 bg-emerald-900/20" : "text-red-300 bg-red-900/20"}`}>
                        {activeCase.user.deletedAt ? "30-Day Hold" : activeCase.user.status}
                      </span>
                    </div>
                    <p className="text-red-300/70 text-sm">{activeCase.user.email}</p>
                    <p className="text-slate-500 text-xs mt-0.5">Case accessed: {fmtDate(activeCase.accessLoggedAt)}</p>
                  </div>
                </div>

                {activeCase.user.deletedAt && (
                  <div className="flex items-start gap-3 px-4 py-3 rounded-2xl" style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.4)" }}>
                    <AlertTriangle size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-amber-300 text-sm font-bold">Evidence Hold Active</p>
                      <p className="text-amber-400/70 text-xs">Data purges in <span className="font-bold text-amber-300">{daysUntilExpiry(activeCase.user.deletedAt)} days</span></p>
                      <p className="text-slate-500 text-xs">Requested deletion: {fmtDate(activeCase.user.deletedAt)}</p>
                    </div>
                  </div>
                )}

                <button
                  onClick={() => exportCase(activeCase.user.id)}
                  disabled={exportLoading}
                  className="flex items-center gap-2.5 px-6 py-3 rounded-2xl text-white font-bold text-sm transition-all"
                  style={{ background: exportLoading ? "rgba(30,41,59,0.6)" : "linear-gradient(135deg, #7f1d1d, #b91c1c)", border: "1px solid rgba(239,68,68,0.5)", boxShadow: exportLoading ? "none" : "0 0 20px rgba(239,68,68,0.2)", cursor: exportLoading ? "not-allowed" : "pointer" }}
                >
                  {exportLoading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  Generate Legal Evidence Packet
                </button>
              </div>

              {/* LE Access Token Generator */}
              <LeTokenGenerator userId={activeCase.user.id} licensePlate={activeCase.vehicles?.[0]?.licensePlate ?? undefined} />
            </div>

            {/* Case data grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Section icon={<User size={15} />} title="Subject Identity">
                <div>
                  <InfoRow label="Full Name" value={activeCase.user.name} />
                  <InfoRow label="Email" value={activeCase.user.email} mono />
                  <InfoRow label="Phone" value={activeCase.user.phone} mono />
                  <InfoRow label="Auth ID" value={activeCase.user.replitId} mono />
                  <InfoRow label="Account ID" value={activeCase.user.id} mono />
                  <InfoRow label="Registered" value={fmtDate(activeCase.user.createdAt)} />
                  <InfoRow label="Status" value={activeCase.user.status.toUpperCase()} />
                </div>
              </Section>

              <Section icon={<Heart size={15} />} title="Medical Information">
                {activeCase.medical ? (
                  <>
                    <InfoRow label="Blood Type" value={activeCase.medical.bloodType} />
                    <InfoRow label="Allergies" value={activeCase.medical.allergies} />
                    <InfoRow label="Critical Info" value={activeCase.medical.criticalInfo} />
                  </>
                ) : <p className="text-slate-600 text-xs italic">No medical information on file.</p>}
              </Section>

              <Section icon={<Car size={15} />} title="Registered Vehicles" badge={activeCase.vehicles.length}>
                {activeCase.vehicles.length === 0
                  ? <p className="text-slate-600 text-xs italic">No vehicles registered.</p>
                  : <div className="space-y-3">
                    {activeCase.vehicles.map(v => (
                      <div key={v.id} className="px-4 py-3 rounded-xl" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-white font-mono font-bold text-sm">{v.plateNumber}</span>
                          <span className="text-slate-400 text-xs">{v.year} {v.make} {v.model} · {v.color}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4">
                          <p className="text-slate-600 text-xs">ROKNE ID: <span className="text-slate-400 font-mono">{v.rokneId.slice(0, 12)}…</span></p>
                          <p className="text-slate-600 text-xs">Tag: <span className="text-slate-400 font-mono">{v.serialId ?? "No tag"}</span></p>
                        </div>
                      </div>
                    ))}
                  </div>}
              </Section>

              <Section icon={<Phone size={15} />} title="Emergency Contacts" badge={activeCase.emergencyContacts.length}>
                {activeCase.emergencyContacts.length === 0
                  ? <p className="text-slate-600 text-xs italic">No ICE contacts on file.</p>
                  : <div className="space-y-2">
                    {activeCase.emergencyContacts.map((c, i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: "rgba(15,23,42,0.6)", border: "1px solid rgba(51,65,85,0.5)" }}>
                        <Users size={14} className="text-red-400 flex-shrink-0" />
                        <div>
                          <p className="text-white text-xs font-medium">{c.name} <span className="text-slate-500">({c.relation})</span></p>
                          <p className="text-slate-400 text-xs font-mono">{c.phone}</p>
                        </div>
                      </div>
                    ))}
                  </div>}
              </Section>
            </div>

            {/* Tag orders */}
            {activeCase.orders.length > 0 && (
              <Section icon={<Package size={15} />} title="Tag Orders & Transactions" badge={activeCase.orders.length}>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        {["Transaction ID", "Serial", "Qty", "Status", "Ship Address", "Date"].map(h => (
                          <th key={h} className="text-left text-slate-500 uppercase tracking-widest font-medium pb-2 pr-4">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeCase.orders.map(o => (
                        <tr key={o.id}>
                          <td className="py-2 pr-4 font-mono text-slate-300">{o.id.slice(0, 16)}…</td>
                          <td className="py-2 pr-4 font-mono text-slate-400">{o.serialId ?? "—"}</td>
                          <td className="py-2 pr-4 text-slate-300">{o.qty}</td>
                          <td className="py-2 pr-4"><span className={`font-bold uppercase ${o.status === "shipped" ? "text-emerald-400" : o.status === "pending" ? "text-amber-400" : "text-red-400"}`}>{o.status}</span></td>
                          <td className="py-2 pr-4 text-slate-500 max-w-xs truncate">{o.shippingAddress ?? "—"}</td>
                          <td className="py-2 text-slate-500 whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Section>
            )}

            {/* Forensic Metadata (hidden by default) */}
            <ForensicMetadataCard logs={activeCase.interactionLogs} scanEvents={activeCase.scanHistory} />

            {/* Forensic Timeline */}
            <Section icon={<Clock size={15} />} title="Forensic Event Timeline" badge={activeCase.interactionLogs.length + activeCase.scanHistory.length}>
              <ForensicTimeline logs={activeCase.interactionLogs} scanEvents={activeCase.scanHistory} />
            </Section>

            {/* Incident Reconstruction Gantt Timeline */}
            <IncidentGanttTimeline interactionLogs={activeCase.interactionLogs} scanHistory={activeCase.scanHistory} />

            {/* Evidence Photo Archive */}
            {activeCaseUserId && <ImageArchive userId={activeCaseUserId} />}

            {/* Guardian Network Proximity Search */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <Globe size={14} className="text-cyan-400" />
                <span className="text-white font-semibold text-sm">Guardian Network Proximity Intelligence</span>
              </div>
              <GuardianSearch passcode={grantedPasscode} />
            </div>
          </div>
        )}

        {/* Empty state */}
        {!activeCase && !caseLoading && !searchResults && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ background: "rgba(127,29,29,0.2)", border: "1px solid rgba(239,68,68,0.2)" }}>
              <Search size={24} className="text-red-400/50" />
            </div>
            <p className="text-slate-500 text-sm font-medium">Search for a subject to open a case file</p>
            <p className="text-slate-700 text-xs mt-1">All queries are permanently logged in the audit trail</p>
          </div>
        )}
      </div>
    </div>
  );
}
