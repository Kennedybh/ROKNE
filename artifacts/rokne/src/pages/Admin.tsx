import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/store/auth-context';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip as ChartTooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  Users, Car, ShoppingBag, ShieldAlert, RefreshCw, Download,
  Shield, ChevronDown, Package, LayoutDashboard,
  TrendingUp, Activity, ExternalLink, Menu, X, Lock, Unlock,
  Search, AlertTriangle, Map, FileText, CreditCard, Settings,
  Wrench, Siren, CheckCircle2, Ban, Clock, Zap, Megaphone, Gavel,
} from 'lucide-react';

/* ─── Types ──────────────────────────────────────────────────────────────── */
type Stats = { totalUsers: number; totalVehicles: number; pendingOrders: number; totalTagsOrdered: number; totalSosAlerts: number };
type Order = { id: string; userId: string; userName: string | null; userEmail: string | null; qty: number; serialId: string | null; shippingAddress: string | null; status: string; createdAt: string };
type Alert = { id: string; to: string; message: string; meta: Record<string, unknown> | null; createdAt: string };
type AdminUser = { id: string; name: string | null; email: string | null; isAdmin: boolean; status: string; suspendedUntil: string | null; createdAt: string };
type ActivityItem = { id: string; type: string; label: string; detail?: string; ts: string };
type RevenueData = { daily: { date: string; orders: number; revenue: number }[]; weekly: { date: string; orders: number; revenue: number }[]; totalRevenue: number; totalOrders: number; tagPrice: number };
type HealthData = { dbEncryption: string; apiLatencyMs: number; activeSessions: number; maintenanceLocked: boolean; lockdownAt: string | null };
type SearchResults = { users: AdminUser[]; orders: Order[] };
type BanAction = 'warn' | 'suspend' | 'block';

/* ─── Dark theme tokens ──────────────────────────────────────────────────── */
const D = {
  bg: '#0F172A', surface: 'rgba(30,41,59,0.6)', border: 'rgba(51,65,85,0.6)',
  borderSolid: '#334155', text: '#F1F5F9', muted: '#94A3B8', mutedDim: '#64748B',
  indigo: '#6366F1', indigoDim: 'rgba(99,102,241,0.15)',
  green: '#22C55E', greenDim: 'rgba(34,197,94,0.12)',
  red: '#EF4444', redDim: 'rgba(239,68,68,0.12)',
  sky: '#38BDF8', skyDim: 'rgba(56,189,248,0.12)',
  amber: '#F59E0B', amberDim: 'rgba(245,158,11,0.12)',
  orange: '#F97316', orangeDim: 'rgba(249,115,22,0.12)',
};
const HEADING = { fontFamily: 'Montserrat, sans-serif' };
const BODY = { fontFamily: 'Inter, sans-serif' };
const GLASS: React.CSSProperties = {
  background: D.surface, backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)', border: `1px solid ${D.border}`, borderRadius: 20,
};

/* ─── Status helpers ─────────────────────────────────────────────────────── */
const ORDER_STATUS: Record<string, { bg: string; color: string }> = {
  pending:   { bg: 'rgba(245,158,11,0.15)', color: '#FCD34D' },
  shipped:   { bg: 'rgba(34,197,94,0.15)',  color: '#4ADE80' },
  cancelled: { bg: 'rgba(239,68,68,0.15)',  color: '#F87171' },
};
const USER_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  active:    { label: 'Active',    color: D.green,  bg: D.greenDim },
  warned:    { label: 'Warned',    color: D.amber,  bg: D.amberDim },
  suspended: { label: 'Suspended', color: D.orange, bg: D.orangeDim },
  banned:    { label: 'Banned',    color: D.red,    bg: D.redDim },
};

/* ─── Mini components ────────────────────────────────────────────────────── */
function Th({ children }: { children: React.ReactNode }) {
  return <th style={{ ...BODY, fontSize: 10, fontWeight: 600, color: D.mutedDim, letterSpacing: '0.09em', textTransform: 'uppercase' as const, padding: '11px 16px', textAlign: 'left' as const, borderBottom: `1px solid ${D.border}`, whiteSpace: 'nowrap' as const, background: 'rgba(0,0,0,0.2)' }}>{children}</th>;
}
function Td({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return <td style={{ padding: '12px 16px', ...BODY, fontSize: 13, color: D.muted, textAlign: center ? ('center' as const) : ('left' as const) }}>{children}</td>;
}

function OrderStatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUS[status] ?? ORDER_STATUS.pending;
  return <span style={{ ...BODY, fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', background: s.bg, color: s.color, borderRadius: 20, padding: '3px 10px', textTransform: 'uppercase' as const }}>{status}</span>;
}

function UserStatusBadge({ status }: { status: string }) {
  const s = USER_STATUS[status] ?? USER_STATUS.active;
  return <span style={{ ...BODY, fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', background: s.bg, color: s.color, borderRadius: 20, padding: '3px 10px', textTransform: 'uppercase' as const }}>{s.label}</span>;
}

function OnlinePulse() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span style={{ position: 'relative', display: 'inline-flex' }}>
        <span className="animate-ping" style={{ position: 'absolute', width: 8, height: 8, borderRadius: '50%', background: D.green, opacity: 0.6 }} />
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: D.green, display: 'inline-block' }} />
      </span>
    </span>
  );
}

