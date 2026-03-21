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
} from 'lucide-react';

/* ─── Design tokens ──────────────────────────────────────────────────────── */
const BG = '#020617';
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

const SECTION_LABEL: React.CSSProperties = {
  ...BODY,
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: '0.2em',
  textTransform: 'uppercase',
  color: 'rgba(192,192,192,0.35)',
  padding: '0 4px 8px',
};

const CARD: React.CSSProperties = {
  background: 'rgba(15,23,42,0.72)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '0.5px solid rgba(255,255,255,0.08)',
  borderRadius: 16,
  overflow: 'hidden',
};

const ROW: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '13px 16px',
  gap: 12,
  background: 'none',
  border: 'none',
  width: '100%',
  textAlign: 'left',
  cursor: 'pointer',
};

const ROW_SEP: React.CSSProperties = {
  height: '0.5px',
  background: 'rgba(255,255,255,0.05)',
  margin: '0 16px',
};

/* ─── CyanToggle ──────────────────────────────────────────────────────────── */
function CyanToggle({ enabled, onToggle, disabled }: { enabled: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); if (!disabled) onToggle(); }}
      disabled={disabled}
      style={{
        width: 44, height: 24, borderRadius: 12, border: 'none',
        background: enabled ? '#22D3EE' : 'rgba(255,255,255,0.1)',
        position: 'relative', flexShrink: 0, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.25s ease', opacity: disabled ? 0.5 : 1,
      }}
    >
      <div style={{
        width: 18, height: 18, borderRadius: '50%', background: '#fff',
        position: 'absolute', top: 3, left: enabled ? 23 : 3,
        transition: 'left 0.22s ease',
        boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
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
            width: 30, height: 30, borderRadius: 8, flexShrink: 0,
            background: accent ? 'rgba(34,211,238,0.08)' : 'rgba(255,255,255,0.04)',
            border: `0.5px solid ${accent ? 'rgba(34,211,238,0.18)' : 'rgba(255,255,255,0.07)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon size={14} color={accent ? '#22D3EE' : '#94A3B8'} />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ ...BODY, fontSize: 14, fontWeight: 500, color: '#E2E8F0', margin: 0, lineHeight: 1.2 }}>
            {label}
          </p>
          {sub && (
            <p style={{ ...BODY, fontSize: 11, color: '#475569', margin: '2px 0 0', lineHeight: 1.3 }}>
              {sub}
            </p>
          )}
        </div>
        {right !== undefined ? right : onClick ? <ChevronRight size={14} color="#334155" /> : null}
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
        right={<ChevronDown size={14} color="#334155" style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
      />
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', borderTop: '0.5px solid rgba(255,255,255,0.05)' }}
          >
            <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, padding: 14 }}>
              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
                  <Loader2 size={18} color="#22D3EE" className="animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <p style={{ ...BODY, fontSize: 12, color: '#334155', textAlign: 'center', padding: '12px 0' }}>
                  No events yet.
                </p>
              ) : logs.map((log) => (
                <div key={log.id} style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(0,0,0,0.25)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                    <span style={{ padding: '1px 5px', borderRadius: 3, background: 'rgba(34,211,238,0.08)', color: '#22D3EE', ...BODY, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                      {log.type}
                    </span>
                    <span style={{ ...BODY, fontSize: 10, color: '#334155' }}>
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p style={{ ...BODY, fontSize: 12, color: '#94A3B8', margin: 0, lineHeight: 1.5 }}>{log.message}</p>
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
        right={<ChevronDown size={14} color="#334155" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
      />
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', borderTop: '0.5px solid rgba(255,255,255,0.05)' }}
          >
            <div style={{ padding: '16px 16px 18px' }}>
              {loadingProfile ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
                  <Loader2 size={18} color="#22D3EE" className="animate-spin" />
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Name */}
                  <div>
                    <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.4)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 6 }}>Display Name</p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Your name"
                        style={{ flex: 1, padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: `1px solid ${isFocused ? '#22D3EE' : 'rgba(255,255,255,0.1)'}`, color: '#F8FAFC', ...BODY, fontSize: 14, outline: 'none' }}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                      />
                      <button
                        onClick={saveName}
                        disabled={saving}
                        style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#22D3EE', color: '#020617', ...HEADING, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, letterSpacing: '0.06em' }}
                      >
                        {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                        Save
                      </button>
                    </div>
                  </div>
                  {/* Email (read-only) */}
                  {email && (
                    <div>
                      <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.4)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 6 }}>Email (via Replit)</p>
                      <p style={{ ...BODY, fontSize: 13, color: 'rgba(192,192,192,0.5)', padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '0.5px solid rgba(255,255,255,0.06)', margin: 0 }}>
                        {email}
                      </p>
                    </div>
                  )}
                  {/* Phone */}
                  <div>
                    <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.4)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 6 }}>Phone Number</p>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                      <div style={{ flex: 1 }}>
                        <PhoneInput value={phone} onChange={(e164, valid) => { setPhone(e164); setPhoneValid(valid); }} />
                      </div>
                      <button
                        onClick={savePhone}
                        disabled={savingPhone || !phone || !phoneValid}
                        style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: phone && phoneValid ? '#22D3EE' : 'rgba(34,211,238,0.15)', color: phone && phoneValid ? '#020617' : 'rgba(34,211,238,0.4)', ...HEADING, fontSize: 11, fontWeight: 700, cursor: phone && phoneValid ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: 5, letterSpacing: '0.06em', flexShrink: 0 }}
                      >
                        {savingPhone ? <Loader2 size={12} className="animate-spin" /> : <Phone size={12} />}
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

/* ─── Main Settings page ─────────────────────────────────────────────────── */
export function Settings() {
  const { userId, crashSecret, guardianEnabled, setGuardianEnabled, logout } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  /* user profile (for avatar) */
  const [displayName, setDisplayName] = useState('');
  const [displayEmail, setDisplayEmail] = useState('');
  const [loadingAvatar, setLoadingAvatar] = useState(true);

  /* notification toggles */
  const [notifSOS, setNotifSOS] = useState(true);
  const [notifParking, setNotifParking] = useState(true);
  const [notifSystem, setNotifSystem] = useState(false);

  /* privacy toggles */
  const [bystanderVisible, setBystanderVisible] = useState(true);

  /* invite copy */
  const [inviteCopied, setInviteCopied] = useState(false);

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
  }, [userId]);

  const initials = displayName
    ? displayName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const handleLogout = () => { logout(); navigate('/register'); };

  const handleInvite = () => {
    const link = `${window.location.origin}?ref=rokne`;
    navigator.clipboard.writeText(link);
    setInviteCopied(true);
    toast({ title: 'Invite link copied!', description: 'Share it to grow the ROKNE network.', duration: 4000 });
    setTimeout(() => setInviteCopied(false), 3000);
  };

  const handleGuardianToggle = async () => {
    if (guardianEnabled) { setGuardianEnabled(false); return; }
    try { await new Promise<void>((res, rej) => navigator.geolocation.getCurrentPosition(() => res(), rej, { timeout: 5000 })); } catch {}
    try {
      if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
        await (DeviceMotionEvent as any).requestPermission();
      }
    } catch {}
    setGuardianEnabled(true);
  };

  return (
    <div style={{ minHeight: '100vh', background: BG, paddingBottom: 90 }}>

      {/* ── Sticky header ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(2,6,23,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '0.5px solid rgba(255,255,255,0.06)',
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: '#F8FAFC', margin: 0 }}>ROKNE</p>
          <p style={{ ...BODY, fontSize: 12, fontWeight: 600, color: '#475569', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>Settings</p>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 20px' }}>

        {/* ── USER PROFILE CARD ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ ...CARD, padding: '20px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 16 }}
        >
          {/* Avatar */}
          <div style={{
            width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(34,211,238,0.2), rgba(34,211,238,0.05))',
            border: '1.5px solid rgba(34,211,238,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {loadingAvatar ? (
              <Loader2 size={18} color="#22D3EE" className="animate-spin" />
            ) : (
              <span style={{ ...HEADING, fontSize: 18, fontWeight: 800, color: '#22D3EE', letterSpacing: '0.04em' }}>
                {initials}
              </span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ ...HEADING, fontSize: 17, fontWeight: 700, color: '#F8FAFC', margin: '0 0 3px', letterSpacing: '0.02em' }}>
              {displayName || 'ROKNE User'}
            </p>
            <p style={{ ...BODY, fontSize: 12, color: '#475569', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {displayEmail || 'No email on file'}
            </p>
          </div>
          {!crashSecret && (
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', flexShrink: 0, boxShadow: '0 0 6px #f59e0b' }} />
          )}
        </motion.div>

        {/* ── ACCOUNT ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Account</p>
          <div style={CARD}>
            <AccountPanel userId={userId} toast={toast} />
          </div>
        </motion.div>

        {/* ── SAFETY ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Safety</p>
          <div style={CARD}>
            <RowItem
              icon={Zap}
              label="Kinetic Guardian"
              sub={guardianEnabled ? 'Active · Monitoring crashes' : 'Inactive'}
              accent={guardianEnabled}
              right={<CyanToggle enabled={guardianEnabled} onToggle={handleGuardianToggle} />}
            />
            <RowItem
              icon={Users}
              label="Emergency Contacts"
              sub="Manage ICE contacts"
              onClick={() => navigate('/emergency-contacts')}
            />
            <RowItem
              icon={ChevronRight as React.ElementType}
              label="Register Vehicle"
              sub="Add or update vehicle node"
              onClick={() => navigate('/register-vehicle')}
              isLast
            />
          </div>
        </motion.div>

        {/* ── PRIVACY ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Privacy</p>
          <div style={CARD}>
            <RowItem
              icon={Eye}
              label="Bystander Portal"
              sub="Allow public access to your vehicle QR tag"
              right={<CyanToggle enabled={bystanderVisible} onToggle={() => setBystanderVisible(v => !v)} />}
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

        {/* ── NOTIFICATIONS ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Notifications</p>
          <div style={CARD}>
            <RowItem
              icon={Bell}
              label="SOS Alerts"
              sub="Critical crash detection notifications"
              right={<CyanToggle enabled={notifSOS} onToggle={() => setNotifSOS(v => !v)} />}
              accent
            />
            <RowItem
              icon={Bell}
              label="Parking Reminders"
              sub="Bystander pings and vehicle alerts"
              right={<CyanToggle enabled={notifParking} onToggle={() => setNotifParking(v => !v)} />}
            />
            <RowItem
              icon={Bell}
              label="System Updates"
              sub="App and feature announcements"
              right={<CyanToggle enabled={notifSystem} onToggle={() => setNotifSystem(v => !v)} />}
              isLast
            />
          </div>
        </motion.div>

        {/* ── PREFERENCES ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Preferences</p>
          <div style={CARD}>
            <RowItem
              icon={Globe}
              label="App Language"
              sub="Arabic · Nepali · Coming soon"
              right={
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ ...BODY, fontSize: 13, color: '#475569' }}>English</span>
                  <ChevronRight size={14} color="#334155" />
                </div>
              }
              isLast
            />
          </div>
        </motion.div>

        {/* ── SUPPORT ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>Support</p>
          <div style={CARD}>
            <RowItem
              icon={HelpCircle}
              label="Help & Feedback"
              sub="Report issues or share feedback"
              onClick={() => toast({ title: 'Support coming soon', description: 'Email support@rokne.app for now.', duration: 4000 })}
              accent
            />
            <RowItem
              icon={Users}
              label="Invite Friends"
              sub="Grow the ROKNE safety network"
              onClick={handleInvite}
              isLast
              right={
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ ...BODY, fontSize: 12, color: inviteCopied ? '#22c55e' : '#22D3EE', fontWeight: 600 }}>
                    {inviteCopied ? 'Copied!' : 'Copy Link'}
                  </span>
                  <ChevronRight size={14} color="#334155" />
                </div>
              }
            />
          </div>
        </motion.div>

        {/* ── ABOUT ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} style={{ marginBottom: 24 }}>
          <p style={SECTION_LABEL}>About</p>
          <div style={CARD}>
            <RowItem
              icon={Info}
              label="Version"
              right={<span style={{ ...BODY, fontSize: 13, color: '#334155' }}>1.0.0-beta</span>}
              sub="ROKNE Vehicle Privacy & Safety"
            />
            <div style={ROW_SEP} />
            {/* Advanced / System Logs hidden inside About */}
            <SystemLogsPanel userId={userId} crashSecret={crashSecret} />
          </div>
        </motion.div>

        {/* ── LOG OUT ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <button
            onClick={handleLogout}
            style={{
              width: '100%', padding: '15px 0', borderRadius: 16,
              background: 'rgba(239,68,68,0.04)',
              border: '0.5px solid rgba(239,68,68,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              ...BODY, fontSize: 15, fontWeight: 600, color: '#f87171',
              cursor: 'pointer', letterSpacing: '0.04em',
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
