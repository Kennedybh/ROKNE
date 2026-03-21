import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/store/auth-context';
import { motion } from 'framer-motion';
import { Users, Car, Package, AlertTriangle, RefreshCw, Download, Shield, ChevronDown } from 'lucide-react';

const SLATE = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';
const BG = '#F8FAFC';
const CARD: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${BORDER}`,
  borderRadius: 16,
  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
};
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

type Stats = { totalUsers: number; totalVehicles: number; pendingOrders: number };
type Order = {
  id: string; userId: string; userName: string | null; userEmail: string | null;
  qty: number; serialId: string | null; shippingAddress: string | null;
  status: string; createdAt: string;
};
type Alert = { id: string; to: string; message: string; meta: Record<string, unknown> | null; createdAt: string };
type AdminUser = { id: string; name: string | null; email: string | null; isAdmin: boolean; createdAt: string };

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  pending:   { bg: 'rgba(234,179,8,0.1)',   color: '#B45309', label: 'Pending' },
  shipped:   { bg: 'rgba(34,197,94,0.1)',   color: '#15803D', label: 'Shipped' },
  cancelled: { bg: 'rgba(239,68,68,0.1)',   color: '#DC2626', label: 'Cancelled' },
};

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number; color: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ ...CARD, padding: '20px 22px', flex: 1, minWidth: 140 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}14`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={17} color={color} />
        </div>
        <span style={{ ...BODY, fontSize: 12, fontWeight: 600, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' as const }}>{label}</span>
      </div>
      <p style={{ ...HEADING, fontSize: 30, fontWeight: 800, color: SLATE, margin: 0 }}>{value.toLocaleString()}</p>
    </motion.div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_COLORS[status] ?? STATUS_COLORS.pending;
  return (
    <span style={{ ...BODY, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', background: s.bg, color: s.color, borderRadius: 20, padding: '3px 10px', textTransform: 'uppercase' as const }}>
      {s.label}
    </span>
  );
}

function StatusDropdown({ orderId, current, onChange }: { orderId: string; current: string; onChange: (id: string, status: string) => void }) {
  const [open, setOpen] = useState(false);
  const options = ['pending', 'shipped', 'cancelled'];

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '5px 10px', cursor: 'pointer', ...BODY, fontSize: 12 }}
      >
        <StatusBadge status={current} />
        <ChevronDown size={12} color={MUTED} />
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '110%', left: 0, zIndex: 100, background: '#FFFFFF', border: `1px solid ${BORDER}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', overflow: 'hidden', minWidth: 130 }}>
          {options.map(opt => (
            <button
              key={opt}
              onClick={() => { onChange(orderId, opt); setOpen(false); }}
              style={{ display: 'block', width: '100%', textAlign: 'left' as const, padding: '9px 14px', background: opt === current ? BG : '#FFFFFF', border: 'none', cursor: 'pointer', ...BODY, fontSize: 12 }}
            >
              <StatusBadge status={opt} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Admin() {
  const { userId, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const [accessDenied, setAccessDenied] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'users' | 'alerts'>('orders');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const statsRes = await fetch('/api/admin/stats');
      if (statsRes.status === 403 || statsRes.status === 401) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      const [statsData, ordersData, alertsData, usersData] = await Promise.all([
        statsRes.json(),
        fetch('/api/admin/orders').then(r => r.json()),
        fetch('/api/admin/alerts').then(r => r.json()),
        fetch('/api/admin/users').then(r => r.json()),
      ]);
      setStats(statsData);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch {
      setAccessDenied(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!userId) { setLocation('/register'); return; }
    load();
  }, [authLoading, userId]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    setStats(prev => {
      if (!prev) return prev;
      const order = orders.find(o => o.id === orderId);
      if (!order) return prev;
      let delta = 0;
      if (order.status === 'pending' && status !== 'pending') delta = -1;
      if (order.status !== 'pending' && status === 'pending') delta = 1;
      return { ...prev, pendingOrders: prev.pendingOrders + delta };
    });
  };

  const exportCSV = () => {
    const rows = [
      ['Order Date', 'Name', 'Email', 'Serial ID', 'Qty', 'Shipping Address', 'Status'],
      ...orders.map(o => [
        new Date(o.createdAt).toLocaleDateString(),
        o.userName ?? '-',
        o.userEmail ?? '-',
        o.serialId ?? '-',
        String(o.qty),
        o.shippingAddress ?? '-',
        o.status,
      ]),
    ];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `rokne-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (authLoading || loading) {
    return (
      <div style={{ minHeight: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', border: `2px solid rgba(79,70,229,0.15)`, borderTopColor: INDIGO, animation: 'spin 0.9s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div style={{ minHeight: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <Shield size={44} color="#CBD5E1" />
        <p style={{ ...HEADING, fontSize: 18, fontWeight: 700, color: SLATE }}>Admin Access Required</p>
        <p style={{ ...BODY, fontSize: 14, color: MUTED }}>You do not have permission to view this page.</p>
        <button onClick={() => setLocation('/')} style={{ padding: '10px 24px', borderRadius: 50, background: INDIGO, color: '#FFF', border: 'none', cursor: 'pointer', ...BODY, fontWeight: 600, fontSize: 14 }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: BG }}>

      {/* Sidebar */}
      <div style={{ width: 220, background: SLATE, flexShrink: 0, display: 'flex', flexDirection: 'column', padding: '24px 0' }}>
        <div style={{ padding: '0 20px 28px' }}>
          <p style={{ ...HEADING, fontSize: 13, fontWeight: 800, letterSpacing: '0.18em', color: '#FFFFFF' }}>ROKNE</p>
          <p style={{ ...BODY, fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>Command Center</p>
        </div>

        {([
          { id: 'orders', icon: Package, label: 'Fulfillment' },
          { id: 'users', icon: Users, label: 'Nodes' },
          { id: 'alerts', icon: AlertTriangle, label: 'Active Alerts' },
        ] as const).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 20px',
              background: activeTab === id ? 'rgba(79,70,229,0.18)' : 'transparent',
              borderLeft: activeTab === id ? `3px solid ${INDIGO}` : '3px solid transparent',
              border: 'none', width: '100%', cursor: 'pointer',
              ...BODY, fontSize: 13, fontWeight: activeTab === id ? 700 : 400,
              color: activeTab === id ? '#FFFFFF' : 'rgba(255,255,255,0.55)',
            }}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}

        <div style={{ marginTop: 'auto', padding: '20px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <button onClick={() => setLocation('/')} style={{ ...BODY, fontSize: 12, color: 'rgba(255,255,255,0.4)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            ← Back to App
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 32px 60px' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <h1 style={{ ...HEADING, fontSize: 22, fontWeight: 800, color: SLATE, margin: '0 0 4px' }}>Admin Command Center</h1>
            <p style={{ ...BODY, fontSize: 13, color: MUTED, margin: 0 }}>Manage orders, users, and live safety alerts.</p>
          </div>
          <button onClick={load} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, border: `1px solid ${BORDER}`, background: '#FFFFFF', color: MUTED, cursor: 'pointer', ...BODY, fontSize: 13 }}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        {/* Stats row */}
        {stats && (
          <div style={{ display: 'flex', gap: 16, marginBottom: 28, flexWrap: 'wrap' as const }}>
            <StatCard icon={Users} label="Total Nodes" value={stats.totalUsers} color={INDIGO} />
            <StatCard icon={Car} label="Protected Vehicles" value={stats.totalVehicles} color="#0EA5E9" />
            <StatCard icon={Package} label="Pending Orders" value={stats.pendingOrders} color="#F59E0B" />
          </div>
        )}

        {/* ── Orders tab ── */}
        {activeTab === 'orders' && (
          <div style={CARD}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: `1px solid ${BORDER}` }}>
              <div>
                <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: SLATE, margin: '0 0 2px' }}>Fulfillment Center</p>
                <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: 0 }}>{orders.length} total orders</p>
              </div>
              <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: INDIGO, border: 'none', color: '#FFFFFF', cursor: 'pointer', ...BODY, fontSize: 12, fontWeight: 600 }}>
                <Download size={13} /> Export CSV
              </button>
            </div>
            <div style={{ overflowX: 'auto' as const }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' as const }}>
                <thead>
                  <tr style={{ background: BG }}>
                    {['Order Date', 'User', 'Serial ID', 'Qty', 'Shipping Address', 'Status'].map(h => (
                      <th key={h} style={{ ...BODY, fontSize: 11, fontWeight: 600, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' as const, padding: '10px 16px', textAlign: 'left' as const, borderBottom: `1px solid ${BORDER}`, whiteSpace: 'nowrap' as const }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '40px 20px', textAlign: 'center' as const, ...BODY, fontSize: 14, color: MUTED }}>No orders yet</td>
                    </tr>
                  ) : orders.map((order, i) => (
                    <tr key={order.id} style={{ borderBottom: i < orders.length - 1 ? `1px solid ${BORDER}` : 'none', background: '#FFFFFF' }}>
                      <td style={{ padding: '12px 16px', ...BODY, fontSize: 13, color: MUTED, whiteSpace: 'nowrap' as const }}>
                        {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: SLATE, margin: '0 0 2px' }}>{order.userName ?? '—'}</p>
                        <p style={{ ...BODY, fontSize: 11, color: MUTED, margin: 0 }}>{order.userEmail ?? '—'}</p>
                      </td>
                      <td style={{ padding: '12px 16px', ...HEADING, fontSize: 12, color: INDIGO, fontWeight: 700, letterSpacing: '0.1em' }}>
                        {order.serialId ?? '—'}
                      </td>
                      <td style={{ padding: '12px 16px', ...BODY, fontSize: 13, color: SLATE, textAlign: 'center' as const }}>{order.qty}</td>
                      <td style={{ padding: '12px 16px', ...BODY, fontSize: 12, color: MUTED, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>
                        {order.shippingAddress ?? <span style={{ color: '#CBD5E1' }}>Not provided</span>}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusDropdown orderId={order.id} current={order.status} onChange={updateOrderStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Users tab ── */}
        {activeTab === 'users' && (
          <div style={CARD}>
            <div style={{ padding: '18px 22px', borderBottom: `1px solid ${BORDER}` }}>
              <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: SLATE, margin: '0 0 2px' }}>Registered Nodes</p>
              <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: 0 }}>{users.length} total members</p>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' as const }}>
              <thead>
                <tr style={{ background: BG }}>
                  {['Name', 'Email', 'Role', 'Joined'].map(h => (
                    <th key={h} style={{ ...BODY, fontSize: 11, fontWeight: 600, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' as const, padding: '10px 16px', textAlign: 'left' as const, borderBottom: `1px solid ${BORDER}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr key={u.id} style={{ borderBottom: i < users.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                    <td style={{ padding: '12px 16px', ...BODY, fontSize: 13, fontWeight: 600, color: SLATE }}>{u.name ?? '—'}</td>
                    <td style={{ padding: '12px 16px', ...BODY, fontSize: 12, color: MUTED }}>{u.email ?? '—'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      {u.isAdmin
                        ? <span style={{ ...BODY, fontSize: 11, fontWeight: 700, background: 'rgba(79,70,229,0.08)', color: INDIGO, borderRadius: 20, padding: '3px 10px' }}>Admin</span>
                        : <span style={{ ...BODY, fontSize: 11, color: MUTED }}>Member</span>
                      }
                    </td>
                    <td style={{ padding: '12px 16px', ...BODY, fontSize: 12, color: MUTED }}>
                      {new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Alerts tab ── */}
        {activeTab === 'alerts' && (
          <div style={CARD}>
            <div style={{ padding: '18px 22px', borderBottom: `1px solid ${BORDER}` }}>
              <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: SLATE, margin: '0 0 2px' }}>Active SOS Alerts</p>
              <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: 0 }}>Recent Kinetic Guardian crash events</p>
            </div>
            {alerts.length === 0 ? (
              <div style={{ padding: '48px 24px', textAlign: 'center' as const }}>
                <AlertTriangle size={32} color="#CBD5E1" style={{ marginBottom: 12 }} />
                <p style={{ ...BODY, fontSize: 14, color: MUTED }}>No SOS alerts logged — all clear.</p>
              </div>
            ) : (
              <div>
                {alerts.map((alert, i) => (
                  <div key={alert.id} style={{ display: 'flex', gap: 16, padding: '16px 22px', borderBottom: i < alerts.length - 1 ? `1px solid ${BORDER}` : 'none', alignItems: 'flex-start' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <AlertTriangle size={16} color="#DC2626" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: SLATE, margin: '0 0 3px' }}>{alert.message}</p>
                      <p style={{ ...BODY, fontSize: 11, color: MUTED, margin: 0 }}>
                        To: {alert.to} · {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span style={{ ...BODY, fontSize: 11, fontWeight: 700, background: 'rgba(239,68,68,0.08)', color: '#DC2626', borderRadius: 20, padding: '3px 10px', flexShrink: 0 }}>SOS</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
