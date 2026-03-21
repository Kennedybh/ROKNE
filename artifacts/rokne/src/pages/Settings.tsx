import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { useToast } from '@/hooks/use-toast';
import {
  User, Phone, Zap, LogOut, ChevronRight, Globe, Bell,
  Loader2, CheckCircle, AlertCircle, Lock, Terminal,
  Shield, HelpCircle, Users, Info, Eye, ChevronDown,
  MapPin, Camera, Activity, Layers, Wifi,
} from 'lucide-react';
import { FounderBadge } from '@/components/NetworkExpandedOverlay';
import { prewarmAudioContext } from '@/components/CrashOverlay';

/* ─── Design tokens ──────────────────────────────────────────────────────── */
const BG = '#F8FAFC';
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

const SECTION_LABEL: React.CSSProperties = {
  ...BODY,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: '#94A3B8',
  padding: '0 4px 8px',
};

const CARD: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${BORDER}`,
  borderRadius: 16,
  overflow: 'hidden',
  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
};

const ROW: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '14px 16px',
  gap: 12,
  background: 'none',
  border: 'none',
  width: '100%',
  textAlign: 'left',
  cursor: 'pointer',
};

const ROW_SEP: React.CSSProperties = {
  height: 1,
  background: BORDER,
  margin: '0 16px',
};

/* ─── IndigoToggle ─────────────────────────────────────────────────────────── */
function IndigoToggle({ enabled, onToggle, disabled }: { enabled: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); if (!disabled) onToggle(); }}
      disabled={disabled}
      style={{
        width: 44, height: 24, borderRadius: 12, border: 'none',
        background: enabled ? INDIGO : '#E2E8F0',
        position: 'relative', flexShrink: 0, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.25s ease', opacity: disabled ? 0.5 : 1,
      }}
    >
      <div style={{
        width: 18, height: 18, borderRadius: '50%', background: '#fff',
        position: 'absolute', top: 3, left: enabled ? 23 : 3,
        transition: 'left 0.22s ease',
        boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
      }} />
    </button>
  );
}

/* ─── RowItem ────────────────────────────────────────────────────────────── */
interface RowItemProps {
  icon?: React.ElementType;
  label: string;
  sub?: string;
  right?: React.ReactNode;
  onClick?: () => void;
  isLast?: boolean;
  accent?: boolean;
}
function RowItem({ icon: Icon, label, sub, right, onClick, isLast, accent }: RowItemProps) {
  return (
    <>
      <div
        style={{ ...ROW, cursor: onClick ? 'pointer' : 'default' }}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
      >
        {Icon && (
          <div style={{
            width: 32, height: 32, borderRadius: 9, flexShrink: 0,
            background: accent ? 'rgba(79,70,229,0.07)' : '#F8FAFC',
            border: `1px solid ${accent ? 'rgba(79,70,229,0.18)' : BORDER}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon size={15} color={accent ? INDIGO : MUTED} />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ ...BODY, fontSize: 15, fontWeight: 500, color: TEXT, margin: 0, lineHeight: 1.2 }}>
            {label}
          </p>
          {sub && (
            <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: '2px 0 0', lineHeight: 1.3 }}>
              {sub}
            </p>
          )}
        </div>
        {right !== undefined ? right : onClick ? <ChevronRight size={15} color="#CBD5E1" /> : null}
      </div>
      {!isLast && <div style={ROW_SEP} />}
    </>
  );
}

