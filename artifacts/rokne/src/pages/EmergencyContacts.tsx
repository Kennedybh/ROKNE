import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { useToast } from '@/hooks/use-toast';
import {
  Shield, ArrowLeft, Plus, Trash2, UserCheck,
  CheckCircle, AlertCircle, Loader2, Zap, MapPin,
} from 'lucide-react';

/* ── Style constants ──────────────────────────────────────────────────── */
const BG = '#020617';
const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.7)',
  backdropFilter: 'blur(15px)',
  WebkitBackdropFilter: 'blur(15px)',
  border: '0.5px solid rgba(255,255,255,0.1)',
  borderRadius: 14,
};
const LABEL: React.CSSProperties = {
  fontFamily: 'Inter, sans-serif',
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: '0.18em',
  color: 'rgba(192,192,192,0.55)',
  textTransform: 'uppercase',
  display: 'block',
  marginBottom: 8,
};

function fieldStyle(focused: boolean): React.CSSProperties {
  return {
    background: '#1E293B',
    border: `1px solid ${focused ? '#22D3EE' : '#C0C0C0'}`,
    borderRadius: 8,
    transition: 'border-color 0.15s ease',
  };
}

const INPUT: React.CSSProperties = {
  width: '100%',
  background: 'transparent',
  border: 'none',
  outline: 'none',
  color: '#F8FAFC',
  fontFamily: 'Montserrat, sans-serif',
  fontSize: 14,
  padding: '13px 18px',
};

/* ── Step progress bar (shared with vehicle page) ─────────────────────── */
const STEPS = ['Vehicle Info', 'Emergency Contacts', 'Get Tag'];

function StepBar({ current }: { current: 0 | 1 | 2 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 36 }}>
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? '#22D3EE' : active ? 'rgba(34,211,238,0.15)' : 'rgba(255,255,255,0.04)', border: active ? '1.5px solid #22D3EE' : done ? '1.5px solid #22D3EE' : '1px solid rgba(255,255,255,0.12)', transition: 'all 0.3s ease', flexShrink: 0 }}>
                {done
                  ? <CheckCircle size={14} color="#020617" fill="#020617" />
                  : <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 11, color: active ? '#22D3EE' : '#475569' }}>{i + 1}</span>}
              </div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: active ? 600 : 400, color: active ? '#22D3EE' : done ? '#94A3B8' : '#475569', letterSpacing: '0.06em', textAlign: 'center', whiteSpace: 'nowrap' }}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{ flex: 1, height: 1, background: i < current ? '#22D3EE' : 'rgba(255,255,255,0.08)', transition: 'background 0.4s ease', marginBottom: 24 }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/* ── Contact card ─────────────────────────────────────────────────────── */
interface Contact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  phoneValid: boolean;
}

const RELATIONS = ['Spouse', 'Partner', 'Parent', 'Sibling', 'Child', 'Friend', 'Colleague', 'Other'];

function newContact(): Contact {
  return { id: Math.random().toString(36).slice(2), name: '', relation: '', phone: '', phoneValid: false };
}

function ContactCard({
  contact, index, onChange, onRemove, canRemove,
}: {
  contact: Contact;
  index: number;
  onChange: (c: Contact) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const [nameFocused, setNameFocused] = useState(false);
  const [relFocused, setRelFocused] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.25 }}
      style={{ ...GLASS, padding: '20px 22px', overflow: 'hidden' }}
    >
      {/* Card header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(34,211,238,0.07)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCheck size={14} color="#22D3EE" />
          </div>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 12, color: '#94A3B8', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
            ICE Contact {index + 1}
          </span>
        </div>
        {canRemove && (
          <button
            onClick={onRemove}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: 4, display: 'flex', alignItems: 'center', borderRadius: 6, transition: 'color 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#f87171'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#475569'; }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Name + Relationship side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={LABEL}>Full Name *</label>
            <div style={fieldStyle(nameFocused)}>
              <input
                value={contact.name}
                onChange={(e) => onChange({ ...contact, name: e.target.value })}
                placeholder="Jane Smith"
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                style={{ ...INPUT, fontFamily: 'Montserrat, sans-serif' }}
              />
            </div>
          </div>
          <div>
            <label style={LABEL}>Relationship *</label>
            <div style={fieldStyle(relFocused)}>
              <select
                value={contact.relation}
                onChange={(e) => onChange({ ...contact, relation: e.target.value })}
                onFocus={() => setRelFocused(true)}
                onBlur={() => setRelFocused(false)}
                style={{ ...INPUT, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none', fontFamily: 'Inter, sans-serif' }}
              >
                <option value="" style={{ background: '#1E293B' }}>Select…</option>
                {RELATIONS.map((r) => <option key={r} value={r} style={{ background: '#1E293B' }}>{r}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Phone */}
        <div>
          <label style={LABEL}>Phone Number * <span style={{ color: '#475569', fontWeight: 400 }}>(international)</span></label>
          <PhoneInput
            value={contact.phone}
            onChange={(e164, valid) => onChange({ ...contact, phone: e164, phoneValid: valid })}
          />
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#334155', marginTop: 5 }}>
            Will receive SMS alerts if a crash event is detected
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* ── Sensor toggle card ───────────────────────────────────────────────── */
type PermState = 'idle' | 'requesting' | 'granted' | 'denied';

