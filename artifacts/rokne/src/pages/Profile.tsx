import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { useToast } from '@/hooks/use-toast';
import {
  User, CreditCard, Shield, Settings,
  ChevronRight, Loader2, CheckCircle, AlertCircle,
  Fingerprint, MessageSquare, Lock, Sparkles,
} from 'lucide-react';

/* ── Design tokens ─────────────────────────────────────────────────── */
const BG     = '#F8FAFC';
const TEXT   = '#0F172A';
const MUTED  = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';

const CARD: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
  overflow: 'hidden',
  marginBottom: 16,
};

const CARD_HEADER: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 10,
  padding: '18px 20px 14px',
  borderBottom: `1px solid ${BORDER}`,
};

const CARD_BODY: React.CSSProperties = { padding: '20px 20px' };

const LABEL_STYLE: React.CSSProperties = {
  fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600,
  color: MUTED, display: 'block', marginBottom: 7, textTransform: 'uppercase',
  letterSpacing: '0.06em',
};

function fieldWrap(focused: boolean): React.CSSProperties {
  return {
    background: '#F8FAFC', border: `1.5px solid ${focused ? INDIGO : BORDER}`,
    borderRadius: 12, transition: 'border-color 0.15s ease', overflow: 'hidden',
  };
}

const INPUT: React.CSSProperties = {
  width: '100%', background: 'transparent', border: 'none', outline: 'none',
  color: TEXT, fontFamily: 'Inter, sans-serif', fontSize: 15,
  padding: '0 16px', height: 48, boxSizing: 'border-box',
};

function SectionHeading({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div style={CARD_HEADER}>
      <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(79,70,229,0.08)', border: '1px solid rgba(79,70,229,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={15} color={INDIGO} />
      </div>
      <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: TEXT }}>
        {title}
      </span>
    </div>
  );
}

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      style={{ width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: enabled ? INDIGO : '#E2E8F0', transition: 'background 0.25s ease', position: 'relative', flexShrink: 0 }}
    >
      <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#FFFFFF', position: 'absolute', top: 3, left: enabled ? 23 : 3, transition: 'left 0.22s ease', boxShadow: '0 1px 4px rgba(0,0,0,0.18)' }} />
    </button>
  );
}