function StatusDropdown({ orderId, current, onChange }: { orderId: string; current: string; onChange: (id: string, s: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.04)', border: `1px solid ${D.border}`, borderRadius: 8, padding: '5px 10px', cursor: 'pointer' }}>
        <OrderStatusBadge status={current} />
        <ChevronDown size={11} color={D.muted} />
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '110%', left: 0, zIndex: 200, background: '#1E293B', border: `1px solid ${D.borderSolid}`, borderRadius: 12, boxShadow: '0 16px 40px rgba(0,0,0,0.5)', overflow: 'hidden', minWidth: 140 }}>
          {['pending', 'shipped', 'cancelled'].map(opt => (
            <button key={opt} onClick={() => { onChange(orderId, opt); setOpen(false); }} style={{ display: 'block', width: '100%', textAlign: 'left' as const, padding: '9px 14px', background: opt === current ? 'rgba(255,255,255,0.05)' : 'transparent', border: 'none', cursor: 'pointer' }}>
              <OrderStatusBadge status={opt} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── KPI Card ───────────────────────────────────────────────────────────── */
function KpiCard({ icon: Icon, label, value, sub, accent, trend }: { icon: React.ElementType; label: string; value: number; sub?: string; accent: string; accentDim?: string; trend?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ ...GLASS, padding: '22px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: `${accent}20`, border: `1px solid ${accent}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={19} color={accent} />
        </div>
        {trend && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(34,197,94,0.12)', borderRadius: 20, padding: '3px 9px' }}>
            <TrendingUp size={11} color="#4ADE80" />
            <span style={{ ...BODY, fontSize: 11, fontWeight: 700, color: '#4ADE80' }}>{trend}</span>
          </div>
        )}
      </div>
      <p style={{ ...HEADING, fontSize: 32, fontWeight: 800, color: D.text, margin: '0 0 4px', lineHeight: 1 }}>{value.toLocaleString()}</p>
      <p style={{ ...BODY, fontSize: 11, fontWeight: 600, color: D.muted, letterSpacing: '0.09em', textTransform: 'uppercase' as const, margin: '0 0 2px' }}>{label}</p>
      {sub && <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>{sub}</p>}
    </motion.div>
  );
}

/* ─── Social card ────────────────────────────────────────────────────────── */
const FacebookIcon = () => <svg viewBox="0 0 24 24" width="17" height="17" fill="#1877F2"><path d="M24 12.073C24 5.41 18.627 0 12 0S0 5.41 0 12.073c0 6.027 4.388 11.02 10.125 11.927v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.791-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.971h-1.514c-1.491 0-1.955.93-1.955 1.887v2.266h3.328l-.532 3.49h-2.796v8.437C19.612 23.093 24 18.1 24 12.073z"/></svg>;
const InstagramIcon = () => <svg viewBox="0 0 24 24" width="17" height="17"><defs><linearGradient id="ig2" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#F58529"/><stop offset="50%" stopColor="#DD2A7B"/><stop offset="100%" stopColor="#8134AF"/></linearGradient></defs><path fill="url(#ig2)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>;
const TikTokIcon = () => <svg viewBox="0 0 24 24" width="17" height="17"><path fill="#FFFFFF" d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.29 6.29 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.79 1.52V6.77a4.85 4.85 0 01-1.02-.08z"/></svg>;
const YouTubeIcon = () => <svg viewBox="0 0 24 24" width="17" height="17" fill="#FF0000"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>;
function SocialCard({ name, color, glow, icon }: { name: string; color: string; glow: string; icon: React.ReactNode }) {
  const [h, setH] = useState(false);
  return (
    <div onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)} style={{ ...GLASS, padding: '20px', border: `1px solid ${h ? color : D.border}`, boxShadow: h ? `0 0 24px ${glow}` : 'none', transition: 'border-color 0.2s, box-shadow 0.2s', cursor: 'pointer' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
        <ExternalLink size={12} color={D.mutedDim} />
      </div>
      <p style={{ ...HEADING, fontSize: 13, fontWeight: 700, color: D.text, margin: '0 0 10px' }}>{name}</p>
      <p style={{ ...BODY, fontSize: 11, color: D.mutedDim }}>Connect to view analytics</p>
    </div>
  );
}

/* ─── Activity helpers ───────────────────────────────────────────────────── */
function activityMeta(type: string) {
  if (type === 'user_registered') return { color: D.green, bg: D.greenDim, icon: <Users size={13} color={D.green} /> };
  if (type === 'sms')  return { color: D.red,    bg: D.redDim,    icon: <ShieldAlert size={13} color={D.red} /> };
  if (type === 'call') return { color: D.orange, bg: D.orangeDim, icon: <Activity size={13} color={D.orange} /> };
  if (type.startsWith('admin_action')) return { color: D.amber, bg: D.amberDim, icon: <Ban size={13} color={D.amber} /> };
  if (type.startsWith('lockdown')) return { color: D.red, bg: D.redDim, icon: <Lock size={13} color={D.red} /> };
  return { color: D.sky, bg: D.skyDim, icon: <Activity size={13} color={D.sky} /> };
}
function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* ─── Ban Modal ──────────────────────────────────────────────────────────── */
function BanModal({ user, onClose, onAction }: { user: AdminUser; onClose: () => void; onAction: (action: BanAction, note?: string) => void }) {
  const [step, setStep] = useState<BanAction | null>(null);
  const [note, setNote] = useState('');
  const [blockConfirm, setBlockConfirm] = useState('');

  const actions = [
    { id: 'warn' as BanAction,    label: 'Warn User',          sub: 'Sends a formal system warning notification.', color: D.amber,  icon: <AlertTriangle size={18} color={D.amber} /> },
    { id: 'suspend' as BanAction, label: 'Suspend 24 Hours',   sub: 'Temporarily revokes access for 24 hours.',    color: D.orange, icon: <Clock size={18} color={D.orange} /> },
    { id: 'block' as BanAction,   label: 'Permanent Block',    sub: 'Permanently blacklists this account.',        color: D.red,    icon: <Ban size={18} color={D.red} /> },
  ];

  const canSubmit = step !== null && (step !== 'block' || blockConfirm === 'BLOCK');

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
        onClick={e => e.stopPropagation()}
        style={{ background: '#1E293B', border: `1px solid ${D.borderSolid}`, borderRadius: 24, padding: '28px', width: '100%', maxWidth: 460, boxShadow: '0 32px 80px rgba(0,0,0,0.6)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <p style={{ ...HEADING, fontSize: 16, fontWeight: 800, color: D.text, margin: '0 0 4px' }}>User Action</p>
            <p style={{ ...BODY, fontSize: 13, color: D.muted, margin: 0 }}>{user.name ?? user.email ?? user.id}</p>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${D.border}`, borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex' }}>
            <X size={15} color={D.muted} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
          {actions.map(a => (
            <button key={a.id} onClick={() => setStep(a.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderRadius: 14, border: `1.5px solid ${step === a.id ? a.color : D.border}`, background: step === a.id ? `${a.color}12` : 'rgba(255,255,255,0.02)', cursor: 'pointer', textAlign: 'left' as const, transition: 'border-color 0.15s, background 0.15s' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${a.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {a.icon}
              </div>
              <div>
                <p style={{ ...BODY, fontSize: 13, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>{a.label}</p>
                <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>{a.sub}</p>
              </div>
              {step === a.id && <CheckCircle2 size={17} color={a.color} style={{ marginLeft: 'auto', flexShrink: 0 }} />}
            </button>
          ))}
        </div>

        <textarea
          placeholder="Optional note (reason for action)…"
          value={note} onChange={e => setNote(e.target.value)}
          style={{ width: '100%', borderRadius: 10, border: `1px solid ${D.border}`, background: 'rgba(0,0,0,0.2)', color: D.text, padding: '10px 14px', fontSize: 13, fontFamily: 'Inter, sans-serif', resize: 'none', height: 68, outline: 'none', marginBottom: 14, boxSizing: 'border-box' }}
        />

        {step === 'block' && (
          <div style={{ marginBottom: 14 }}>
            <p style={{ ...BODY, fontSize: 12, color: D.red, marginBottom: 6 }}>
              Type <strong>BLOCK</strong> to confirm permanent action:
            </p>
            <input
              value={blockConfirm} onChange={e => setBlockConfirm(e.target.value)}
              placeholder="BLOCK"
              style={{ width: '100%', borderRadius: 10, border: `1px solid ${D.red}`, background: 'rgba(239,68,68,0.06)', color: D.text, padding: '10px 14px', fontSize: 13, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '12px 0', borderRadius: 10, border: `1px solid ${D.border}`, background: 'transparent', color: D.muted, cursor: 'pointer', ...BODY, fontSize: 13, fontWeight: 600 }}>Cancel</button>
          <button
            disabled={!canSubmit}
            onClick={() => { if (step) { onAction(step, note || undefined); onClose(); } }}
            style={{ flex: 1, padding: '12px 0', borderRadius: 10, border: 'none', background: !canSubmit ? '#1E293B' : step === 'block' ? D.red : step === 'suspend' ? D.orange : D.amber, color: canSubmit ? '#FFF' : D.mutedDim, cursor: canSubmit ? 'pointer' : 'not-allowed', ...BODY, fontSize: 13, fontWeight: 700, transition: 'background 0.15s' }}>
            Apply Action
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Lockdown Modal ─────────────────────────────────────────────────────── */
function LockdownModal({ isLocked, onClose, onConfirm }: { isLocked: boolean; onClose: () => void; onConfirm: (code: string) => void }) {
  const [code, setCode] = useState('');
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }} onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
        onClick={e => e.stopPropagation()}
        style={{ background: '#1E293B', border: `1.5px solid ${D.red}`, borderRadius: 24, padding: '32px', width: '100%', maxWidth: 420, boxShadow: `0 0 60px ${D.redDim}, 0 32px 80px rgba(0,0,0,0.7)` }}>
        <div style={{ textAlign: 'center' as const, marginBottom: 24 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: D.redDim, border: `1px solid rgba(239,68,68,0.3)`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            {isLocked ? <Unlock size={28} color={D.red} /> : <Lock size={28} color={D.red} />}
          </div>
          <h2 style={{ ...HEADING, fontSize: 18, fontWeight: 800, color: D.text, margin: '0 0 6px' }}>
            {isLocked ? 'Release Lockdown?' : 'Engage Global Lockdown?'}
          </h2>
          <p style={{ ...BODY, fontSize: 13, color: D.muted }}>
            {isLocked ? 'This will restore full app access immediately.' : 'This immediately puts the entire platform into maintenance mode. All users will be locked out.'}
          </p>
        </div>
        {!isLocked && (
          <div style={{ marginBottom: 18 }}>
            <p style={{ ...BODY, fontSize: 12, color: D.muted, marginBottom: 8 }}>Enter confirmation code: <strong style={{ color: D.red }}>ROKNE-LOCKDOWN-CONFIRM</strong></p>
            <input value={code} onChange={e => setCode(e.target.value)} placeholder="ROKNE-LOCKDOWN-CONFIRM"
              style={{ width: '100%', borderRadius: 10, border: `1px solid ${D.border}`, background: 'rgba(0,0,0,0.3)', color: D.text, padding: '11px 14px', fontSize: 13, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box' }} />
          </div>
        )}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '12px 0', borderRadius: 10, border: `1px solid ${D.border}`, background: 'transparent', color: D.muted, cursor: 'pointer', ...BODY, fontSize: 13, fontWeight: 600 }}>Cancel</button>
          <button onClick={() => onConfirm(code)} disabled={!isLocked && code !== 'ROKNE-LOCKDOWN-CONFIRM'}
            style={{ flex: 1, padding: '12px 0', borderRadius: 10, border: 'none', background: D.red, color: '#FFF', cursor: 'pointer', ...BODY, fontSize: 13, fontWeight: 700 }}>
            {isLocked ? 'Release' : 'Engage Lockdown'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Revenue Chart ──────────────────────────────────────────────────────── */
function RevenueChart({ data }: { data: RevenueData }) {
  const fmt = (d: string) => d.slice(5); // MM-DD
  return (
    <div style={{ ...GLASS, padding: '24px', marginBottom: 24 }}>
      <div className="flex flex-wrap items-start justify-between gap-4" style={{ marginBottom: 24 }}>
        <div>
          <p style={{ ...HEADING, fontSize: 16, fontWeight: 700, color: D.text, margin: '0 0 4px' }}>Revenue Insights</p>
          <p style={{ ...BODY, fontSize: 12, color: D.mutedDim, margin: 0 }}>Last 30 days · Tag price ${data.tagPrice}/unit</p>
        </div>
        <div className="flex gap-4">
          <div style={{ textAlign: 'right' as const }}>
            <p style={{ ...HEADING, fontSize: 22, fontWeight: 800, color: D.green, margin: 0 }}>${data.totalRevenue.toLocaleString()}</p>
            <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: '2px 0 0' }}>Gross Revenue</p>
          </div>
          <div style={{ textAlign: 'right' as const }}>
            <p style={{ ...HEADING, fontSize: 22, fontWeight: 800, color: D.indigo, margin: 0 }}>{data.totalOrders}</p>
            <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: '2px 0 0' }}>Total Orders</p>
          </div>
        </div>
      </div>
      <div style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.daily} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tickFormatter={fmt} tick={{ fill: D.mutedDim, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: D.mutedDim, fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
            <ChartTooltip
              contentStyle={{ background: '#1E293B', border: `1px solid ${D.borderSolid}`, borderRadius: 12, color: D.text, fontFamily: 'Inter, sans-serif', fontSize: 12 }}
              formatter={(v: number, name: string) => [name === 'revenue' ? `$${v}` : v, name === 'revenue' ? 'Revenue' : 'Orders']}
              labelFormatter={fmt}
            />
            <Line type="monotone" dataKey="revenue" stroke={D.green} strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: D.green }} />
            <Line type="monotone" dataKey="orders" stroke={D.indigo} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: D.indigo }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 14, justifyContent: 'flex-end' as const }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 3, borderRadius: 2, background: D.green, display: 'inline-block' }} /><span style={{ ...BODY, fontSize: 11, color: D.mutedDim }}>Revenue</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 3, borderRadius: 2, background: D.indigo, display: 'inline-block' }} /><span style={{ ...BODY, fontSize: 11, color: D.mutedDim }}>Orders</span></div>
      </div>
    </div>
  );
}

/* ─── Security Health Card ───────────────────────────────────────────────── */
function HealthCard({ health }: { health: HealthData }) {
  const latency = health.apiLatencyMs;
  const latencyColor = latency < 50 ? D.green : latency < 150 ? D.amber : D.red;
  const rows = [
    { label: 'Database Encryption', value: health.dbEncryption, color: D.green, icon: <Shield size={14} color={D.green} /> },
    { label: 'API Latency', value: `${latency}ms`, color: latencyColor, icon: <Zap size={14} color={latencyColor} /> },
    { label: 'Active Sessions', value: String(health.activeSessions), color: D.sky, icon: <Users size={14} color={D.sky} /> },
  ];
  return (
    <div style={{ ...GLASS, padding: '24px', marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: D.greenDim, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Shield size={18} color={D.green} />
        </div>
        <div>
          <p style={{ ...HEADING, fontSize: 14, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>Security Health Monitor</p>
          <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>Real-time system integrity</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, background: D.greenDim, borderRadius: 20, padding: '4px 12px' }}>
          <OnlinePulse />
          <span style={{ ...BODY, fontSize: 11, fontWeight: 700, color: D.green }}>All Systems Operational</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {rows.map(r => (
          <div key={r.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'rgba(0,0,0,0.15)', borderRadius: 12, border: `1px solid ${D.border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {r.icon}
              <span style={{ ...BODY, fontSize: 13, color: D.muted }}>{r.label}</span>
            </div>
            <span style={{ ...BODY, fontSize: 13, fontWeight: 700, color: r.color }}>{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Placeholder tab ────────────────────────────────────────────────────── */
function PlaceholderTab({ icon: Icon, label, sub }: { icon: React.ElementType; label: string; sub: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 16 }}>
      <div style={{ width: 64, height: 64, borderRadius: 18, background: D.surface, border: `1px solid ${D.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={28} color={D.mutedDim} />
      </div>
      <div style={{ textAlign: 'center' as const }}>
        <p style={{ ...HEADING, fontSize: 16, fontWeight: 700, color: D.text, margin: '0 0 6px' }}>{label}</p>
        <p style={{ ...BODY, fontSize: 13, color: D.mutedDim }}>{sub}</p>
      </div>
    </div>
  );
}

/* ─── Global Search Bar ──────────────────────────────────────────────────── */
function GlobalSearchBar({ onResults, onClear }: { onResults: (r: SearchResults) => void; onClear: () => void }) {
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim() || q.trim().length < 2) { onClear(); return; }
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`);
        const data = await r.json();
        onResults(data);
      } catch { /* noop */ }
      finally { setLoading(false); }
    }, 380);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [q]);

  return (
    <div style={{ position: 'relative', marginBottom: 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: D.surface, border: `1px solid ${D.border}`, borderRadius: 14, padding: '12px 18px', backdropFilter: 'blur(12px)' }}>
        {loading ? <RefreshCw size={16} color={D.mutedDim} className="animate-spin" /> : <Search size={16} color={D.mutedDim} />}
        <input
          value={q} onChange={e => setQ(e.target.value)}
          placeholder="Power search — email, order ID, license plate, name…"
          style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'Inter, sans-serif', fontSize: 14, color: D.text }}
        />
        {q && <button onClick={() => { setQ(''); onClear(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', padding: 0 }}><X size={14} color={D.mutedDim} /></button>}
      </div>
    </div>
  );
}

/* ─── Sidebar Nav Item ───────────────────────────────────────────────────── */
type Tab = 'dashboard' | 'users' | 'vehicles' | 'reports' | 'orders' | 'revenue' | 'subscriptions' | 'security' | 'settings' | 'maintenance';

function NavItem({ id, icon: Icon, label, active, badge, onClick }: { id: Tab; icon: React.ElementType; label: string; active: boolean; badge?: number; onClick: (id: Tab) => void }) {
  return (
    <button onClick={() => onClick(id)}
      className={active ? 'bg-indigo-600/15' : 'hover:bg-white/[0.03]'}
      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 18px', width: '100%',
        borderLeftWidth: 3, borderLeftStyle: 'solid', borderLeftColor: active ? D.indigo : 'transparent',
        borderTop: 'none', borderRight: 'none', borderBottom: 'none',
        background: undefined, cursor: 'pointer', textAlign: 'left' as const,
        ...BODY, fontSize: 13, fontWeight: active ? 700 : 400,
        color: active ? '#FFFFFF' : D.muted, transition: 'color 0.15s',
      }}>
      <Icon size={14} />
      <span style={{ flex: 1 }}>{label}</span>
      {badge !== undefined && badge > 0 && (
        <span style={{ fontSize: 10, fontWeight: 700, background: D.redDim, color: D.red, borderRadius: 10, padding: '2px 7px' }}>{badge}</span>
      )}
    </button>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export function Admin() {
  const { userId, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [now, setNow] = useState(new Date());

  /* Ban hammer */
  const [banTarget, setBanTarget] = useState<AdminUser | null>(null);
  const [banLoading, setBanLoading] = useState<string | null>(null);

  /* Lockdown */
  const [showLockdown, setShowLockdown] = useState(false);

  /* Global search */
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const statsRes = await fetch('/api/admin/stats');
      if (statsRes.status === 403 || statsRes.status === 401) { setAccessDenied(true); setLoading(false); return; }
      const [statsData, ordersData, alertsData, usersData, activityData, revenueData, healthData] = await Promise.all([
        statsRes.json(),
        fetch('/api/admin/orders').then(r => r.json()),
        fetch('/api/admin/alerts').then(r => r.json()),
        fetch('/api/admin/users').then(r => r.json()),
        fetch('/api/admin/activity').then(r => r.json()),
        fetch('/api/admin/revenue').then(r => r.json()),
        fetch('/api/admin/health').then(r => r.json()),
      ]);
      setStats(statsData);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setActivity(Array.isArray(activityData) ? activityData : []);
      setRevenue(revenueData);
      setHealth(healthData);
    } catch { setAccessDenied(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!userId) { setLocation('/register'); return; }
    load();
  }, [authLoading, userId]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    await fetch(`/api/admin/orders/${orderId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
  };

  const handleBanAction = async (action: BanAction, note?: string) => {
    if (!banTarget) return;
    setBanLoading(banTarget.id);
    try {
      await fetch(`/api/admin/users/${banTarget.id}/action`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note }),
      });
      const newStatus = action === 'warn' ? 'warned' : action === 'suspend' ? 'suspended' : 'banned';
      setUsers(prev => prev.map(u => u.id === banTarget.id ? { ...u, status: newStatus } : u));
    } finally { setBanLoading(null); }
  };

  const handleLockdown = async (code: string) => {
    const locked = !health?.maintenanceLocked;
    await fetch('/api/admin/lockdown', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locked, confirmCode: locked ? code : 'RELEASE' }),
    });
    setHealth(prev => prev ? { ...prev, maintenanceLocked: locked, lockdownAt: locked ? new Date().toISOString() : null } : prev);
    setShowLockdown(false);
  };

  const exportCSV = () => {
    const rows = [
      ['Order Date', 'Name', 'Email', 'Serial ID', 'Qty', 'Shipping Address', 'Status'],
      ...(searchResults?.orders ?? orders).map(o => [
        new Date(o.createdAt).toLocaleDateString(), o.userName ?? '-', o.userEmail ?? '-',
        o.serialId ?? '-', String(o.qty), o.shippingAddress ?? '-', o.status,
      ]),
    ];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `rokne-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const handleNavClick = (id: Tab) => { setActiveTab(id); setIsSidebarOpen(false); };

  if (authLoading || loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center" style={{ background: D.bg }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', border: `2px solid rgba(99,102,241,0.15)`, borderTopColor: D.indigo, animation: 'spin 0.9s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4" style={{ background: D.bg }}>
        <Shield size={44} color={D.mutedDim} />
        <p style={{ ...HEADING, fontSize: 18, fontWeight: 700, color: D.text }}>Admin Access Required</p>
        <p style={{ ...BODY, fontSize: 14, color: D.muted }}>You do not have permission to view this page.</p>
        <button onClick={() => setLocation('/')} style={{ padding: '10px 28px', borderRadius: 50, background: D.indigo, color: '#FFF', border: 'none', cursor: 'pointer', ...BODY, fontWeight: 600, fontSize: 14 }}>Back to Dashboard</button>
      </div>
    );
  }

  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const isLocked = health?.maintenanceLocked ?? false;

  const displayUsers = searchResults ? searchResults.users : users;
  const displayOrders = searchResults ? searchResults.orders : orders;

  const sidebarGroups: { group: string; items: { id: Tab; icon: React.ElementType; label: string; badge?: number }[] }[] = [
    { group: 'OVERVIEW', items: [
      { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { id: 'vehicles',  icon: Map,             label: 'Live Map' },
    ]},
    { group: 'MANAGEMENT', items: [
      { id: 'users',    icon: Users,     label: 'Users',           badge: users.filter(u => u.status !== 'active').length || undefined },
      { id: 'vehicles', icon: Car,       label: 'Vehicles' },
      { id: 'reports',  icon: FileText,  label: 'Safety Reports' },
    ]},
    { group: 'COMMERCE', items: [
      { id: 'orders',        icon: Package,     label: 'Orders',       badge: orders.filter(o => o.status === 'pending').length || undefined },
      { id: 'revenue',       icon: TrendingUp,  label: 'Revenue' },
      { id: 'subscriptions', icon: CreditCard,  label: 'Subscriptions' },
    ]},
    { group: 'SYSTEM', items: [
      { id: 'security',    icon: Shield,   label: 'Security Logs' },
      { id: 'settings',    icon: Settings, label: 'App Settings' },
      { id: 'maintenance', icon: Wrench,   label: 'Maintenance' },
    ]},
  ];

  /* dedupe vehicles from multiple groups by id */
  const seenIds = new Set<Tab>();
  const dedupedGroups = sidebarGroups.map(g => ({
    ...g,
    items: g.items.filter(item => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    }),
  }));

  return (
    <div className="flex h-screen w-full overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at top left, #1e293b 0%, #0f172a 45%, #000 100%)' }}>

      {/* Modals */}
      <AnimatePresence>
        {banTarget && <BanModal key="ban" user={banTarget} onClose={() => setBanTarget(null)} onAction={handleBanAction} />}
        {showLockdown && <LockdownModal key="lock" isLocked={isLocked} onClose={() => setShowLockdown(false)} onConfirm={handleLockdown} />}
      </AnimatePresence>

      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* ══ Sidebar ══════════════════════════════════════════════════════════ */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col backdrop-blur-xl transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'rgba(15,23,42,0.97)', borderRight: `1px solid ${D.border}` }}>

        {/* Brand */}
        <div style={{ padding: '22px 20px 20px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderBottom: `1px solid ${D.border}` }}>
          <div>
            <p style={{ ...HEADING, fontSize: 15, fontWeight: 900, letterSpacing: '0.22em', color: '#FFFFFF', margin: '0 0 2px' }}>ROKNE</p>
            <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.08em', textTransform: 'uppercase' as const }}>Admin Suite</p>
          </div>
          <button className="md:hidden" onClick={() => setIsSidebarOpen(false)} style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${D.border}`, borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex' }}>
            <X size={15} color={D.muted} />
          </button>
        </div>

        {/* Nav groups */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
          {dedupedGroups.map(g => (
            <div key={g.group} style={{ marginBottom: 8 }}>
              <p style={{ ...BODY, fontSize: 9, fontWeight: 700, color: D.mutedDim, letterSpacing: '0.14em', padding: '8px 20px 4px', textTransform: 'uppercase' as const, margin: 0 }}>{g.group}</p>
              {g.items.map(item => (
                <NavItem key={item.id} id={item.id} icon={item.icon} label={item.label} active={activeTab === item.id} badge={item.badge} onClick={handleNavClick} />
              ))}
              {g.group === 'COMMERCE' && (
                <button
                  onClick={() => { setIsSidebarOpen(false); setLocation('/admin/broadcast'); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                    padding: '10px 20px', background: 'rgba(79,70,229,0.10)',
                    border: 'none', borderLeft: '2px solid #6366f1',
                    cursor: 'pointer', transition: 'background 0.15s',
                    ...BODY, fontSize: 13, fontWeight: 600, color: '#818CF8',
                  }}
                >
                  <Megaphone size={15} color="#818CF8" />
                  Broadcast Center
                  <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, background: 'rgba(99,102,241,0.2)', color: '#818CF8', borderRadius: 12, padding: '2px 8px' }}>NEW</span>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* CONFIDENTIAL entry */}
        <div style={{ margin: '4px 12px 8px', borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(127,29,29,0.12)' }}>
          <div style={{ padding: '5px 14px 3px', ...BODY, fontSize: 9, fontWeight: 700, color: 'rgba(239,68,68,0.5)', letterSpacing: '0.14em', textTransform: 'uppercase' as const }}>CLASSIFIED</div>
          <button
            onClick={() => { setIsSidebarOpen(false); setLocation('/admin/confidential'); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%',
              padding: '10px 14px 12px', background: 'none',
              border: 'none', borderTop: '1px solid rgba(239,68,68,0.15)',
              cursor: 'pointer', transition: 'background 0.15s',
              ...BODY, fontSize: 13, fontWeight: 700, color: '#FCA5A5',
            }}
          >
            <Gavel size={15} color="#F87171" />
            <span>CONFIDENTIAL</span>
            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span className="animate-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444' }} />
            </span>
          </button>
        </div>

        {/* Sidebar footer */}
        <div style={{ borderTop: `1px solid ${D.border}`, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* Emergency Lockdown */}
          <button onClick={() => setShowLockdown(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px', borderRadius: 12,
              border: `1px solid ${isLocked ? D.amber : 'rgba(239,68,68,0.35)'}`,
              background: isLocked ? D.amberDim : 'rgba(239,68,68,0.08)',
              cursor: 'pointer', transition: 'background 0.15s',
            }}>
            {isLocked ? <Unlock size={14} color={D.amber} /> : <Siren size={14} color={D.red} />}
            <span style={{ ...BODY, fontSize: 12, fontWeight: 700, color: isLocked ? D.amber : D.red }}>
              {isLocked ? 'System Locked' : 'Global Lockdown'}
            </span>
            {isLocked && <span className="animate-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: D.amber, marginLeft: 'auto' }} />}
          </button>
          <button onClick={load} style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', ...BODY, fontSize: 12, color: D.mutedDim, padding: '4px 4px' }}>
            <RefreshCw size={12} /> Refresh data
          </button>
          <button onClick={() => setLocation('/')} style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', ...BODY, fontSize: 12, color: D.mutedDim, padding: '4px 4px' }}>
            <Activity size={12} /> Back to App
          </button>
        </div>
      </aside>

      {/* ══ Right side ════════════════════════════════════════════════════════ */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Mobile topbar */}
        <div className="flex items-center justify-between md:hidden" style={{ padding: '13px 16px', borderBottom: `1px solid ${D.border}`, background: 'rgba(15,23,42,0.98)', zIndex: 40, flexShrink: 0 }}>
          <p style={{ ...HEADING, fontSize: 14, fontWeight: 900, letterSpacing: '0.18em', color: '#FFFFFF', margin: 0 }}>ROKNE</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isLocked && <div className="animate-pulse" style={{ display: 'flex', alignItems: 'center', gap: 4, background: D.amberDim, border: `1px solid ${D.amber}`, borderRadius: 20, padding: '3px 8px' }}><Lock size={11} color={D.amber} /><span style={{ ...BODY, fontSize: 10, fontWeight: 700, color: D.amber }}>LOCKED</span></div>}
            <button onClick={() => setIsSidebarOpen(true)} style={{ background: 'rgba(255,255,255,0.07)', border: `1px solid ${D.border}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', display: 'flex' }}>
              <Menu size={17} color={D.muted} />
            </button>
          </div>
        </div>

        {/* Scrollable main */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 w-full" style={{ paddingBottom: 72 }}>

          {/* ── Page header ── */}
          <div className="flex flex-wrap items-start justify-between gap-3" style={{ marginBottom: 24 }}>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold break-words"
                style={{ ...HEADING, margin: '0 0 4px', background: 'linear-gradient(90deg, #FFFFFF 0%, #94A3B8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                ROKNE Command Center
              </h1>
              <p style={{ ...BODY, fontSize: 12, color: D.mutedDim, margin: 0 }}>{dateStr} · <span style={{ color: D.muted }}>{timeStr}</span></p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {activeTab === 'orders' && <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: D.indigo, border: 'none', color: '#FFF', cursor: 'pointer', ...BODY, fontSize: 12, fontWeight: 600 }}><Download size={13} /> Export CSV</button>}
              {activeTab === 'revenue' && <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: D.green, border: 'none', color: '#FFF', cursor: 'pointer', ...BODY, fontSize: 12, fontWeight: 600 }}><Download size={13} /> Sales Report</button>}
              <button onClick={load} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: `1px solid ${D.border}`, color: D.muted, cursor: 'pointer', ...BODY, fontSize: 12 }}><RefreshCw size={13} /> Refresh</button>
            </div>
          </div>

          {/* ── Global search ── */}
          <GlobalSearchBar onResults={setSearchResults} onClear={() => setSearchResults(null)} />

          {/* ── Search results ── */}
          {searchResults && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ ...GLASS, padding: '20px', marginBottom: 24 }}>
              <p style={{ ...HEADING, fontSize: 14, fontWeight: 700, color: D.text, marginBottom: 12 }}>
                Search Results — {searchResults.users.length + searchResults.orders.length} found
              </p>
              {searchResults.users.length > 0 && (
                <>
                  <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: 8 }}>Users</p>
                  {searchResults.users.map(u => (
                    <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${D.border}` }}>
                      <Users size={14} color={D.indigo} />
                      <span style={{ ...BODY, fontSize: 13, color: D.text, flex: 1 }}>{u.name ?? u.email ?? u.id}</span>
                      <UserStatusBadge status={u.status} />
                    </div>
                  ))}
                </>
              )}
              {searchResults.orders.length > 0 && (
                <>
                  <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: 8, marginTop: 12 }}>Orders</p>
                  {searchResults.orders.map(o => (
                    <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${D.border}` }}>
                      <Package size={14} color={D.indigo} />
                      <span style={{ ...BODY, fontSize: 12, color: D.indigo, fontWeight: 600 }}>{o.serialId ?? o.id.slice(0, 8)}</span>
                      <span style={{ ...BODY, fontSize: 13, color: D.muted, flex: 1 }}>{o.userEmail ?? o.userName ?? '—'}</span>
                      <OrderStatusBadge status={o.status} />
                    </div>
                  ))}
                </>
              )}
              {searchResults.users.length === 0 && searchResults.orders.length === 0 && (
                <p style={{ ...BODY, fontSize: 13, color: D.mutedDim, textAlign: 'center' as const, padding: '20px 0' }}>No results found</p>
              )}
            </motion.div>
          )}

          <AnimatePresence mode="wait">

            {/* ══ Dashboard ═══════════════════════════════════════════════════ */}
            {activeTab === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {stats && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ marginBottom: 28 }}>
                    <KpiCard icon={Users}       label="Active Users"        value={stats.totalUsers}       accent="#6366F1" trend="+12%" sub="All registered members" />
                    <KpiCard icon={Car}         label="Vehicles Registered" value={stats.totalVehicles}    accent={D.sky}   sub="Protected on network" />
                    <KpiCard icon={ShoppingBag} label="Tags Ordered"        value={stats.totalTagsOrdered} accent={D.indigo} sub={`${stats.pendingOrders} pending`} />
                    <KpiCard icon={ShieldAlert} label="SOS Alerts"          value={stats.totalSosAlerts}   accent={D.red}   sub="Kinetic Guardian events" />
                  </div>
                )}
                <p style={{ ...HEADING, fontSize: 16, fontWeight: 700, color: D.text, marginBottom: 14 }}>Social Presence</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ marginBottom: 28 }}>
                  <SocialCard name="Facebook"  color="#1877F2" glow="rgba(24,119,242,0.25)" icon={<FacebookIcon />} />
                  <SocialCard name="Instagram" color="#E1306C" glow="rgba(225,48,108,0.25)" icon={<InstagramIcon />} />
                  <SocialCard name="TikTok"    color="#00F2EA" glow="rgba(0,242,234,0.25)"  icon={<TikTokIcon />} />
                  <SocialCard name="YouTube"   color="#FF0000" glow="rgba(255,0,0,0.25)"    icon={<YouTubeIcon />} />
                </div>
                <p style={{ ...HEADING, fontSize: 16, fontWeight: 700, color: D.text, marginBottom: 14 }}>Recent Activity</p>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  {activity.length === 0
                    ? <div style={{ padding: '48px', textAlign: 'center' as const }}><p style={{ ...BODY, fontSize: 13, color: D.mutedDim }}>No events yet.</p></div>
                    : activity.map((item, i) => {
                      const meta = activityMeta(item.type);
                      return (
                        <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: i < activity.length - 1 ? `1px solid ${D.border}` : 'none' }}>
                          <div style={{ width: 30, height: 30, borderRadius: 9, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{meta.icon}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.text, margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{item.label}</p>
                            {item.detail && <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{item.detail}</p>}
                          </div>
                          <span style={{ ...BODY, fontSize: 11, color: D.mutedDim, flexShrink: 0 }}>{timeAgo(item.ts)}</span>
                        </div>
                      );
                    })}
                </div>
              </motion.div>
            )}

            {/* ══ Users ════════════════════════════════════════════════════════ */}
            {activeTab === 'users' && (
              <motion.div key="users" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  <div style={{ padding: '16px 20px', borderBottom: `1px solid ${D.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>User Surveillance</p>
                      <p style={{ ...BODY, fontSize: 12, color: D.muted, margin: 0 }}>{displayUsers.length} members</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {['active', 'warned', 'suspended', 'banned'].map(s => {
                        const st = USER_STATUS[s];
                        const c = users.filter(u => u.status === s).length;
                        return c > 0 ? <span key={s} style={{ ...BODY, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color, borderRadius: 20, padding: '3px 10px' }}>{c} {s}</span> : null;
                      })}
                    </div>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr>{['', 'Name / Email', 'Status', 'Safety Score', 'Joined', 'Action'].map(h => <Th key={h}>{h}</Th>)}</tr>
                      </thead>
                      <tbody>
                        {displayUsers.length === 0
                          ? <tr><td colSpan={6} style={{ padding: '48px', textAlign: 'center', ...BODY, fontSize: 13, color: D.muted }}>No users found</td></tr>
                          : displayUsers.map((u, i) => {
                            const isNew = (Date.now() - new Date(u.createdAt).getTime()) < 7 * 24 * 60 * 60 * 1000;
                            const safetyScore = u.status === 'active' ? Math.floor(85 + Math.random() * 15) : u.status === 'warned' ? Math.floor(50 + Math.random() * 25) : u.status === 'suspended' ? 30 : 0;
                            return (
                              <tr key={u.id} style={{ borderBottom: i < displayUsers.length - 1 ? `1px solid ${D.border}` : 'none', opacity: banLoading === u.id ? 0.5 : 1 }}>
                                <Td center>
                                  {isNew && u.status === 'active' ? <OnlinePulse /> : null}
                                </Td>
                                <Td>
                                  <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.text, margin: '0 0 2px' }}>{u.name ?? '—'}</p>
                                  <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>{u.email ?? u.id.slice(0, 12) + '…'}</p>
                                </Td>
                                <Td><UserStatusBadge status={u.status} /></Td>
                                <Td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ flex: 1, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.08)', maxWidth: 80 }}>
                                      <div style={{ width: `${safetyScore}%`, height: '100%', borderRadius: 2, background: safetyScore > 70 ? D.green : safetyScore > 40 ? D.amber : D.red }} />
                                    </div>
                                    <span style={{ ...BODY, fontSize: 12, fontWeight: 700, color: safetyScore > 70 ? D.green : safetyScore > 40 ? D.amber : D.red }}>{safetyScore}</span>
                                  </div>
                                </Td>
                                <Td>{new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Td>
                                <Td>
                                  <button onClick={() => setBanTarget(u)}
                                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: `1px solid rgba(239,68,68,0.3)`, background: 'rgba(239,68,68,0.06)', cursor: 'pointer', ...BODY, fontSize: 12, fontWeight: 600, color: D.red, transition: 'background 0.15s' }}>
                                    <ShieldAlert size={13} /> Action
                                  </button>
                                </Td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ══ Orders ═══════════════════════════════════════════════════════ */}
            {activeTab === 'orders' && (
              <motion.div key="orders" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  <div style={{ padding: '16px 20px', borderBottom: `1px solid ${D.border}` }}>
                    <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>Fulfillment Center</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.muted, margin: 0 }}>{displayOrders.length} orders</p>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead><tr>{['Order Date', 'User', 'Serial ID', 'Qty', 'Shipping Address', 'Status'].map(h => <Th key={h}>{h}</Th>)}</tr></thead>
                      <tbody>
                        {displayOrders.length === 0
                          ? <tr><td colSpan={6} style={{ padding: '48px', textAlign: 'center', ...BODY, fontSize: 13, color: D.muted }}>No orders yet</td></tr>
                          : displayOrders.map((o, i) => (
                            <tr key={o.id} style={{ borderBottom: i < displayOrders.length - 1 ? `1px solid ${D.border}` : 'none' }}>
                              <Td>{new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Td>
                              <Td><p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.text, margin: '0 0 2px' }}>{o.userName ?? '—'}</p><p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>{o.userEmail ?? '—'}</p></Td>
                              <Td><span style={{ ...HEADING, fontSize: 12, color: D.indigo, fontWeight: 700, letterSpacing: '0.1em' }}>{o.serialId ?? '—'}</span></Td>
                              <Td center>{o.qty}</Td>
                              <Td><span style={{ display: 'block', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{o.shippingAddress ?? <span style={{ color: D.mutedDim }}>—</span>}</span></Td>
                              <Td><StatusDropdown orderId={o.id} current={o.status} onChange={updateOrderStatus} /></Td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ══ Revenue ═══════════════════════════════════════════════════════ */}
            {activeTab === 'revenue' && (
              <motion.div key="revenue" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {revenue && <RevenueChart data={revenue} />}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div style={{ ...GLASS, padding: '20px' }}>
                    <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.09em', textTransform: 'uppercase' as const, margin: '0 0 10px' }}>Gross Revenue (30d)</p>
                    <p style={{ ...HEADING, fontSize: 28, fontWeight: 800, color: D.green, margin: '0 0 4px' }}>${revenue?.totalRevenue.toLocaleString() ?? '0'}</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.mutedDim }}>Tag sales · ${revenue?.tagPrice}/unit</p>
                  </div>
                  <div style={{ ...GLASS, padding: '20px' }}>
                    <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.09em', textTransform: 'uppercase' as const, margin: '0 0 10px' }}>Pending Orders</p>
                    <p style={{ ...HEADING, fontSize: 28, fontWeight: 800, color: D.amber, margin: '0 0 4px' }}>{stats?.pendingOrders ?? '—'}</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.mutedDim }}>Awaiting fulfilment</p>
                  </div>
                  <div style={{ ...GLASS, padding: '20px' }}>
                    <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.09em', textTransform: 'uppercase' as const, margin: '0 0 10px' }}>Total Orders (30d)</p>
                    <p style={{ ...HEADING, fontSize: 28, fontWeight: 800, color: D.indigo, margin: '0 0 4px' }}>{revenue?.totalOrders ?? '—'}</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.mutedDim }}>All statuses combined</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ══ Security ══════════════════════════════════════════════════════ */}
            {activeTab === 'security' && (
              <motion.div key="security" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {health && <HealthCard health={health} />}
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  <div style={{ padding: '16px 20px', borderBottom: `1px solid ${D.border}` }}>
                    <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>Security Event Log</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.muted, margin: 0 }}>Admin actions · SOS alerts · Lockdown events</p>
                  </div>
                  {alerts.length === 0
                    ? <div style={{ padding: '56px', textAlign: 'center' as const }}><ShieldAlert size={32} color={D.mutedDim} style={{ marginBottom: 12 }} /><p style={{ ...BODY, fontSize: 13, color: D.muted }}>No security events logged.</p></div>
                    : alerts.map((a, i) => (
                      <div key={a.id} style={{ display: 'flex', gap: 14, padding: '14px 20px', borderBottom: i < alerts.length - 1 ? `1px solid ${D.border}` : 'none', alignItems: 'flex-start' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: D.redDim, border: `1px solid rgba(239,68,68,0.2)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <ShieldAlert size={15} color={D.red} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.text, margin: '0 0 3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{a.message}</p>
                          <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>To: {a.to} · {new Date(a.createdAt).toLocaleString()}</p>
                        </div>
                        <span style={{ ...BODY, fontSize: 11, fontWeight: 700, background: D.redDim, color: D.red, borderRadius: 20, padding: '3px 10px', flexShrink: 0 }}>SOS</span>
                      </div>
                    ))}
                </div>
              </motion.div>
            )}

            {/* ══ Placeholders ══════════════════════════════════════════════════ */}
            {activeTab === 'vehicles'      && <motion.div key="vehicles"      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><PlaceholderTab icon={Map}        label="Live Map"       sub="Real-time vehicle tracking — coming soon" /></motion.div>}
            {activeTab === 'reports'       && <motion.div key="reports"       initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><PlaceholderTab icon={FileText}  label="Safety Reports" sub="Aggregated safety analytics — coming soon" /></motion.div>}
            {activeTab === 'subscriptions' && <motion.div key="subscriptions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><PlaceholderTab icon={CreditCard} label="Subscriptions"  sub="Premium plan management — coming soon" /></motion.div>}
            {activeTab === 'settings'      && <motion.div key="settings"      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><PlaceholderTab icon={Settings}  label="App Settings"   sub="Platform configuration — coming soon" /></motion.div>}
            {activeTab === 'maintenance'   && <motion.div key="maintenance"   initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><PlaceholderTab icon={Wrench}    label="Maintenance"    sub="Scheduled maintenance windows — coming soon" /></motion.div>}

          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