function SensorCard({ enabled, onToggle }: { enabled: boolean; onToggle: (v: boolean) => void }) {
  const [locState, setLocState] = useState<PermState>('idle');
  const [motState, setMotState] = useState<PermState>('idle');

  const requestPermissions = async () => {
    if (enabled) { onToggle(false); return; }

    setLocState('requesting');
    try {
      await new Promise<void>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(() => resolve(), reject, { timeout: 6000 });
      });
      setLocState('granted');
    } catch {
      setLocState('denied');
    }

    setMotState('requesting');
    try {
      if (typeof (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission === 'function') {
        const perm = await (DeviceMotionEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission();
        setMotState(perm === 'granted' ? 'granted' : 'denied');
      } else {
        setMotState('granted');
      }
    } catch {
      setMotState('granted');
    }

    onToggle(true);
  };

  const permBadge = (state: PermState, label: string) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 7, height: 7, borderRadius: '50%', background: state === 'granted' ? '#22D3EE' : state === 'denied' ? '#f87171' : state === 'requesting' ? '#f59e0b' : '#334155', flexShrink: 0 }} />
      <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#64748B' }}>
        {label}: {state === 'granted' ? 'Active' : state === 'denied' ? 'Denied' : state === 'requesting' ? 'Requesting…' : 'Not requested'}
      </span>
    </div>
  );

  return (
    <div style={{ ...GLASS, padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', gap: 14, flex: 1 }}>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: enabled ? 'rgba(34,211,238,0.1)' : 'rgba(255,255,255,0.04)', border: `0.5px solid ${enabled ? 'rgba(34,211,238,0.3)' : 'rgba(255,255,255,0.08)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.3s ease' }}>
            <Zap size={16} color={enabled ? '#22D3EE' : '#475569'} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#E2E8F0', margin: '0 0 4px' }}>
              Enable Kinetic Guardian
            </p>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#64748B', lineHeight: 1.6, margin: '0 0 10px' }}>
              Crash Detection
            </p>
            {enabled && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {permBadge(locState, 'GPS Location')}
                {permBadge(motState, 'Motion Sensor')}
              </div>
            )}
          </div>
        </div>

        {/* Toggle */}
        <button
          onClick={requestPermissions}
          disabled={locState === 'requesting' || motState === 'requesting'}
          style={{ width: 48, height: 26, borderRadius: 13, border: 'none', cursor: 'pointer', background: enabled ? '#22D3EE' : 'rgba(255,255,255,0.08)', transition: 'background 0.3s ease', position: 'relative', flexShrink: 0, marginTop: 2 }}
        >
          <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#FFFFFF', position: 'absolute', top: 3, left: enabled ? 25 : 3, transition: 'left 0.25s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.4)' }} />
        </button>
      </div>

      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#334155', lineHeight: 1.7, marginTop: 14, paddingTop: 14, borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
        Kinetic Guardian uses your device's accelerometer and GPS to detect high-impact events. Data is only transmitted during a verified emergency.
      </p>
    </div>
  );
}

