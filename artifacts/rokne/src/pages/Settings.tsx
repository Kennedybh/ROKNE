import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { useToast } from '@/hooks/use-toast';
import {
  Shield, User, Phone, Zap, LogOut, ChevronRight,
  Loader2, CheckCircle, AlertCircle, Lock, Terminal,
} from 'lucide-react';

/* ── Style constants ──────────────────────────────────────────────────── */
const BG = '#020617';
const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.7)',
  backdropFilter: 'blur(15px)',
  WebkitBackdropFilter: 'blur(15px)',
  border: '0.5px solid rgba(255,255,255,0.1)',
  borderRadius: 14,
  padding: '20px 22px',
};
const LABEL: React.CSSProperties = {
  fontFamily: 'Inter, sans-serif',
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: '0.18em',
  color: 'rgba(192,192,192,0.5)',
  textTransform: 'uppercase',
  display: 'block',
  marginBottom: 7,
};
const INPUT_WRAP = (focused: boolean): React.CSSProperties => ({
  background: '#1E293B',
  border: `1px solid ${focused ? '#22D3EE' : '#C0C0C0'}`,
  borderRadius: 8,
  transition: 'border-color 0.15s ease',
});
const INPUT_BASE: React.CSSProperties = {
  width: '100%',
  background: 'transparent',
  border: 'none',
  outline: 'none',
  color: '#F8FAFC',
  fontFamily: 'Inter, sans-serif',
  fontSize: 14,
  padding: '13px 18px',
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={{ marginBottom: 14 }}><label style={LABEL}>{label}</label>{children}</div>;
}

function InputField({ value, onChange, placeholder, type = 'text', readOnly }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; type?: string; readOnly?: boolean;
}) {
  const [f, setF] = useState(false);
  return (
    <div style={INPUT_WRAP(f && !readOnly)}>
      <input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        type={type}
        readOnly={readOnly}
        onFocus={() => setF(true)}
        onBlur={() => setF(false)}
        style={{ ...INPUT_BASE, opacity: readOnly ? 0.45 : 1, cursor: readOnly ? 'default' : 'text' }}
      />
    </div>
  );
}

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
      <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={14} color="#22D3EE" />
      </div>
      <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#E2E8F0', letterSpacing: '0.04em' }}>{title}</span>
    </div>
  );
}

/* ── System Logs Panel ────────────────────────────────────────────────── */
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
    <div>
      <button
        onClick={toggle}
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        <div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#E2E8F0', margin: '0 0 2px', fontWeight: 500 }}>System Logs</p>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#334155', margin: 0 }}>Messaging events, crash alerts, bystander pings</p>
        </div>
        <ChevronRight size={14} color="#475569" style={{ transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          style={{ overflow: 'hidden' }}
        >
          <div style={{ marginTop: 12, maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>
                <Loader2 size={20} color="#22D3EE" className="animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#334155', textAlign: 'center', padding: '16px 0' }}>
                No events yet. Trigger a crash alert or bystander ping to see logs here.
              </p>
            ) : logs.map((log) => (
              <div key={log.id} style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(0,0,0,0.25)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ padding: '1px 6px', borderRadius: 4, background: 'rgba(34,211,238,0.08)', border: '0.5px solid rgba(34,211,238,0.2)', color: '#22D3EE', fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600, textTransform: 'uppercase' }}>
                    {log.type}
                  </span>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#334155' }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#475569', margin: '0 0 2px' }}>→ {log.to}</p>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', margin: 0, lineHeight: 1.5 }}>{log.message}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/* ── Guardian toggle ──────────────────────────────────────────────────── */
function GuardianToggle({ enabled, onToggle }: { enabled: boolean; onToggle: (v: boolean) => void }) {
  const [requesting, setRequesting] = useState(false);

  const handleToggle = async () => {
    if (enabled) { onToggle(false); return; }
    setRequesting(true);
    try {
      await new Promise<void>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(() => resolve(), reject, { timeout: 6000 })
      );
    } catch { /* location denied – proceed anyway */ }
    try {
      if (typeof (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission === 'function') {
        await (DeviceMotionEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission();
      }
    } catch { /* motion denied */ }
    onToggle(true);
    setRequesting(false);
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ flex: 1, paddingRight: 16 }}>
        <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#E2E8F0', margin: '0 0 4px' }}>
          Kinetic Guardian
        </p>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569', lineHeight: 1.6, margin: 0 }}>
          Uses accelerometer &amp; GPS to detect high-impact crashes. Alerts ICE contacts automatically.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: enabled ? '#22D3EE' : '#334155' }} />
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: enabled ? '#22D3EE' : '#475569' }}>
            {enabled ? 'Active · Monitoring' : 'Inactive'}
          </span>
        </div>
      </div>
      <button
        onClick={handleToggle}
        disabled={requesting}
        style={{ width: 48, height: 26, borderRadius: 13, border: 'none', cursor: requesting ? 'not-allowed' : 'pointer', background: enabled ? '#22D3EE' : 'rgba(255,255,255,0.08)', transition: 'background 0.3s ease', position: 'relative', flexShrink: 0 }}
      >
        <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#FFFFFF', position: 'absolute', top: 3, left: enabled ? 25 : 3, transition: 'left 0.25s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.4)' }} />
      </button>
    </div>
  );
}