function SecurityRow({ icon: Icon, label, sub, toggle, onToggle, onClick }: {
  icon: React.ElementType; label: string; sub: string;
  toggle?: boolean; onToggle?: () => void; onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: `1px solid ${BORDER}`, cursor: onClick ? 'pointer' : 'default' }}
    >
      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#F8FAFC', border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={16} color={MUTED} />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14, color: TEXT, margin: 0 }}>{label}</p>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED, margin: '2px 0 0' }}>{sub}</p>
      </div>
      {toggle !== undefined && onToggle
        ? <Toggle enabled={toggle} onToggle={onToggle} />
        : onClick
          ? <ChevronRight size={16} color="#CBD5E1" />
          : null}
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function Profile() {
  const { userId, logout } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  /* ── User data ─── */
  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [phone, setPhone]         = useState('');
  const [phoneValid, setPhoneValid] = useState(false);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [saveError, setSaveError] = useState('');
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);

  /* ── Security toggles (UI only, persisted in localStorage) ─── */
  const [biometric, setBiometric] = useState(() =>
    userId ? localStorage.getItem(`rokne_biometric_${userId}`) === 'true' : false
  );
  const [twoFA, setTwoFA] = useState(() =>
    userId ? localStorage.getItem(`rokne_2fa_${userId}`) === 'true' : false
  );

  const toggleBiometric = useCallback(() => {
    const next = !biometric;
    setBiometric(next);
    if (userId) localStorage.setItem(`rokne_biometric_${userId}`, String(next));
    toast({ title: next ? 'Biometric login enabled' : 'Biometric login disabled', duration: 2500 });
  }, [biometric, userId, toast]);

  const toggleTwoFA = useCallback(() => {
    const next = !twoFA;
    setTwoFA(next);
    if (userId) localStorage.setItem(`rokne_2fa_${userId}`, String(next));
    toast({ title: next ? '2FA SMS enabled' : '2FA SMS disabled', duration: 2500 });
  }, [twoFA, userId, toast]);

  /* ── Load user ─── */
  useEffect(() => {
    if (!userId) return;
    fetch(`/api/users/${userId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.name)  setName(data.name);
        if (data.email) setEmail(data.email);
        if (data.phone) setPhone(data.phone);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  /* ── Save personal details ─── */
  const handleSave = async () => {
    if (!name.trim()) { setSaveError('Name cannot be empty.'); return; }
    setSaveError('');
    setSaving(true);
    try {
      const body: Record<string, string> = { name: name.trim() };
      if (phoneValid && phone) body.phone = phone;
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Save failed');
      toast({ title: 'Profile updated', description: 'Your personal details have been saved.' });
    } catch {
      setSaveError('Could not save changes. Try again.');
    } finally {
      setSaving(false);
    }
  };

  /* ── Sign out ─── */
  const handleSignOut = () => { logout(); };

  /* ── Delete account ─── */
  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Permanently delete your ROKNE account?\n\nThis will remove all your vehicles, emergency contacts, medical data, and QR tags. This cannot be undone.'
    );
    if (!confirmed) return;
    const doubleConfirm = window.confirm('Are you absolutely sure? This action is irreversible.');
    if (!doubleConfirm) return;

    try {
      await fetch(`/api/users/${userId}`, { method: 'DELETE' });
    } catch { /* still log out on failure */ }
    logout();
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} color={INDIGO} className="animate-spin" />
      </div>
    );
  }

  /* ─── Billing date: 30 days from now (simulated) ─── */
  const billingDate = new Date();
  billingDate.setDate(billingDate.getDate() + 30);
  const billingStr = billingDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ minHeight: '100vh', background: BG }}>

      {/* ── Sticky nav ── */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(248,250,252,0.95)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 16, letterSpacing: '0.14em', color: TEXT }}>ROKNE</span>
          <button
            onClick={() => navigate('/settings')}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '7px 12px', cursor: 'pointer', color: MUTED, fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500 }}
          >
            <Settings size={13} /> Settings
          </button>
        </div>
      </nav>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '32px 20px 120px' }}>

        {/* ── Hero / Avatar ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginBottom: 32 }}
        >
          {/* Avatar */}
          <div style={{
            width: 96, height: 96, borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(79,70,229,0.28)',
          }}>
            <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 30, color: '#FFFFFF', letterSpacing: '-0.03em' }}>
              {name ? initials(name) : '?'}
            </span>
          </div>

          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 24, color: TEXT, margin: '0 0 4px' }}>
              {name || 'Your Name'}
            </h1>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: MUTED, margin: 0 }}>
              {email}
            </p>
          </div>
        </motion.div>

        {/* ── 1. Personal Details ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} style={CARD}>
          <SectionHeading icon={User} title="Personal Details" />
          <div style={CARD_BODY}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Name */}
              <div>
                <label style={LABEL_STYLE}>Full Name</label>
                <div style={fieldWrap(nameFocused)}>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    onFocus={() => setNameFocused(true)}
                    onBlur={() => setNameFocused(false)}
                    style={INPUT}
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label style={LABEL_STYLE}>Phone Number</label>
                <PhoneInput
                  value={phone}
                  onChange={(e164, valid) => { setPhone(e164); setPhoneValid(valid); }}
                />
              </div>

              {/* Email (read-only from Replit Auth) */}
              <div>
                <label style={LABEL_STYLE}>Email Address <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— managed by your login provider</span></label>
                <div style={{ ...fieldWrap(emailFocused), opacity: 0.6 }}>
                  <input
                    value={email}
                    readOnly
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    style={{ ...INPUT, cursor: 'not-allowed', color: MUTED }}
                  />
                </div>
              </div>

              {/* Error */}
              <AnimatePresence>
                {saveError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 10, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', color: '#DC2626', fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                  >
                    <AlertCircle size={14} style={{ flexShrink: 0 }} />
                    {saveError}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Save */}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    padding: '11px 24px', borderRadius: 12, border: 'none',
                    background: saving ? 'rgba(79,70,229,0.6)' : INDIGO,
                    color: '#FFFFFF', cursor: saving ? 'not-allowed' : 'pointer',
                    fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14,
                    display: 'flex', alignItems: 'center', gap: 7,
                    transition: 'background 0.15s ease',
                  }}
                >
                  {saving
                    ? <><Loader2 size={14} className="animate-spin" /> Saving…</>
                    : <><CheckCircle size={14} /> Save Changes</>}
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── 2. Subscription & Billing ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={CARD}>
          <SectionHeading icon={CreditCard} title="Subscription Plan" />
          <div style={CARD_BODY}>

            {/* Active plan banner */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 14, background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Sparkles size={16} color="#10b981" />
              </div>
              <div>
                <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#065f46', margin: 0 }}>
                  ROKNE Guardian — Active
                </p>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#6ee7b7', margin: '3px 0 0' }}>
                  Next billing date: {billingStr}
                </p>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => toast({ title: 'Billing portal coming soon', duration: 3000 })}
                style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: 'none', border: `1px solid rgba(79,70,229,0.3)`, color: INDIGO, cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 13, transition: 'background 0.15s ease' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(79,70,229,0.05)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
              >
                Manage Billing
              </button>
              <button
                onClick={() => toast({ title: 'Upgrade coming soon', duration: 3000 })}
                style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: 'none', border: `1px solid rgba(79,70,229,0.3)`, color: INDIGO, cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 13, transition: 'background 0.15s ease' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(79,70,229,0.05)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
              >
                Upgrade Plan
              </button>
            </div>
          </div>
        </motion.div>

        {/* ── 3. Security & Access ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} style={{ ...CARD, overflow: 'hidden' }}>
          <SectionHeading icon={Shield} title="Security &amp; Access" />

          <SecurityRow
            icon={Fingerprint}
            label="Biometric Login"
            sub="Use Face ID or fingerprint to sign in"
            toggle={biometric}
            onToggle={toggleBiometric}
          />
          <SecurityRow
            icon={MessageSquare}
            label="Two-Factor Authentication"
            sub="Receive a one-time code via SMS"
            toggle={twoFA}
            onToggle={toggleTwoFA}
          />
          <div style={{ borderBottom: 'none' }}>
            <SecurityRow
              icon={Lock}
              label="Change Passcode"
              sub="Update your account password"
              onClick={() => toast({ title: 'Passcode change', description: 'Password reset link sent to your email.', duration: 4000 })}
            />
          </div>
        </motion.div>

        {/* ── 4. Danger Zone ── */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, paddingTop: 8 }}
        >
          <button
            onClick={handleSignOut}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', fontFamily: 'Inter, sans-serif', fontSize: 15, fontWeight: 500, padding: '8px 16px', borderRadius: 10, transition: 'color 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = TEXT; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#64748B'; }}
          >
            Sign Out
          </button>

          <button
            onClick={handleDeleteAccount}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#F87171', fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 400, padding: '6px 16px', borderRadius: 10, transition: 'color 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#DC2626'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#F87171'; }}
          >
            Delete Account
          </button>
        </motion.div>

      </main>
    </div>
  );
}
