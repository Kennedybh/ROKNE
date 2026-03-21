import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { ArrowLeft, Heart, Lock, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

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
                {done ? <CheckCircle size={14} color="#FFFFFF" fill="#FFFFFF" /> : <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 12, color: active ? '#FFFFFF' : '#94A3B8' }}>{i + 1}</span>}
              </div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: active ? 600 : 400, color: active ? INDIGO : done ? MUTED : '#94A3B8', textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</span>
            </div>
            {i < STEPS.length - 1 && <div style={{ flex: 1, height: 2, background: i < current ? INDIGO : BORDER, transition: 'background 0.4s ease', marginBottom: 24, borderRadius: 2 }} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

function SelectField({ label, value, onChange, options, placeholder }: { label: string; value: string; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label style={LABEL}>{label}</label>
      <div style={fieldStyle(focused)}>
        <select value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ ...INPUT, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none', color: value ? TEXT : '#94A3B8' }}>
          <option value="" style={{ background: '#FFFFFF', color: '#94A3B8' }}>{placeholder ?? 'Select…'}</option>
          {options.map((o) => <option key={o} value={o} style={{ background: '#FFFFFF', color: TEXT }}>{o}</option>)}
        </select>
      </div>
    </div>
  );
}

function TextareaField({ label, value, onChange, placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label style={LABEL}>{label}</label>
      <div style={fieldStyle(focused)}>
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} rows={3} style={{ ...INPUT, resize: 'vertical', minHeight: 90, lineHeight: 1.5 }} />
      </div>
      {hint && <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', marginTop: 5 }}>{hint}</p>}
    </div>
  );
}

export function RegisterMedical() {
  const { userId } = useAuth();
  const [, navigate] = useLocation();

  const [bloodType, setBloodType] = useState('');
  const [allergies, setAllergies] = useState('');
  const [criticalInfo, setCriticalInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isFetching, setIsFetching] = useState(true);

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/users/${userId}/medical`)
      .then((r) => r.json())
      .then((d) => {
        if (d.bloodType) setBloodType(d.bloodType);
        if (d.allergies) setAllergies(d.allergies);
      })
      .catch(() => {})
      .finally(() => setIsFetching(false));
  }, [userId]);

  const handleSave = async () => {
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch(`/api/users/${userId}/medical`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bloodType: bloodType || undefined,
          allergies: allergies || undefined,
          criticalInfo: criticalInfo || 'None provided',
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.message ?? 'Failed to save medical info.');
        return;
      }
      navigate('/emergency-contacts');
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
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/register-vehicle')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '7px 14px', cursor: 'pointer', color: MUTED, fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500 }}>
            <ArrowLeft size={14} /> Back
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: TEXT }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '36px 24px 80px' }}>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Heart size={22} color={INDIGO} />
            </div>
            <div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, letterSpacing: '0.16em', color: INDIGO, textTransform: 'uppercase', margin: '0 0 4px' }}>Step 2 of 3 · Encrypted Vault</p>
              <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 24, color: TEXT, margin: 0 }}>Medical ID</h1>
            </div>
          </div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: MUTED, lineHeight: 1.7, margin: 0 }}>
            This information is encrypted and only shown to first responders when they scan your ROKNE tag. It could save your life.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={1} />
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
          <div style={{ ...CARD, padding: '28px 24px', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={16} color={INDIGO} />
              </div>
              <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, color: TEXT, margin: 0 }}>Critical Health Info</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <SelectField label="Blood Type" value={bloodType} onChange={setBloodType} options={BLOOD_TYPES} placeholder="Select blood type" />
              <TextareaField label="Known Allergies" value={allergies} onChange={setAllergies} placeholder="e.g. Penicillin, Latex, Peanuts — or 'None known'" hint="List any medication or substance allergies that emergency responders should know." />
              <TextareaField label="Critical Medical Information" value={criticalInfo} onChange={setCriticalInfo} placeholder="e.g. Diabetic · Pacemaker fitted · On warfarin" hint="Stored encrypted. Only shown during a verified emergency scan." />
            </div>
          </div>

          {/* Encryption badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 12, background: 'rgba(79,70,229,0.04)', border: '1px solid rgba(79,70,229,0.12)', marginBottom: 24 }}>
            <Lock size={14} color={`rgba(79,70,229,0.6)`} />
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED, margin: 0, lineHeight: 1.5 }}>
              Your critical info is AES-encrypted at rest. Only people who physically scan your ROKNE tag can view it.
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '12px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', color: '#DC2626', fontSize: 13, fontFamily: 'Inter, sans-serif', marginBottom: 16 }}>
                <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button onClick={handleSave} disabled={isLoading} style={{ width: '100%', padding: '16px 0', borderRadius: 14, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: INDIGO, color: '#FFFFFF', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.06em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}>
            {isLoading ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : <><Heart size={16} /> Save &amp; Continue</>}
          </button>

          <button onClick={() => navigate('/emergency-contacts')} style={{ width: '100%', marginTop: 12, padding: '14px 0', borderRadius: 14, background: 'none', border: `1px solid ${BORDER}`, cursor: 'pointer', color: MUTED, fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 14 }}>
            Skip for now
          </button>
        </motion.div>
      </main>
    </div>
  );
}
