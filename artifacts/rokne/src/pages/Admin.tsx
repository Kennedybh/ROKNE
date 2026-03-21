import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/store/auth-context';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Car, ShoppingBag, ShieldAlert, RefreshCw, Download,
  Shield, ChevronDown, Package, LayoutDashboard,
  TrendingUp, ArrowLeft, Activity, ExternalLink, Menu, X,
} from 'lucide-react';

/* ─── Types ──────────────────────────────────────────────────────────────── */
type Stats = {
  totalUsers: number; totalVehicles: number; pendingOrders: number;
  totalTagsOrdered: number; totalSosAlerts: number;
};
type Order = {
  id: string; userId: string; userName: string | null; userEmail: string | null;
  qty: number; serialId: string | null; shippingAddress: string | null;
  status: string; createdAt: string;
};
type Alert = {
  id: string; to: string; message: string;
  meta: Record<string, unknown> | null; createdAt: string;
};
type AdminUser = {
  id: string; name: string | null; email: string | null;
  isAdmin: boolean; createdAt: string;
};
type ActivityItem = {
  id: string; type: string; label: string; detail?: string; ts: string;
};

/* ─── Dark theme tokens ──────────────────────────────────────────────────── */
const D = {
  bg: '#0F172A',
  surface: 'rgba(30,41,59,0.6)',
  border: 'rgba(51,65,85,0.6)',
  borderSolid: '#334155',
  text: '#F1F5F9',
  muted: '#94A3B8',
  mutedDim: '#64748B',
  indigo: '#6366F1',
  indigoDim: 'rgba(99,102,241,0.15)',
  green: '#22C55E',
  greenDim: 'rgba(34,197,94,0.12)',
  red: '#EF4444',
  redDim: 'rgba(239,68,68,0.12)',
  sky: '#38BDF8',
  skyDim: 'rgba(56,189,248,0.12)',
};
const HEADING = { fontFamily: 'Montserrat, sans-serif' };
const BODY = { fontFamily: 'Inter, sans-serif' };
const GLASS: React.CSSProperties = {
  background: D.surface,
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: `1px solid ${D.border}`,
  borderRadius: 20,
};

