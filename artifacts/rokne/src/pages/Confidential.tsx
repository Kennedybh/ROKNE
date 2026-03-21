import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Gavel, Lock, Shield, Search, User, Car, FileText,
  MapPin, Clock, Download, ArrowLeft, Eye, EyeOff,
  AlertTriangle, CheckCircle2, Package, Phone, Heart,
  Activity, ChevronRight, Loader2, X, Users,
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

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function daysUntilExpiry(deletedAt: string) {
  const holdEnd = new Date(new Date(deletedAt).getTime() + 30 * 24 * 60 * 60 * 1000);
  return Math.max(0, Math.ceil((holdEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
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
function AccessBarrier({ onGranted }: { onGranted: () => void }) {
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
      if (r.ok) { onGranted(); }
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
        {/* Crest */}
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

        {/* Form card */}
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

/* ─── Scan History Map ───────────────────────────────────────────────────── */
function ScanHistoryMap({ events }: { events: ScanEvent[] }) {
  if (!events.length) return <p className="text-slate-600 text-xs italic">No scan events recorded.</p>;
  return (
    <div className="space-y-0 relative">
      <div className="absolute left-4 top-5 bottom-5 w-px" style={{ background: "linear-gradient(180deg, rgba(239,68,68,0.6), rgba(239,68,68,0.1))" }} />
      {events.map((e, i) => (
        <div key={e.id} className="flex items-start gap-4 relative pb-4">
          <div className="relative z-10 flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold text-white" style={{ background: i === 0 ? "#b91c1c" : "rgba(127,29,29,0.5)", border: `1px solid ${i === 0 ? "#ef4444" : "rgba(239,68,68,0.3)"}` }}>
            {i + 1}
          </div>
          <div className="flex-1 pt-1">
            <div className="flex items-center gap-2 mb-0.5">
              <MapPin size={11} className="text-red-400" />
              <span className="text-white text-xs font-semibold">{e.eventType.toUpperCase()} Event</span>
              {i === 0 && <span className="px-2 py-0.5 rounded-full text-xs font-bold text-red-300" style={{ background: "rgba(239,68,68,0.12)" }}>MOST RECENT</span>}
            </div>
            <p className="text-slate-400 text-xs">{e.message.slice(0, 120)}</p>
            <div className="flex items-center gap-4 mt-1">
              <span className="text-slate-600 text-xs font-mono">{e.ipAddress ?? "IP unavailable"}</span>
              <span className="text-slate-600 text-xs">{fmtDate(e.timestamp)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export function Confidential() {
  const [, navigate] = useLocation();
  const [isAuthorized, setIsAuthorized] = useState(false);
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
        <AccessBarrier onGranted={() => setIsAuthorized(true)} />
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
            <span className="text-slate-500 text-xs">Search by license plate, serial ID, or transaction ID</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="md:col-span-2">
              <input
                type="text"
                value={searchReason}
                onChange={e => setSearchReason(e.target.value)}
                placeholder="Legal case / request reason"
                className="w-full rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm outline-none focus:ring-2 transition-all"
                style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(51,65,85,0.6)", focusRingColor: "rgba(239,68,68,0.4)" }}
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
              {/* Matched users */}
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
              {/* Matched vehicles */}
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
              {/* Matched orders */}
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
          <div className="space-y-6">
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

                {/* Evidence preservation warning */}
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

                {/* Export button */}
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
            </div>

            {/* Case data grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Identity */}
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

              {/* Medical */}
              <Section icon={<Heart size={15} />} title="Medical Information">
                {activeCase.medical ? (
                  <>
                    <InfoRow label="Blood Type" value={activeCase.medical.bloodType} />
                    <InfoRow label="Allergies" value={activeCase.medical.allergies} />
                    <InfoRow label="Critical Info" value={activeCase.medical.criticalInfo} />
                  </>
                ) : <p className="text-slate-600 text-xs italic">No medical information on file.</p>}
              </Section>

              {/* Vehicles */}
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

              {/* Emergency contacts */}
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

            {/* Scan history map */}
            <Section icon={<MapPin size={15} />} title="Tag Scan & Bystander Location History" badge={activeCase.scanHistory.length}>
              {activeCase.scanHistory.length === 0
                ? <div className="text-center py-6"><MapPin size={24} className="text-slate-700 mx-auto mb-2" /><p className="text-slate-600 text-xs">No scan events linked to this subject's vehicles.</p></div>
                : <ScanHistoryMap events={activeCase.scanHistory} />}
            </Section>

            {/* Interaction logs */}
            <Section icon={<Activity size={15} />} title="Bystander & System Interaction Logs" badge={activeCase.interactionLogs.length}>
              {activeCase.interactionLogs.length === 0
                ? <p className="text-slate-600 text-xs italic text-center py-4">No interaction logs found.</p>
                : <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {activeCase.interactionLogs.map((l, i) => (
                    <div key={l.id} className="flex items-start gap-3 px-3 py-2.5 rounded-xl" style={{ background: "rgba(15,23,42,0.5)", border: "1px solid rgba(51,65,85,0.4)" }}>
                      <span className="text-slate-600 text-xs font-mono pt-0.5 flex-shrink-0">{String(i + 1).padStart(3, "0")}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="text-red-400 text-xs font-bold uppercase">{l.type}</span>
                          <span className="text-slate-500 text-xs">{fmtDate(l.createdAt)}</span>
                        </div>
                        <p className="text-slate-300 text-xs break-words">{l.message}</p>
                        {l.meta && <p className="text-slate-600 text-xs font-mono mt-0.5 truncate">{JSON.stringify(l.meta).slice(0, 120)}</p>}
                      </div>
                    </div>
                  ))}
                </div>}
            </Section>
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
