import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { ArrowLeft, Car, Tag, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

const BG = '#020617';
const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.7)',
  backdropFilter: 'blur(15px)',
  WebkitBackdropFilter: 'blur(15px)',
  border: '0.5px solid rgba(255,255,255,0.1)',
  borderRadius: 14,
};
const LABEL_STYLE: React.CSSProperties = {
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
    width: '100%',
  };
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  background: 'transparent',
  border: 'none',
  outline: 'none',
  color: '#F8FAFC',
  fontFamily: 'Inter, sans-serif',
  fontSize: 14,
  padding: '14px 20px',
};

const STEPS = ['Vehicle Info', 'Medical ID', 'ICE Contacts'];

function StepBar({ current }: { current: 0 | 1 | 2 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 36 }}>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label style={LABEL_STYLE}>{label}</label>{children}</div>;
}

function TextInput({ value, onChange, placeholder, large }: { value: string; onChange: (v: string) => void; placeholder?: string; large?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={fieldStyle(focused)}>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ ...INPUT_STYLE, fontFamily: large ? 'Montserrat, sans-serif' : 'Inter, sans-serif', fontSize: large ? 18 : 14, fontWeight: large ? 700 : 400, letterSpacing: large ? '0.1em' : 'normal', textTransform: large ? 'uppercase' : 'none' }} autoCapitalize={large ? 'characters' : 'words'} />
    </div>
  );
}

function SelectInput({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={fieldStyle(focused)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ ...INPUT_STYLE, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' }}>
        <option value="" style={{ background: '#1E293B' }}>{placeholder ?? 'Select…'}</option>
        {options.map((o) => <option key={o} value={o} style={{ background: '#1E293B' }}>{o}</option>)}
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
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,6,23,0.85)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', color: '#94A3B8', fontFamily: 'Inter, sans-serif', fontSize: 13 }}>
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: '#E2E8F0' }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '40px 24px 80px' }}>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 32 }}>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', marginBottom: 10 }}>Step 1 of 3</p>
          <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 28, color: '#E2E8F0', letterSpacing: '0.02em', marginBottom: 6 }}>Register Your Vehicle</h1>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B', lineHeight: 1.7 }}>Add your vehicle to generate a secure ROKNE QR Tag for your windscreen.</p>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={0} />
        </motion.div>

        <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
          <div style={{ ...GLASS, padding: '28px 28px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(34,211,238,0.07)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Car size={16} color="#22D3EE" />
              </div>
              <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, color: '#E2E8F0', margin: 0 }}>Vehicle Details</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <Field label="License Plate Number *">
                <TextInput value={plate} onChange={setPlate} placeholder="ABC-1234" large />
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#334155', marginTop: 6 }}>Used to generate your unique ROKNE Serial Tag</p>
              </Field>

              <Field label="Vehicle Nickname">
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
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif', marginTop: 16 }}>
                  <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <button onClick={handleGenerate} disabled={isLoading} style={{ width: '100%', marginTop: 24, padding: '15px 0', borderRadius: 9, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}>
              {isLoading ? <><Loader2 size={16} className="animate-spin" /> Generating…</> : <><Tag size={16} /> Generate My Tag &amp; Continue</>}
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
