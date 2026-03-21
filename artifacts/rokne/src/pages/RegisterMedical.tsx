import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { ArrowLeft, Heart, Lock, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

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
  fontFamily: 'Inter, sans-serif',
  fontSize: 14,
  padding: '13px 18px',
};

const STEPS = ['Vehicle Info', 'Medical ID', 'ICE Contacts'];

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
                {done ? <CheckCircle size={14} color="#020617" fill="#020617" /> : <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 11, color: active ? '#22D3EE' : '#475569' }}>{i + 1}</span>}
              </div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: active ? 600 : 400, color: active ? '#22D3EE' : done ? '#94A3B8' : '#475569', letterSpacing: '0.06em', textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</span>
            </div>
            {i < STEPS.length - 1 && <div style={{ flex: 1, height: 1, background: i < current ? '#22D3EE' : 'rgba(255,255,255,0.08)', transition: 'background 0.4s ease', marginBottom: 24 }} />}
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
        <select value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ ...INPUT, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' }}>
          <option value="" style={{ background: '#1E293B' }}>{placeholder ?? 'Select…'}</option>
          {options.map((o) => <option key={o} value={o} style={{ background: '#1E293B' }}>{o}</option>)}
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
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} rows={3} style={{ ...INPUT, resize: 'vertical', minHeight: 80, lineHeight: 1.5 }} />
      </div>
      {hint && <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#334155', marginTop: 5 }}>{hint}</p>}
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
        <Loader2 size={28} color="#22D3EE" className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: BG }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,6,23,0.88)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/register-vehicle')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', color: '#94A3B8', fontFamily: 'Inter, sans-serif', fontSize: 13 }}>
            <ArrowLeft size={14} /> Back
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: '#E2E8F0' }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '40px 24px 80px' }}>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Heart size={22} color="#22D3EE" />
            </div>
            <div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', margin: '0 0 4px' }}>Step 2 of 3 · Encrypted Vault</p>
              <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 26, color: '#E2E8F0', letterSpacing: '0.01em', margin: 0 }}>Medical ID</h1>
            </div>
          </div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B', lineHeight: 1.7, margin: 0 }}>
            This information is encrypted and only revealed to first responders via your ROKNE Tag. It could save your life.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={1} />
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
          <div style={{ ...GLASS, padding: '28px 28px 24px', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(34,211,238,0.07)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={16} color="#22D3EE" />
              </div>
              <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, color: '#E2E8F0', margin: 0 }}>Critical Health Data</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <SelectField label="Blood Type" value={bloodType} onChange={setBloodType} options={BLOOD_TYPES} placeholder="Select blood type" />
              <TextareaField label="Known Allergies" value={allergies} onChange={setAllergies} placeholder="e.g. Penicillin, Latex, Peanuts — or 'None known'" hint="List any medication or substance allergies that emergency responders should know." />
              <TextareaField label="Critical Medical Info" value={criticalInfo} onChange={setCriticalInfo} placeholder="e.g. Diabetic · Pacemaker fitted · On warfarin" hint="Stored encrypted. Only shared during a verified emergency scan." />
            </div>
          </div>

          {/* Encryption badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, background: 'rgba(34,211,238,0.04)', border: '0.5px solid rgba(34,211,238,0.15)', marginBottom: 24 }}>
            <Lock size={13} color="rgba(34,211,238,0.6)" />
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569', margin: 0, lineHeight: 1.5 }}>
              Critical info is AES-encrypted at rest. Only bystanders who physically scan your ROKNE Tag can view it.
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif', marginBottom: 16 }}>
                <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button onClick={handleSave} disabled={isLoading} style={{ width: '100%', padding: '15px 0', borderRadius: 10, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}>
            {isLoading ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : <><Heart size={16} /> Save &amp; Continue</>}
          </button>

          <button onClick={() => navigate('/emergency-contacts')} style={{ width: '100%', marginTop: 12, padding: '13px 0', borderRadius: 10, background: 'none', border: '0.5px solid rgba(255,255,255,0.08)', cursor: 'pointer', color: '#475569', fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 13 }}>
            Skip for now
          </button>
        </motion.div>
      </main>
    </div>
  );
}