/* ── Main page ────────────────────────────────────────────────────────── */
export function EmergencyContacts() {
  const { userId } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const [contacts, setContacts] = useState<Contact[]>([newContact()]);
  const [sensorEnabled, setSensorEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState('');
  const [userName, setUserName] = useState('');

  /* Load existing contacts + user name */
  useEffect(() => {
    if (!userId) return;
    Promise.all([
      fetch(`/api/users/${userId}/emergency-contacts`).then((r) => r.json()),
      fetch(`/api/users/${userId}`).then((r) => r.json()),
    ]).then(([cts, user]) => {
      if (Array.isArray(cts) && cts.length > 0) {
        setContacts(cts.map((c: { name: string; relation: string; phone: string }) => ({
          id: Math.random().toString(36).slice(2),
          name: c.name,
          relation: c.relation,
          phone: c.phone,
          phoneValid: !!c.phone,
        })));
      }
      if (user?.name) setUserName(user.name);
    }).catch(() => {}).finally(() => setIsFetching(false));
  }, [userId]);

  const updateContact = (id: string, updated: Contact) =>
    setContacts((prev) => prev.map((c) => (c.id === id ? updated : c)));

  const removeContact = (id: string) =>
    setContacts((prev) => prev.filter((c) => c.id !== id));

  const addContact = () => {
    if (contacts.length >= 3) return;
    setContacts((prev) => [...prev, newContact()]);
  };

  const handleSave = async () => {
    setError('');
    const valid = contacts.filter((c) => c.name.trim() && c.phone);
    if (valid.length === 0) {
      setError('Add at least one complete emergency contact before continuing.');
      return;
    }
    const incomplete = contacts.find((c) => (c.name.trim() && !c.phone) || (!c.name.trim() && c.phone));
    if (incomplete) {
      setError('Please complete all started contact entries.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = valid.map((c) => ({
        name: c.name.trim(),
        relation: c.relation || 'Other',
        phone: c.phone,
      }));

      const res = await fetch(`/api/users/${userId}/emergency-contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contacts: payload }),
      });

      if (!res.ok) {
        const d = await res.json();
        setError(d.message ?? 'Failed to save contacts.');
        return;
      }

      /* Toast for each contact (simulated SMS) */
      payload.forEach((c, i) => {
        const masked = c.phone.length > 4 ? '****' + c.phone.slice(-4) : '****';
        setTimeout(() => {
          toast({
            title: `📱  MOCKED SMS — ICE Contact ${i + 1}`,
            description: `ROKNE: You have been added as an Emergency Contact for ${userName || 'a ROKNE user'}. No action required unless an alert is triggered.`,
            duration: 7000,
          });
        }, i * 900);
      });

      navigate('/register-vehicle');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div style={{ minHeight: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} color="#22D3EE" className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: BG }}>
      {/* Nav */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,6,23,0.88)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>
        <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', color: '#94A3B8', fontFamily: 'Inter, sans-serif', fontSize: 13 }}
          >
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: '#E2E8F0' }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 600, margin: '0 auto', padding: '40px 24px 80px' }}>

        {/* Shield icon + heading */}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Shield size={22} color="#22D3EE" />
            </div>
            <div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', margin: '0 0 4px' }}>Step 2 of 3 · Security Vault</p>
              <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 26, color: '#E2E8F0', letterSpacing: '0.01em', margin: 0 }}>Emergency Contacts</h1>
            </div>
          </div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B', lineHeight: 1.7, margin: 0 }}>
            Set up to 3 ICE contacts. They will be notified instantly if Kinetic Guardian detects a crash event.
          </p>
        </motion.div>

        {/* Step bar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={1} />
        </motion.div>

        {/* Contact cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
          <AnimatePresence mode="popLayout">
            {contacts.map((c, i) => (
              <ContactCard
                key={c.id}
                contact={c}
                index={i}
                onChange={(updated) => updateContact(c.id, updated)}
                onRemove={() => removeContact(c.id)}
                canRemove={contacts.length > 1}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Add contact button */}
        {contacts.length < 3 && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={addContact}
            style={{ width: '100%', padding: '12px 0', borderRadius: 10, background: 'none', border: '1px dashed rgba(34,211,238,0.3)', cursor: 'pointer', color: '#22D3EE', fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 24, transition: 'border-color 0.15s ease, background 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(34,211,238,0.04)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
          >
            <Plus size={15} />
            Add Contact {contacts.length + 1} of 3
          </motion.button>
        )}

        {/* Sensor Activation card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <MapPin size={12} color="#22D3EE" />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, letterSpacing: '0.18em', color: 'rgba(34,211,238,0.7)', textTransform: 'uppercase' }}>
              Sensor Activation
            </span>
          </div>
          <SensorCard enabled={sensorEnabled} onToggle={setSensorEnabled} />
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif', marginBottom: 16 }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={isLoading}
          style={{ width: '100%', padding: '15px 0', borderRadius: 10, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}
        >
          {isLoading
            ? <><Loader2 size={16} className="animate-spin" /> Saving…</>
            : <><Shield size={16} /> Save &amp; Continue</>}
        </button>

        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#334155', textAlign: 'center', marginTop: 14 }}>
          You can update these contacts at any time from your dashboard.
        </p>
      </main>
    </div>
  );
}