/* ── Main page ────────────────────────────────────────────────────────── */
export function Settings() {
  const { userId, crashSecret, guardianEnabled, setGuardianEnabled, logout } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneValid, setPhoneValid] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/users/${userId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.name) setName(d.name);
        if (d.email) setEmail(d.email);
      })
      .catch(() => {})
      .finally(() => setIsLoadingProfile(false));
  }, [userId]);

  const saveProfile = async () => {
    setProfileError('');
    if (!name.trim()) { setProfileError('Name cannot be empty.'); return; }
    setIsSavingProfile(true);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) {
        const d = await res.json();
        setProfileError(d.message ?? 'Failed to update profile.');
        return;
      }
      toast({ title: 'Profile updated', description: 'Your display name has been saved.', duration: 4000 });
    } catch {
      setProfileError('Network error. Please try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const savePhone = async () => {
    setPhoneError('');
    if (!phone || !phoneValid) { setPhoneError('Please enter a valid international phone number.'); return; }
    setIsSavingPhone(true);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      if (!res.ok) {
        const d = await res.json();
        setPhoneError(d.message ?? 'Failed to update phone number.');
        return;
      }
      toast({ title: 'Phone number updated', description: 'Your emergency contact number has been saved.', duration: 4000 });
      setPhone('');
    } catch {
      setPhoneError('Network error. Please try again.');
    } finally {
      setIsSavingPhone(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/register');
  };

  if (isLoadingProfile) {
    return (
      <div style={{ minHeight: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} color="#22D3EE" className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: BG }}>
      {/* Nav */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,6,23,0.88)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>
        <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: '#E2E8F0' }}>ROKNE</span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>Settings</span>
        </div>
      </nav>

      <main style={{ maxWidth: 600, margin: '0 auto', padding: '32px 20px 32px' }}>

        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 24, color: '#E2E8F0', letterSpacing: '0.02em', margin: '0 0 6px' }}>
            Account Settings
          </h1>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#475569', margin: 0 }}>
            Manage your profile, contact info, and safety sensors.
          </p>
        </motion.div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Crash secret status */}
          {!crashSecret && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ display: 'flex', gap: 10, padding: '12px 16px', borderRadius: 10, background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)' }}>
              <AlertCircle size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 12, color: '#f59e0b', margin: '0 0 2px' }}>
                  Crash Protection Needs Re-Login
                </p>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#64748B', margin: 0, lineHeight: 1.5 }}>
                  Your crash secret is missing. Please log out and log back in to reactivate Kinetic Guardian dispatch.
                </p>
              </div>
            </motion.div>
          )}

          {/* ── Profile Section ── */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <div style={GLASS}>
              <SectionHeader icon={User} title="Profile" />
              <Field label="Display Name">
                <InputField value={name} onChange={setName} placeholder="Jane Smith" />
              </Field>
              <Field label="Email Address">
                <InputField value={email} placeholder={email} readOnly />
              </Field>
              {profileError && (
                <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', padding: '8px 12px', borderRadius: 7, background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.18)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif', marginBottom: 12 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                  {profileError}
                </div>
              )}
              <button
                onClick={saveProfile}
                disabled={isSavingProfile}
                style={{ padding: '11px 24px', borderRadius: 8, border: 'none', cursor: isSavingProfile ? 'not-allowed' : 'pointer', opacity: isSavingProfile ? 0.7 : 1, background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 13, letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                {isSavingProfile ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                {isSavingProfile ? 'Saving…' : 'Save Name'}
              </button>
            </div>
          </motion.div>

          {/* ── Phone Number ── */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div style={GLASS}>
              <SectionHeader icon={Phone} title="Phone Number" />
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569', marginBottom: 14, lineHeight: 1.6 }}>
                Your phone number is encrypted at rest. Update it below — we'll send a confirmation to your ICE contacts.
              </p>
              <Field label="New Phone Number">
                <PhoneInput
                  value={phone}
                  onChange={(e164, valid) => { setPhone(e164); setPhoneValid(valid); }}
                />
              </Field>
              {phoneError && (
                <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', padding: '8px 12px', borderRadius: 7, background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.18)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif', marginBottom: 12 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                  {phoneError}
                </div>
              )}
              <button
                onClick={savePhone}
                disabled={isSavingPhone}
                style={{ padding: '11px 24px', borderRadius: 8, border: 'none', cursor: isSavingPhone ? 'not-allowed' : 'pointer', opacity: isSavingPhone ? 0.7 : 1, background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 13, letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                {isSavingPhone ? <Loader2 size={13} className="animate-spin" /> : <Phone size={13} />}
                {isSavingPhone ? 'Saving…' : 'Update Phone'}
              </button>
            </div>
          </motion.div>

          {/* ── Kinetic Guardian ── */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div style={GLASS}>
              <SectionHeader icon={Zap} title="Kinetic Guardian" />
              <GuardianToggle enabled={guardianEnabled} onToggle={setGuardianEnabled} />
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#334155', lineHeight: 1.7, marginTop: 16, paddingTop: 14, borderTop: '0.5px solid rgba(255,255,255,0.06)', margin: '14px 0 0' }}>
                Kinetic Guardian uses your device's accelerometer and GPS to detect high-impact events. Data is only transmitted during a verified emergency.
              </p>
            </div>
          </motion.div>

          {/* ── Quick links ── */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div style={GLASS}>
              <SectionHeader icon={Shield} title="Data & Privacy" />
              {[
                { label: 'Emergency Contacts', sub: 'Manage ICE contacts', path: '/emergency-contacts' },
                { label: 'Register Vehicle', sub: 'Add or update vehicle', path: '/register-vehicle' },
                { label: 'Privacy Policy', sub: 'How we handle your data', path: '/privacy' },
                { label: 'Terms of Service', sub: 'Platform usage agreement', path: '/terms' },
              ].map((item, i) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 0', borderBottom: '0.5px solid rgba(255,255,255,0.05)', background: 'none', border: 'none', borderBottomColor: 'rgba(255,255,255,0.05)', cursor: 'pointer', textAlign: 'left' }}
                >
                  <div>
                    <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#E2E8F0', margin: '0 0 2px', fontWeight: 500 }}>{item.label}</p>
                    <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#475569', margin: 0 }}>{item.sub}</p>
                  </div>
                  <ChevronRight size={14} color="#475569" />
                </button>
              ))}
            </div>
          </motion.div>

          {/* ── Advanced / System Logs ── */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
            <div style={GLASS}>
              <SectionHeader icon={Terminal} title="Advanced" />
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#334155', marginBottom: 14, lineHeight: 1.6 }}>
                Developer tools and diagnostic information. System logs record all simulated and live messaging events.
              </p>
              <SystemLogsPanel userId={userId} crashSecret={crashSecret} />
            </div>
          </motion.div>

          {/* ── Danger zone ── */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <div style={{ ...GLASS, borderColor: 'rgba(239,68,68,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(239,68,68,0.06)', border: '0.5px solid rgba(239,68,68,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Lock size={14} color="#f87171" />
                </div>
                <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#E2E8F0' }}>Session</span>
              </div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569', marginBottom: 14, lineHeight: 1.6 }}>
                Logging out removes your session and crash secret from this device. You will need to re-login to reactivate crash protection.
              </p>
              <button
                onClick={handleLogout}
                style={{ padding: '11px 20px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.3)', cursor: 'pointer', background: 'rgba(239,68,68,0.06)', color: '#f87171', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 13, letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <LogOut size={13} /> Disconnect Session
              </button>
            </div>
          </motion.div>

        </div>
      </main>
    </div>
  );
}
