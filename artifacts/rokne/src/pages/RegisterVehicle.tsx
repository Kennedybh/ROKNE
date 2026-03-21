import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { ArrowLeft, Car, Tag, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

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

const LABEL_STYLE: React.CSSProperties = {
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
    width: '100%',
  };
}

const INPUT_STYLE: React.CSSProperties = {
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
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 32 }}>
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done || active ? INDIGO : '#F1F5F9', border: done || active ? `2px solid ${INDIGO}` : `2px solid ${BORDER}`, transition: 'all 0.3s ease', flexShrink: 0 }}>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label style={LABEL_STYLE}>{label}</label>{children}</div>;
}

function TextInput({ value, onChange, placeholder, large }: { value: string; onChange: (v: string) => void; placeholder?: string; large?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={fieldStyle(focused)}>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ ...INPUT_STYLE, fontFamily: large ? 'Montserrat, sans-serif' : 'Inter, sans-serif', fontSize: large ? 18 : 15, fontWeight: large ? 700 : 400, letterSpacing: large ? '0.08em' : 'normal', textTransform: large ? 'uppercase' : 'none' }} autoCapitalize={large ? 'characters' : 'words'} />
    </div>
  );
}

function SelectInput({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={fieldStyle(focused)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ ...INPUT_STYLE, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none', color: value ? TEXT : '#94A3B8' }}>
        <option value="" style={{ background: '#FFFFFF', color: '#94A3B8' }}>{placeholder ?? 'Select…'}</option>
        {options.map((o) => <option key={o} value={o} style={{ background: '#FFFFFF', color: TEXT }}>{o}</option>)}
      </select>
    </div>
  );
}

const COLORS = ['Black', 'White', 'Silver', 'Grey', 'Blue', 'Red', 'Green', 'Yellow', 'Orange', 'Brown', 'Gold', 'Beige', 'Purple', 'Other'];
const MAKES = ['Toyota', 'Honda', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz', 'Audi', 'Tesla', 'Volkswagen', 'Hyundai', 'Kia', 'Nissan', 'Subaru', 'Mazda', 'Lexus', 'Jeep', 'Ram', 'GMC', 'Dodge', 'Volvo', 'Jaguar', 'Land Rover', 'Porsche', 'Ferrari', 'Lamborghini', 'Other'];

export function RegisterVehicle() {
  const { userId } = useAuth();
  const [, navigate] = useLocation();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [plate, setPlate] = useState('');
  const [nickname, setNickname] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');

  const handleGenerate = async () => {
    setError('');
    if (!plate.trim()) { setError('License plate number is required.'); return; }

    setIsLoading(true);
    try {
      const res = await fetch(`/api/users/${userId}/vehicles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNumber: plate.trim().toUpperCase(),
          make: make || undefined,
          model: model || undefined,
          color: color || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message ?? 'Failed to register vehicle.'); return; }
      navigate('/register-medical');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: BG }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(248,250,252,0.95)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '7px 14px', cursor: 'pointer', color: MUTED, fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500 }}>
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: TEXT }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '36px 24px 80px' }}>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 28 }}>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, letterSpacing: '0.16em', color: INDIGO, textTransform: 'uppercase', marginBottom: 8 }}>Step 1 of 3</p>
          <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 26, color: TEXT, marginBottom: 6 }}>Register Your Vehicle</h1>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: MUTED, lineHeight: 1.6 }}>Add your vehicle to generate a secure ROKNE tag for your windscreen.</p>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={0} />
        </motion.div>

        <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
          <div style={{ ...CARD, padding: '28px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Car size={18} color={INDIGO} />
              </div>
              <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, color: TEXT, margin: 0 }}>Vehicle Details</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <Field label="License Plate Number *">
                <TextInput value={plate} onChange={setPlate} placeholder="ABC-1234" large />
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', marginTop: 6 }}>Used to generate your unique ROKNE serial tag</p>
              </Field>

              <Field label="Vehicle Nickname (optional)">
                <TextInput value={nickname} onChange={setNickname} placeholder="e.g. My Tesla, Black SUV" />
              </Field>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label="Make">
                  <SelectInput value={make} onChange={setMake} options={MAKES} placeholder="Select make" />
                </Field>
                <Field label="Model">
                  <TextInput value={model} onChange={setModel} placeholder="e.g. Camry" />
                </Field>
              </div>

              <Field label="Color">
                <SelectInput value={color} onChange={setColor} options={COLORS} placeholder="Select color" />
              </Field>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '12px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', color: '#DC2626', fontSize: 13, fontFamily: 'Inter, sans-serif', marginTop: 16 }}>
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <button onClick={handleGenerate} disabled={isLoading} style={{ width: '100%', marginTop: 24, padding: '16px 0', borderRadius: 14, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: INDIGO, color: '#FFFFFF', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.06em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}>
              {isLoading ? <><Loader2 size={16} className="animate-spin" /> Generating…</> : <><Tag size={16} /> Generate My Tag &amp; Continue</>}
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