/* ─── Status badge + dropdown ────────────────────────────────────────────── */
const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  pending:   { bg: 'rgba(245,158,11,0.15)', color: '#FCD34D', label: 'Pending' },
  shipped:   { bg: 'rgba(34,197,94,0.15)',  color: '#4ADE80', label: 'Shipped' },
  cancelled: { bg: 'rgba(239,68,68,0.15)',  color: '#F87171', label: 'Cancelled' },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_COLORS[status] ?? STATUS_COLORS.pending;
  return (
    <span style={{ ...BODY, fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', background: s.bg, color: s.color, borderRadius: 20, padding: '3px 10px', textTransform: 'uppercase' as const }}>
      {s.label}
    </span>
  );
}

function StatusDropdown({ orderId, current, onChange }: { orderId: string; current: string; onChange: (id: string, s: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.04)', border: `1px solid ${D.border}`, borderRadius: 8, padding: '5px 10px', cursor: 'pointer' }}>
        <StatusBadge status={current} />
        <ChevronDown size={11} color={D.muted} />
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '110%', left: 0, zIndex: 200, background: '#1E293B', border: `1px solid ${D.borderSolid}`, borderRadius: 12, boxShadow: '0 16px 40px rgba(0,0,0,0.5)', overflow: 'hidden', minWidth: 140 }}>
          {['pending', 'shipped', 'cancelled'].map(opt => (
            <button key={opt} onClick={() => { onChange(orderId, opt); setOpen(false); }}
              style={{ display: 'block', width: '100%', textAlign: 'left' as const, padding: '9px 14px', background: opt === current ? 'rgba(255,255,255,0.05)' : 'transparent', border: 'none', cursor: 'pointer' }}>
              <StatusBadge status={opt} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── KPI Card ───────────────────────────────────────────────────────────── */
function KpiCard({ icon: Icon, label, value, sub, accent, trend }: {
  icon: React.ElementType; label: string; value: number; sub?: string;
  accent: string; accentDim?: string; trend?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      style={{ ...GLASS, padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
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
      <p style={{ ...HEADING, fontSize: 34, fontWeight: 800, color: D.text, margin: '0 0 4px', lineHeight: 1 }}>
        {value.toLocaleString()}
      </p>
      <p style={{ ...BODY, fontSize: 11, fontWeight: 600, color: D.muted, letterSpacing: '0.09em', textTransform: 'uppercase' as const, margin: '0 0 2px' }}>{label}</p>
      {sub && <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>{sub}</p>}
    </motion.div>
  );
}

/* ─── Social card ────────────────────────────────────────────────────────── */
function SocialCard({ name, followers, impressions, color, glow, icon }: {
  name: string; followers: string; impressions: string;
  color: string; glow: string; icon: React.ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      style={{ ...GLASS, padding: '22px 20px', border: `1px solid ${hovered ? color : D.border}`, boxShadow: hovered ? `0 0 24px ${glow}` : 'none', transition: 'border-color 0.2s, box-shadow 0.2s', cursor: 'pointer' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, borderRadius: 11, background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </div>
        <ExternalLink size={13} color={D.mutedDim} />
      </div>
      <p style={{ ...HEADING, fontSize: 14, fontWeight: 700, color: D.text, margin: '0 0 14px' }}>{name}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div>
          <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.08em', textTransform: 'uppercase' as const, margin: '0 0 2px' }}>Followers</p>
          <p style={{ ...HEADING, fontSize: 20, fontWeight: 800, color: hovered ? color : D.text, margin: 0, transition: 'color 0.2s' }}>{followers}</p>
        </div>
        <div>
          <p style={{ ...BODY, fontSize: 10, color: D.mutedDim, letterSpacing: '0.08em', textTransform: 'uppercase' as const, margin: '0 0 2px' }}>Weekly Impressions</p>
          <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.muted, margin: 0 }}>{impressions}</p>
        </div>
      </div>
    </div>
  );
}

/* ─── Platform SVG icons ─────────────────────────────────────────────────── */
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="#1877F2">
    <path d="M24 12.073C24 5.41 18.627 0 12 0S0 5.41 0 12.073c0 6.027 4.388 11.02 10.125 11.927v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.791-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.971h-1.514c-1.491 0-1.955.93-1.955 1.887v2.266h3.328l-.532 3.49h-2.796v8.437C19.612 23.093 24 18.1 24 12.073z"/>
  </svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18">
    <defs><linearGradient id="ig" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#F58529"/><stop offset="50%" stopColor="#DD2A7B"/><stop offset="100%" stopColor="#8134AF"/></linearGradient></defs>
    <path fill="url(#ig)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
  </svg>
);
const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18">
    <path fill="#FFFFFF" d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.29 6.29 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.79 1.52V6.77a4.85 4.85 0 01-1.02-.08z"/>
  </svg>
);
const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="#FF0000">
    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

/* ─── Activity helpers ───────────────────────────────────────────────────── */
function activityMeta(type: string): { color: string; bg: string; icon: React.ReactNode } {
  if (type === 'user_registered') return { color: D.green, bg: D.greenDim, icon: <Users size={13} color={D.green} /> };
  if (type === 'sms')  return { color: D.red,   bg: D.redDim,  icon: <ShieldAlert size={13} color={D.red} /> };
  if (type === 'call') return { color: '#F97316', bg: 'rgba(249,115,22,0.12)', icon: <Activity size={13} color="#F97316" /> };
  return { color: D.sky, bg: D.skyDim, icon: <Activity size={13} color={D.sky} /> };
}
function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* ─── Table helpers ──────────────────────────────────────────────────────── */
function Th({ children }: { children: React.ReactNode }) {
  return (
    <th style={{ ...BODY, fontSize: 10, fontWeight: 600, color: D.mutedDim, letterSpacing: '0.09em', textTransform: 'uppercase' as const, padding: '11px 18px', textAlign: 'left' as const, borderBottom: `1px solid ${D.border}`, whiteSpace: 'nowrap' as const, background: 'rgba(0,0,0,0.2)' }}>
      {children}
    </th>
  );
}
function Td({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return (
    <td style={{ padding: '13px 18px', ...BODY, fontSize: 13, color: D.muted, textAlign: (center ? 'center' : 'left') as const }}>
      {children}
    </td>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
type Tab = 'overview' | 'orders' | 'users' | 'alerts';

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
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const statsRes = await fetch('/api/admin/stats');
      if (statsRes.status === 403 || statsRes.status === 401) { setAccessDenied(true); setLoading(false); return; }
      const [statsData, ordersData, alertsData, usersData, activityData] = await Promise.all([
        statsRes.json(),
        fetch('/api/admin/orders').then(r => r.json()),
        fetch('/api/admin/alerts').then(r => r.json()),
        fetch('/api/admin/users').then(r => r.json()),
        fetch('/api/admin/activity').then(r => r.json()),
      ]);
      setStats(statsData);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setActivity(Array.isArray(activityData) ? activityData : []);
    } catch { setAccessDenied(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!userId) { setLocation('/register'); return; }
    load();
  }, [authLoading, userId]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
    });
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
  };

  const exportCSV = () => {
    const rows = [
      ['Order Date', 'Name', 'Email', 'Serial ID', 'Qty', 'Shipping Address', 'Status'],
      ...orders.map(o => [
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

  /* ── Loading ── */
  if (authLoading || loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center" style={{ background: D.bg }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', border: `2px solid rgba(99,102,241,0.15)`, borderTopColor: D.indigo, animation: 'spin 0.9s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  /* ── Access denied ── */
  if (accessDenied) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4" style={{ background: D.bg }}>
        <Shield size={44} color={D.mutedDim} />
        <p style={{ ...HEADING, fontSize: 18, fontWeight: 700, color: D.text }}>Admin Access Required</p>
        <p style={{ ...BODY, fontSize: 14, color: D.muted }}>You do not have permission to view this page.</p>
        <button onClick={() => setLocation('/')} style={{ padding: '10px 28px', borderRadius: 50, background: D.indigo, color: '#FFF', border: 'none', cursor: 'pointer', ...BODY, fontWeight: 600, fontSize: 14 }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const navItems: { id: Tab; icon: React.ElementType; label: string }[] = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'orders',   icon: Package,         label: 'Fulfillment' },
    { id: 'users',    icon: Users,           label: 'Nodes' },
    { id: 'alerts',   icon: ShieldAlert,     label: 'Active Alerts' },
  ];

  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const handleNavClick = (id: Tab) => {
    setActiveTab(id);
    setIsSidebarOpen(false);
  };

  return (
    /* ── Root: full-screen, no overflow ── */
    <div className="flex h-screen w-full overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at top left, #1e293b 0%, #0f172a 45%, #000 100%)' }}>

      {/* ── Mobile dark overlay ── */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: 'rgba(0,0,0,0.55)' }}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ══ Sidebar ══════════════════════════════════════════════════════════ */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 flex flex-col
          backdrop-blur-xl
          transition-transform duration-300 ease-in-out
          md:relative md:translate-x-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        style={{ background: 'rgba(15,23,42,0.95)', borderRight: `1px solid ${D.border}` }}
      >
        {/* Brand + mobile close */}
        <div style={{ padding: '24px 22px 28px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <p style={{ ...HEADING, fontSize: 15, fontWeight: 900, letterSpacing: '0.22em', color: '#FFFFFF', margin: '0 0 3px' }}>ROKNE</p>
            <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0, letterSpacing: '0.06em' }}>Command Center</p>
          </div>
          <button
            className="md:hidden"
            onClick={() => setIsSidebarOpen(false)}
            style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${D.border}`, borderRadius: 8, padding: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <X size={16} color={D.muted} />
          </button>
        </div>

        {/* Nav */}
        <div style={{ flex: 1 }}>
          {navItems.map(({ id, icon: Icon, label }) => {
            const active = activeTab === id;
            return (
              <button key={id} onClick={() => handleNavClick(id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 11,
                  padding: '12px 22px', width: '100%',
                  background: active ? 'rgba(99,102,241,0.14)' : 'transparent',
                  borderLeft: `3px solid ${active ? D.indigo : 'transparent'}`,
                  border: 'none', borderRight: 'none', borderTop: 'none', borderBottom: 'none',
                  borderLeftStyle: 'solid', borderLeftWidth: 3, borderLeftColor: active ? D.indigo : 'transparent',
                  cursor: 'pointer', ...BODY, fontSize: 13,
                  fontWeight: active ? 700 : 400,
                  color: active ? '#FFFFFF' : D.muted,
                  textAlign: 'left' as const,
                  transition: 'background 0.15s, color 0.15s',
                }}>
                <Icon size={15} />
                {label}
                {id === 'alerts' && alerts.length > 0 && (
                  <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, background: D.redDim, color: D.red, borderRadius: 10, padding: '2px 7px' }}>
                    {alerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ padding: '18px 22px', borderTop: `1px solid ${D.border}` }}>
          <button onClick={load} style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', ...BODY, fontSize: 12, color: D.mutedDim, marginBottom: 10 }}>
            <RefreshCw size={12} /> Refresh data
          </button>
          <button onClick={() => setLocation('/')} style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', ...BODY, fontSize: 12, color: D.mutedDim }}>
            <ArrowLeft size={12} /> Back to App
          </button>
        </div>
      </aside>

      {/* ══ Right side: topbar + main ════════════════════════════════════════ */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* ── Mobile top bar ── */}
        <div
          className="flex items-center justify-between md:hidden"
          style={{ padding: '14px 16px', borderBottom: `1px solid ${D.border}`, background: 'rgba(15,23,42,0.98)', zIndex: 40, flexShrink: 0 }}
        >
          <p style={{ ...HEADING, fontSize: 14, fontWeight: 900, letterSpacing: '0.18em', color: '#FFFFFF', margin: 0 }}>ROKNE</p>
          <button
            onClick={() => setIsSidebarOpen(true)}
            style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${D.border}`, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <Menu size={18} color={D.muted} />
          </button>
        </div>

        {/* ── Scrollable main content ── */}
        <main className="flex-1 overflow-y-auto p-4 md:p-9 w-full" style={{ paddingBottom: 72 }}>

          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3" style={{ marginBottom: 32 }}>
            <div>
              <h1
                className="text-2xl md:text-3xl font-extrabold break-words"
                style={{
                  ...HEADING, margin: '0 0 6px',
                  background: 'linear-gradient(90deg, #FFFFFF 0%, #94A3B8 100%)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                }}
              >
                ROKNE Command Center
              </h1>
              <p style={{ ...BODY, fontSize: 13, color: D.mutedDim, margin: 0 }}>
                {dateStr} &nbsp;·&nbsp; <span style={{ color: D.muted }}>{timeStr}</span>
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {activeTab === 'orders' && (
                <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: D.indigo, border: 'none', color: '#FFFFFF', cursor: 'pointer', ...BODY, fontSize: 12, fontWeight: 600 }}>
                  <Download size={13} /> Export CSV
                </button>
              )}
              <button onClick={load} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: `1px solid ${D.border}`, color: D.muted, cursor: 'pointer', ...BODY, fontSize: 12 }}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">

            {/* ══ Overview ═══════════════════════════════════════════════════ */}
            {activeTab === 'overview' && (
              <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

                {/* KPI grid — 1 col → 2 col → 4 col */}
                {stats && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ marginBottom: 32 }}>
                    <KpiCard icon={Users}       label="Active Users"        value={stats.totalUsers}       accent="#6366F1" trend="+12%" sub="All registered members" />
                    <KpiCard icon={Car}         label="Vehicles Registered" value={stats.totalVehicles}    accent={D.sky}   sub="Protected on network" />
                    <KpiCard icon={ShoppingBag} label="Tags Ordered"        value={stats.totalTagsOrdered} accent={D.indigo} sub={`${stats.pendingOrders} pending fulfilment`} />
                    <KpiCard icon={ShieldAlert} label="SOS Alerts"          value={stats.totalSosAlerts}   accent={D.red}   sub="Kinetic Guardian events" />
                  </div>
                )}

                {/* Social presence — 1 col → 2 col → 4 col */}
                <p style={{ ...HEADING, fontSize: 17, fontWeight: 700, color: D.text, marginBottom: 14 }}>
                  Community &amp; Social Presence
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ marginBottom: 32 }}>
                  <SocialCard name="Facebook"  followers="—" impressions="—" color="#1877F2" glow="rgba(24,119,242,0.25)" icon={<FacebookIcon />} />
                  <SocialCard name="Instagram" followers="—" impressions="—" color="#E1306C" glow="rgba(225,48,108,0.25)" icon={<InstagramIcon />} />
                  <SocialCard name="TikTok"    followers="—" impressions="—" color="#00F2EA" glow="rgba(0,242,234,0.25)"  icon={<TikTokIcon />} />
                  <SocialCard name="YouTube"   followers="—" impressions="—" color="#FF0000" glow="rgba(255,0,0,0.25)"    icon={<YouTubeIcon />} />
                </div>

                {/* Activity feed */}
                <p style={{ ...HEADING, fontSize: 17, fontWeight: 700, color: D.text, marginBottom: 14 }}>
                  Recent Platform Activity
                </p>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  {activity.length === 0 ? (
                    <div style={{ padding: '48px 24px', textAlign: 'center' as const }}>
                      <Activity size={30} color={D.mutedDim} style={{ marginBottom: 12 }} />
                      <p style={{ ...BODY, fontSize: 14, color: D.muted }}>No events yet.</p>
                    </div>
                  ) : activity.map((item, i) => {
                    const meta = activityMeta(item.type);
                    return (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: i < activity.length - 1 ? `1px solid ${D.border}` : 'none' }}>
                        <div style={{ width: 32, height: 32, borderRadius: 10, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {meta.icon}
                        </div>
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

            {/* ══ Fulfillment ════════════════════════════════════════════════ */}
            {activeTab === 'orders' && (
              <motion.div key="orders" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  <div style={{ padding: '18px 22px', borderBottom: `1px solid ${D.border}` }}>
                    <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>Fulfillment Center</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.muted, margin: 0 }}>{orders.length} total orders</p>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr>{['Order Date', 'User', 'Serial ID', 'Qty', 'Shipping Address', 'Status'].map(h => <Th key={h}>{h}</Th>)}</tr>
                      </thead>
                      <tbody>
                        {orders.length === 0 ? (
                          <tr><td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', ...BODY, fontSize: 14, color: D.muted }}>No orders yet</td></tr>
                        ) : orders.map((o, i) => (
                          <tr key={o.id} style={{ borderBottom: i < orders.length - 1 ? `1px solid ${D.border}` : 'none' }}>
                            <Td>{new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Td>
                            <Td>
                              <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.text, margin: '0 0 2px' }}>{o.userName ?? '—'}</p>
                              <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>{o.userEmail ?? '—'}</p>
                            </Td>
                            <Td><span style={{ ...HEADING, fontSize: 12, color: D.indigo, fontWeight: 700, letterSpacing: '0.1em' }}>{o.serialId ?? '—'}</span></Td>
                            <Td center>{o.qty}</Td>
                            <Td><span style={{ display: 'block', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.shippingAddress ?? <span style={{ color: D.mutedDim }}>Not provided</span>}</span></Td>
                            <Td><StatusDropdown orderId={o.id} current={o.status} onChange={updateOrderStatus} /></Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ══ Nodes ══════════════════════════════════════════════════════ */}
            {activeTab === 'users' && (
              <motion.div key="users" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  <div style={{ padding: '18px 22px', borderBottom: `1px solid ${D.border}` }}>
                    <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>Registered Nodes</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.muted, margin: 0 }}>{users.length} total members</p>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr>{['Name', 'Email', 'Role', 'Joined'].map(h => <Th key={h}>{h}</Th>)}</tr>
                      </thead>
                      <tbody>
                        {users.map((u, i) => (
                          <tr key={u.id} style={{ borderBottom: i < users.length - 1 ? `1px solid ${D.border}` : 'none' }}>
                            <Td><span style={{ color: D.text, fontWeight: 600 }}>{u.name ?? '—'}</span></Td>
                            <Td>{u.email ?? '—'}</Td>
                            <Td>
                              {u.isAdmin
                                ? <span style={{ ...BODY, fontSize: 11, fontWeight: 700, background: D.indigoDim, color: D.indigo, borderRadius: 20, padding: '3px 10px' }}>Admin</span>
                                : <span style={{ ...BODY, fontSize: 11, color: D.mutedDim }}>Member</span>
                              }
                            </Td>
                            <Td>{new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ══ Alerts ═════════════════════════════════════════════════════ */}
            {activeTab === 'alerts' && (
              <motion.div key="alerts" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, overflow: 'hidden' }}>
                  <div style={{ padding: '18px 22px', borderBottom: `1px solid ${D.border}` }}>
                    <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: D.text, margin: '0 0 2px' }}>Active SOS Alerts</p>
                    <p style={{ ...BODY, fontSize: 12, color: D.muted, margin: 0 }}>Recent Kinetic Guardian crash events</p>
                  </div>
                  {alerts.length === 0 ? (
                    <div style={{ padding: '56px 24px', textAlign: 'center' }}>
                      <ShieldAlert size={34} color={D.mutedDim} style={{ marginBottom: 12 }} />
                      <p style={{ ...BODY, fontSize: 14, color: D.muted }}>No SOS alerts logged — all clear.</p>
                    </div>
                  ) : alerts.map((alert, i) => (
                    <div key={alert.id} style={{ display: 'flex', gap: 16, padding: '16px 22px', borderBottom: i < alerts.length - 1 ? `1px solid ${D.border}` : 'none', alignItems: 'flex-start' }}>
                      <div style={{ width: 38, height: 38, borderRadius: 11, background: D.redDim, border: `1px solid rgba(239,68,68,0.2)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <ShieldAlert size={17} color={D.red} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: D.text, margin: '0 0 3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alert.message}</p>
                        <p style={{ ...BODY, fontSize: 11, color: D.mutedDim, margin: 0 }}>To: {alert.to} · {new Date(alert.createdAt).toLocaleString()}</p>
                      </div>
                      <span style={{ ...BODY, fontSize: 11, fontWeight: 700, background: D.redDim, color: D.red, borderRadius: 20, padding: '3px 10px', flexShrink: 0 }}>SOS</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