/* ─── System Logs Panel ──────────────────────────────────────────────────── */
function SystemLogsPanel({ userId, crashSecret }: { userId: string | null; crashSecret: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const [logs, setLogs] = useState<{ id: string; type: string; to: string; message: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    if (!userId || !crashSecret) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${userId}/logs?limit=40`, {
        headers: { 'X-Crash-Secret': crashSecret },
      });
      if (res.ok) setLogs(await res.json());
    } catch {} finally { setLoading(false); }
  };

  const toggle = () => {
    if (!expanded) fetchLogs();
    setExpanded(!expanded);
  };

  return (
    <>
      <RowItem
        icon={Terminal}
        label="System Logs"
        sub="Messaging events, crash alerts, bystander pings"
        onClick={toggle}
        isLast
        right={<ChevronDown size={15} color="#CBD5E1" style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
      />
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', borderTop: `1px solid ${BORDER}` }}
          >
            <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, padding: 14 }}>
              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
                  <Loader2 size={18} color={INDIGO} className="animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <p style={{ ...BODY, fontSize: 13, color: MUTED, textAlign: 'center', padding: '12px 0' }}>
                  No events yet.
                </p>
              ) : logs.map((log) => (
                <div key={log.id} style={{ padding: '8px 12px', borderRadius: 10, background: '#F8FAFC', border: `1px solid ${BORDER}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                    <span style={{ padding: '2px 6px', borderRadius: 4, background: 'rgba(79,70,229,0.08)', color: INDIGO, ...BODY, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      {log.type}
                    </span>
                    <span style={{ ...BODY, fontSize: 11, color: '#94A3B8' }}>
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p style={{ ...BODY, fontSize: 13, color: MUTED, margin: 0, lineHeight: 1.5 }}>{log.message}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ─── Account expand panel ────────────────────────────────────────────────── */
function AccountPanel({ userId, toast }: { userId: string | null; toast: ReturnType<typeof useToast>['toast'] }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneValid, setPhoneValid] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const load = async () => {
    if (!userId || loaded) return;
    setLoadingProfile(true);
    try {
      const d = await fetch(`/api/users/${userId}`).then(r => r.json());
      if (d.name) setName(d.name);
      if (d.email) setEmail(d.email);
      setLoaded(true);
    } catch {} finally { setLoadingProfile(false); }
  };

  const toggle = () => { if (!open) load(); setOpen(o => !o); };

  const saveName = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await fetch(`/api/users/${userId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      toast({ title: 'Display name saved', duration: 3000 });
    } catch {} finally { setSaving(false); }
  };

  const savePhone = async () => {
    if (!phone || !phoneValid) return;
    setSavingPhone(true);
    try {
      await fetch(`/api/users/${userId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      toast({ title: 'Phone number updated', duration: 3000 });
      setPhone('');
    } catch {} finally { setSavingPhone(false); }
  };

  return (
    <>
      <RowItem
        icon={User}
        label="Account"
        sub="Display name, email, phone"
        onClick={toggle}
        isLast
        accent
        right={<ChevronDown size={15} color="#CBD5E1" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
      />
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', borderTop: `1px solid ${BORDER}` }}
          >
            <div style={{ padding: '16px 16px 20px', background: '#FAFAFA' }}>
              {loadingProfile ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
                  <Loader2 size={18} color={INDIGO} className="animate-spin" />
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Name */}
                  <div>
                    <p style={{ ...BODY, fontSize: 12, color: MUTED, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 7 }}>Display Name</p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Your name"
                        style={{ flex: 1, padding: '12px 14px', borderRadius: 10, background: '#FFFFFF', border: `1.5px solid ${isFocused ? INDIGO : BORDER}`, color: TEXT, ...BODY, fontSize: 14, outline: 'none', minHeight: 48 }}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                      />
                      <button
                        onClick={saveName}
                        disabled={saving}
                        style={{ padding: '12px 14px', borderRadius: 10, border: 'none', background: INDIGO, color: '#FFFFFF', ...HEADING, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                      >
                        {saving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                        Save
                      </button>
                    </div>
                  </div>
                  {/* Email (read-only) */}
                  {email && (
                    <div>
                      <p style={{ ...BODY, fontSize: 12, color: MUTED, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 7 }}>Email (via Replit)</p>
                      <p style={{ ...BODY, fontSize: 14, color: MUTED, padding: '12px 14px', borderRadius: 10, background: '#FFFFFF', border: `1px solid ${BORDER}`, margin: 0 }}>
                        {email}
                      </p>
                    </div>
                  )}
                  {/* Phone */}
                  <div>
                    <p style={{ ...BODY, fontSize: 12, color: MUTED, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 7 }}>Phone Number</p>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                      <div style={{ flex: 1 }}>
                        <PhoneInput value={phone} onChange={(e164, valid) => { setPhone(e164); setPhoneValid(valid); }} />
                      </div>
                      <button
                        onClick={savePhone}
                        disabled={savingPhone || !phone || !phoneValid}
                        style={{ padding: '12px 14px', borderRadius: 10, border: 'none', background: phone && phoneValid ? INDIGO : '#E2E8F0', color: phone && phoneValid ? '#FFFFFF' : MUTED, ...HEADING, fontSize: 12, fontWeight: 700, cursor: phone && phoneValid ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}
                      >
                        {savingPhone ? <Loader2 size={13} className="animate-spin" /> : <Phone size={13} />}
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ─── Permissions Manager ────────────────────────────────────────────────── */
type PermStatus = 'unknown' | 'granted' | 'denied' | 'info';

interface PermDef {
  key: string;
  icon: React.ElementType;
  label: string;
  reason: string;
  request?: () => Promise<PermStatus>;
  infoOnly?: boolean;
}

function PermissionRow({ perm, status, onRequest }: { perm: PermDef; status: PermStatus; onRequest: () => void }) {
  const statusColor = status === 'granted' ? '#16A34A' : status === 'denied' ? '#DC2626' : MUTED;
  const statusLabel = status === 'granted' ? 'Granted' : status === 'denied' ? 'Denied' : status === 'info' ? 'Info' : 'Allow';
  const Icon = perm.icon;

  return (
    <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={16} color={INDIGO} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 600, color: TEXT, margin: 0 }}>{perm.label}</p>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED, margin: '2px 0 0', lineHeight: 1.5 }}>{perm.reason}</p>
      </div>
      {perm.infoOnly ? (
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', flexShrink: 0 }}>Required</span>
      ) : (
        <button
          onClick={onRequest}
          style={{
            padding: '5px 12px', borderRadius: 8, cursor: 'pointer', flexShrink: 0,
            background: status === 'granted' ? 'rgba(22,163,74,0.07)' : status === 'denied' ? 'rgba(220,38,38,0.06)' : 'rgba(79,70,229,0.07)',
            border: `1px solid ${statusColor === MUTED ? BORDER : statusColor + '40'}`,
            color: statusColor,
            fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600,
          }}
        >
          {statusLabel}
        </button>
      )}
    </div>
  );
}

function PermissionsPanel() {
  const [statuses, setStatuses] = useState<Record<string, PermStatus>>({
    location: 'unknown',
    camera: 'unknown',
    motion: 'unknown',
    notifications: 'unknown',
    background: 'info',
    overlay: 'info',
  });

  useEffect(() => {
    if ('permissions' in navigator) {
      navigator.permissions.query({ name: 'geolocation' }).then(r => setStatuses(s => ({ ...s, location: r.state === 'granted' ? 'granted' : r.state === 'denied' ? 'denied' : 'unknown' })));
      navigator.permissions.query({ name: 'camera' as PermissionName }).then(r => setStatuses(s => ({ ...s, camera: r.state === 'granted' ? 'granted' : r.state === 'denied' ? 'denied' : 'unknown' }))).catch(() => {});
    }
    if ('Notification' in window && Notification.permission !== 'default') {
      setStatuses(s => ({ ...s, notifications: Notification.permission === 'granted' ? 'granted' : 'denied' }));
    }
  }, []);

  const PERMS: PermDef[] = [
    {
      key: 'location',
      icon: MapPin,
      label: 'Location — Always Allow',
      reason: 'Required by crash detection to send your position to emergency contacts.',
      request: async () => {
        return new Promise(resolve => {
          navigator.geolocation.getCurrentPosition(
            () => resolve('granted'),
            () => resolve('denied'),
            { timeout: 8000 },
          );
        });
      },
    },
    {
      key: 'camera',
      icon: Camera,
      label: 'Camera',
      reason: 'Required for the QR scanner to identify ROKNE tags.',
      request: async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          stream.getTracks().forEach(t => t.stop());
          return 'granted';
        } catch {
          return 'denied';
        }
      },
    },
    {
      key: 'motion',
      icon: Activity,
      label: 'Motion & Fitness',
      reason: 'Enables G-force monitoring for crash detection via device accelerometer.',
      request: async () => {
        try {
          if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
            const result = await (DeviceMotionEvent as any).requestPermission();
            return result === 'granted' ? 'granted' : 'denied';
          }
          return 'granted';
        } catch {
          return 'denied';
        }
      },
    },
    {
      key: 'notifications',
      icon: Bell,
      label: 'Notifications',
      reason: 'Allows crash SOS alerts and bystander pings to reach you.',
      request: async () => {
        if (!('Notification' in window)) return 'denied';
        const result = await Notification.requestPermission();
        return result === 'granted' ? 'granted' : 'denied';
      },
    },
    {
      key: 'background',
      icon: Wifi,
      label: 'Background Execution',
      reason: 'Install ROKNE to your home screen so the privacy shield works even when the browser is closed.',
      infoOnly: true,
    },
    {
      key: 'overlay',
      icon: Layers,
      label: 'Screen Overlay (PWA)',
      reason: 'The crash SOS countdown appears over other content when a collision is detected.',
      infoOnly: true,
    },
  ];

  const handleRequest = async (perm: PermDef) => {
    if (!perm.request) return;
    setStatuses(s => ({ ...s, [perm.key]: 'unknown' }));
    const result = await perm.request();
    setStatuses(s => ({ ...s, [perm.key]: result }));
  };

  const granted = Object.values(statuses).filter(v => v === 'granted').length;
  const total = PERMS.filter(p => !p.infoOnly).length;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px 8px', borderBottom: `1px solid ${BORDER}` }}>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED }}>Safety permissions</span>
        <span style={{ fontFamily: 'Montserrat, sans-serif', fontSize: 13, fontWeight: 700, color: granted === total ? '#16A34A' : '#F59E0B' }}>
          {granted}/{total} Active
        </span>
      </div>
      {PERMS.map((perm, i) => (
        <React.Fragment key={perm.key}>
          {i > 0 && <div style={{ height: 1, background: BORDER, margin: '0 16px' }} />}
          <PermissionRow perm={perm} status={statuses[perm.key]} onRequest={() => handleRequest(perm)} />
        </React.Fragment>
      ))}
    </div>
  );
}

/* ─── Main Settings page ─────────────────────────────────────────────────── */
export function Settings() {
  const { userId, crashSecret, guardianEnabled, setGuardianEnabled, logout } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const [displayName, setDisplayName] = useState('');
  const [displayEmail, setDisplayEmail] = useState('');
  const [loadingAvatar, setLoadingAvatar] = useState(true);
  const [referralCount, setReferralCount] = useState(0);

  const [notifSOS, setNotifSOS] = useState(true);
  const [notifParking, setNotifParking] = useState(true);
  const [notifSystem, setNotifSystem] = useState(false);
  const [bystanderVisible, setBystanderVisible] = useState(true);

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/users/${userId}`)
      .then(r => r.json())
      .then(d => {
        if (d.name) setDisplayName(d.name);
        if (d.email) setDisplayEmail(d.email);
      })
      .catch(() => {})
      .finally(() => setLoadingAvatar(false));

    fetch(`/api/users/${userId}/referral/check`)
      .then(r => r.json())
      .then(d => setReferralCount(d.referralCount ?? 0))
      .catch(() => {});
  }, [userId]);

  const initials = displayName
    ? displayName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const handleLogout = () => { logout(); navigate('/register'); };
  const handleInvite = () => navigate('/invite');

  const handleGuardianToggle = async () => {
    if (guardianEnabled) { setGuardianEnabled(false); return; }
    try { await new Promise<void>((res, rej) => navigator.geolocation.getCurrentPosition(() => res(), rej, { timeout: 5000 })); } catch {}
    try {
      if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
        await (DeviceMotionEvent as any).requestPermission();
      }
    } catch {}
    prewarmAudioContext();
    setGuardianEnabled(true);
  };

  return (
    <div style={{ minHeight: '100vh', background: BG, paddingBottom: 112 }}>

      {/* Sticky header */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(248,250,252,0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${BORDER}`,
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: TEXT, margin: 0 }}>ROKNE</p>
          <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: MUTED, margin: 0 }}>Profile</p>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 20px' }}>

        {/* USER PROFILE CARD */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ background: '#FFFFFF', border: `1px solid ${BORDER}`, borderRadius: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', padding: '20px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 16 }}
        >
          <div style={{
            width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(79,70,229,0.05))',
            border: `1.5px solid rgba(79,70,229,0.25)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {loadingAvatar ? (
              <Loader2 size={18} color={INDIGO} className="animate-spin" />
            ) : (
              <span style={{ ...HEADING, fontSize: 18, fontWeight: 800, color: INDIGO }}>
                {initials}
              </span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
              <p style={{ ...HEADING, fontSize: 17, fontWeight: 700, color: TEXT, margin: 0 }}>
                {displayName || 'ROKNE User'}
              </p>
              {referralCount > 0 && <FounderBadge count={referralCount} compact />}
            </div>
            <p style={{ ...BODY, fontSize: 13, color: MUTED, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {displayEmail || 'No email on file'}
            </p>
          </div>
          {!crashSecret && (
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B', flexShrink: 0, boxShadow: '0 0 6px #F59E0B' }} />
          )}
        </motion.div>

        {/* ACCOUNT */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Account</p>
          <div style={CARD}>
            <AccountPanel userId={userId} toast={toast} />
          </div>
        </motion.div>

        {/* SAFETY */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Safety</p>
          <div style={CARD}>
            <RowItem
              icon={Zap}
              label="Crash Detection"
              sub={guardianEnabled ? 'Active · Monitoring impacts' : 'Inactive — tap to enable'}
              accent={guardianEnabled}
              right={<IndigoToggle enabled={guardianEnabled} onToggle={handleGuardianToggle} />}
            />
            <RowItem
              icon={Users}
              label="Emergency Contacts"
              sub="Manage your ICE contacts"
              onClick={() => navigate('/emergency-contacts')}
            />
            <RowItem
              icon={ChevronRight as React.ElementType}
              label="Register Vehicle"
              sub="Add or update a vehicle"
              onClick={() => navigate('/register-vehicle')}
              isLast
            />
          </div>
        </motion.div>

        {/* PRIVACY */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Privacy</p>
          <div style={CARD}>
            <RowItem
              icon={Eye}
              label="Bystander Portal"
              sub="Allow public access to your vehicle QR tag"
              right={<IndigoToggle enabled={bystanderVisible} onToggle={() => setBystanderVisible(v => !v)} />}
            />
            <RowItem
              icon={Shield}
              label="Privacy Policy"
              sub="How ROKNE handles your data"
              onClick={() => navigate('/privacy')}
            />
            <RowItem
              icon={Lock}
              label="Terms of Service"
              sub="Platform usage agreement"
              onClick={() => navigate('/terms')}
              isLast
            />
          </div>
        </motion.div>

        {/* NOTIFICATIONS */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Notifications</p>
          <div style={CARD}>
            <RowItem
              icon={Bell}
              label="SOS Alerts"
              sub="Critical crash detection notifications"
              right={<IndigoToggle enabled={notifSOS} onToggle={() => setNotifSOS(v => !v)} />}
              accent
            />
            <RowItem
              icon={Bell}
              label="Parking Reminders"
              sub="Bystander pings and vehicle alerts"
              right={<IndigoToggle enabled={notifParking} onToggle={() => setNotifParking(v => !v)} />}
            />
            <RowItem
              icon={Bell}
              label="App Updates"
              sub="New features and announcements"
              right={<IndigoToggle enabled={notifSystem} onToggle={() => setNotifSystem(v => !v)} />}
              isLast
            />
          </div>
        </motion.div>

        {/* PREFERENCES */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Preferences</p>
          <div style={CARD}>
            <RowItem
              icon={Globe}
              label="App Language"
              sub="Arabic · Nepali · Coming soon"
              right={
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ ...BODY, fontSize: 13, color: MUTED }}>English</span>
                  <ChevronRight size={14} color="#CBD5E1" />
                </div>
              }
              isLast
            />
          </div>
        </motion.div>

        {/* SUPPORT */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Support</p>
          <div style={CARD}>
            <RowItem
              icon={HelpCircle}
              label="Help & Feedback"
              sub="Report an issue or share feedback"
              onClick={() => toast({ title: 'Support coming soon', description: 'Email support@rokne.app for now.', duration: 4000 })}
              accent
            />
            <RowItem
              icon={Users}
              label="Invite Friends"
              sub="Grow the ROKNE safety network"
              onClick={handleInvite}
              isLast
            />
          </div>
        </motion.div>

        {/* SAFETY PERMISSIONS */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Safety Permissions</p>
          <div style={CARD}>
            <PermissionsPanel />
          </div>
        </motion.div>

        {/* ABOUT */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>About</p>
          <div style={CARD}>
            <RowItem
              icon={Info}
              label="Version"
              right={<span style={{ ...BODY, fontSize: 13, color: MUTED }}>1.0.0-beta</span>}
              sub="ROKNE Vehicle Privacy & Safety"
            />
            <div style={ROW_SEP} />
            <SystemLogsPanel userId={userId} crashSecret={crashSecret} />
          </div>
        </motion.div>

        {/* LOG OUT */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <button
            onClick={handleLogout}
            style={{
              width: '100%', padding: '16px 0', borderRadius: 16,
              background: 'rgba(239,68,68,0.04)',
              border: '1px solid rgba(239,68,68,0.18)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              ...BODY, fontSize: 15, fontWeight: 600, color: '#DC2626',
              cursor: 'pointer',
            }}
          >
            <LogOut size={16} />
            Log Out
          </button>
        </motion.div>

      </div>
    </div>
  );
}
