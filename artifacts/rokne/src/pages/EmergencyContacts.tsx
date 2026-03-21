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

const BG = '#F8FAFC';
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';

const CARD: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
};

const LABEL: React.CSSProperties = {
  fontFamily: 'Inter, sans-serif',
  fontSize: 13,
  fontWeight: 600,
  color: TEXT,
  display: 'block',
  marginBottom: 8,
};

function fieldStyle(focused: boolean): React.CSSProperties {
  return {
    background: '#F8FAFC',
    border: `1.5px solid ${focused ? INDIGO : BORDER}`,
    borderRadius: 12,
    transition: 'border-color 0.15s ease',
  };
}

const INPUT: React.CSSProperties = {
  width: '100%',
  background: 'transparent',
  border: 'none',
  outline: 'none',
  color: TEXT,
  fontFamily: 'Inter, sans-serif',
  fontSize: 15,
  padding: '14px 16px',
  minHeight: 48,
};

const STEPS = ['Vehicle Info', 'Medical ID', 'ICE Contacts'];

function StepBar({ current }: { current: 0 | 1 | 2 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done || active ? INDIGO : '#F1F5F9', border: `2px solid ${done || active ? INDIGO : BORDER}`, transition: 'all 0.3s ease', flexShrink: 0 }}>
                {done
                  ? <CheckCircle size={14} color="#FFFFFF" fill="#FFFFFF" />
                  : <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 12, color: active ? '#FFFFFF' : '#94A3B8' }}>{i + 1}</span>}
              </div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: active ? 600 : 400, color: active ? INDIGO : done ? MUTED : '#94A3B8', textAlign: 'center', whiteSpace: 'nowrap' }}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{ flex: 1, height: 2, background: i < current ? INDIGO : BORDER, transition: 'background 0.4s ease', marginBottom: 24, borderRadius: 2 }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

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
      style={{ ...CARD, padding: '20px 22px', overflow: 'hidden' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCheck size={15} color={INDIGO} />
          </div>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 13, color: TEXT }}>
            Contact {index + 1}
          </span>
        </div>
        {canRemove && (
          <button
            onClick={onRemove}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 4, display: 'flex', alignItems: 'center', borderRadius: 6, transition: 'color 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#EF4444'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#94A3B8'; }}
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                style={INPUT}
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
                style={{ ...INPUT, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none', color: contact.relation ? TEXT : '#94A3B8' }}
              >
                <option value="" style={{ background: '#FFFFFF', color: '#94A3B8' }}>Select…</option>
                {RELATIONS.map((r) => <option key={r} value={r} style={{ background: '#FFFFFF', color: TEXT }}>{r}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label style={LABEL}>Phone Number * <span style={{ color: '#94A3B8', fontWeight: 400 }}>(international)</span></label>
          <PhoneInput
            value={contact.phone}
            onChange={(e164, valid) => onChange({ ...contact, phone: e164, phoneValid: valid })}
          />
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', marginTop: 5 }}>
            Will receive a text message if a crash event is detected
          </p>
        </div>
      </div>
    </motion.div>
  );
}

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
      <div style={{ width: 7, height: 7, borderRadius: '50%', background: state === 'granted' ? '#22C55E' : state === 'denied' ? '#EF4444' : state === 'requesting' ? '#F59E0B' : BORDER, flexShrink: 0 }} />
      <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED }}>
        {label}: {state === 'granted' ? 'Active' : state === 'denied' ? 'Denied' : state === 'requesting' ? 'Requesting…' : 'Not set'}
      </span>
    </div>
  );

  return (
    <div style={{ ...CARD, padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', gap: 14, flex: 1 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: enabled ? 'rgba(79,70,229,0.08)' : '#F8FAFC', border: `1px solid ${enabled ? 'rgba(79,70,229,0.25)' : BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.3s ease' }}>
            <Zap size={17} color={enabled ? INDIGO : '#94A3B8'} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: TEXT, margin: '0 0 2px' }}>
              Enable Crash Detection
            </p>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED, lineHeight: 1.5, margin: '0 0 10px' }}>
              Monitors your device for sudden impacts
            </p>
            {enabled && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {permBadge(locState, 'GPS Location')}
                {permBadge(motState, 'Motion Sensor')}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={requestPermissions}
          disabled={locState === 'requesting' || motState === 'requesting'}
          style={{ width: 48, height: 26, borderRadius: 13, border: 'none', cursor: 'pointer', background: enabled ? INDIGO : '#E2E8F0', transition: 'background 0.3s ease', position: 'relative', flexShrink: 0, marginTop: 2 }}
        >
          <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#FFFFFF', position: 'absolute', top: 3, left: enabled ? 25 : 3, transition: 'left 0.25s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
        </button>
      </div>

      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94A3B8', lineHeight: 1.6, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${BORDER}` }}>
        Uses your device's accelerometer and GPS to detect high-impact events. Data is only sent to your emergency contacts during a verified emergency.
      </p>
    </div>
  );
}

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

      payload.forEach((c, i) => {
        const masked = c.phone.length > 4 ? '****' + c.phone.slice(-4) : '****';
        setTimeout(() => {
          toast({
            title: `📱  MOCKED SMS — Emergency Contact ${i + 1}`,
            description: `ROKNE: You have been added as an Emergency Contact for ${userName || 'a ROKNE user'}. No action required unless an alert is triggered.`,
            duration: 7000,
          });
        }, i * 900);
      });

      navigate('/');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div style={{ minHeight: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} color={INDIGO} className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: BG }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(248,250,252,0.95)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '7px 14px', cursor: 'pointer', color: MUTED, fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500 }}
          >
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: TEXT }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 600, margin: '0 auto', padding: '36px 24px 80px' }}>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Shield size={22} color={INDIGO} />
            </div>
            <div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, letterSpacing: '0.16em', color: INDIGO, textTransform: 'uppercase', margin: '0 0 4px' }}>Step 3 of 3 · Safety Network</p>
              <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 24, color: TEXT, margin: 0 }}>Emergency Contacts</h1>
            </div>
          </div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: MUTED, lineHeight: 1.7, margin: 0 }}>
            Add up to 3 contacts. They will be notified instantly if crash detection picks up an impact.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={2} />
        </motion.div>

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

        {contacts.length < 3 && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={addContact}
            style={{ width: '100%', padding: '13px 0', borderRadius: 14, background: 'none', border: `1.5px dashed rgba(79,70,229,0.3)`, cursor: 'pointer', color: INDIGO, fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 24, transition: 'background 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(79,70,229,0.04)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
          >
            <Plus size={16} />
            Add Contact {contacts.length + 1} of 3
          </motion.button>
        )}

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <MapPin size={13} color={INDIGO} />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, letterSpacing: '0.12em', color: INDIGO, textTransform: 'uppercase' }}>
              Crash Detection
            </span>
          </div>
          <SensorCard enabled={sensorEnabled} onToggle={setSensorEnabled} />
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '12px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', color: '#DC2626', fontSize: 13, fontFamily: 'Inter, sans-serif', marginBottom: 16 }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={handleSave}
          disabled={isLoading}
          style={{ width: '100%', padding: '16px 0', borderRadius: 14, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: INDIGO, color: '#FFFFFF', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.06em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}
        >
          {isLoading
            ? <><Loader2 size={16} className="animate-spin" /> Saving…</>
            : <><Shield size={16} /> Save &amp; Activate Shield</>}
        </button>

        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94A3B8', textAlign: 'center', marginTop: 14 }}>
          You can update these contacts any time from your profile.
        </p>
      </main>
    </div>
  );
}
