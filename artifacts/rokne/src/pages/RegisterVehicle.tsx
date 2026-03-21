import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { QRCodeCanvas } from 'qrcode.react';
import { ArrowLeft, Car, CheckCircle, Tag, Download, Loader2, AlertCircle } from 'lucide-react';

/* ── Style constants ──────────────────────────────────────────────────── */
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

/* ── Step indicator ───────────────────────────────────────────────────── */
const STEPS = ['Vehicle Info', 'Emergency Contacts', 'Get Tag'];

function StepBar({ current }: { current: 0 | 1 | 2 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 36 }}>
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: done ? '#22D3EE' : active ? 'rgba(34,211,238,0.15)' : 'rgba(255,255,255,0.04)',
                  border: active ? '1.5px solid #22D3EE' : done ? '1.5px solid #22D3EE' : '1px solid rgba(255,255,255,0.12)',
                  transition: 'all 0.3s ease',
                  flexShrink: 0,
                }}
              >
                {done ? (
                  <CheckCircle size={14} color="#020617" fill="#020617" />
                ) : (
                  <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 11, color: active ? '#22D3EE' : '#475569' }}>
                    {i + 1}
                  </span>
                )}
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

/* ── Field helpers ────────────────────────────────────────────────────── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={LABEL_STYLE}>{label}</label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, large }: {
  value: string; onChange: (v: string) => void; placeholder?: string; large?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={fieldStyle(focused)}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...INPUT_STYLE,
          fontFamily: large ? 'Montserrat, sans-serif' : 'Inter, sans-serif',
          fontSize: large ? 18 : 14,
          fontWeight: large ? 700 : 400,
          letterSpacing: large ? '0.1em' : 'normal',
          textTransform: large ? 'uppercase' : 'none',
        }}
        autoCapitalize={large ? 'characters' : 'words'}
      />
    </div>
  );
}

function SelectInput({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={fieldStyle(focused)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ ...INPUT_STYLE, cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' }}
      >
        <option value="" style={{ background: '#1E293B' }}>{placeholder ?? 'Select…'}</option>
        {options.map((o) => <option key={o} value={o} style={{ background: '#1E293B' }}>{o}</option>)}
      </select>
    </div>
  );
}

const COLORS = ['Black', 'White', 'Silver', 'Grey', 'Blue', 'Red', 'Green', 'Yellow', 'Orange', 'Brown', 'Gold', 'Beige', 'Purple', 'Other'];
const MAKES = ['Toyota', 'Honda', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz', 'Audi', 'Tesla', 'Volkswagen', 'Hyundai', 'Kia', 'Nissan', 'Subaru', 'Mazda', 'Lexus', 'Jeep', 'Ram', 'GMC', 'Dodge', 'Volvo', 'Jaguar', 'Land Rover', 'Porsche', 'Ferrari', 'Lamborghini', 'Other'];

/* ── Tag preview (used for display + download canvas) ─────────────────── */
function TagPreview({ rokneId, qrUrl, plate, make, color, qrRef }: {
  rokneId: string; qrUrl: string; plate: string; make: string; color: string;
  qrRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div
      id="rokne-tag-preview"
      style={{
        background: '#020617',
        border: '1px solid rgba(34,211,238,0.25)',
        borderRadius: 16,
        padding: '28px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        maxWidth: 320,
        margin: '0 auto',
      }}
    >
      {/* ROKNE header */}
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 22, letterSpacing: '0.16em', color: '#E2E8F0', margin: 0 }}>ROKNE</p>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 9, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', margin: '4px 0 0' }}>Vehicle Privacy Protected</p>
      </div>

      {/* QR Code */}
      <div style={{ padding: 12, background: '#FFFFFF', borderRadius: 10 }}>
        <QRCodeCanvas
          ref={qrRef as React.RefObject<HTMLCanvasElement>}
          value={qrUrl}
          size={160}
          bgColor="#FFFFFF"
          fgColor="#020617"
          level="H"
        />
      </div>

      {/* Tag ID */}
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.22em', color: '#22D3EE', margin: 0 }}>{rokneId}</p>
        {plate && <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 600, fontSize: 12, letterSpacing: '0.14em', color: '#94A3B8', margin: '4px 0 0', textTransform: 'uppercase' }}>{plate}{make ? ` · ${make}` : ''}{color ? ` · ${color}` : ''}</p>}
      </div>

      {/* Footer text */}
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 9, color: '#475569', textAlign: 'center', letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.6, margin: 0 }}>
        Scan to contact owner or<br />report an emergency
      </p>
    </div>
  );
}

/* ── Main page ────────────────────────────────────────────────────────── */
export function RegisterVehicle() {
  const { userId } = useAuth();
  const [, navigate] = useLocation();

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [nickname, setNickname] = useState('');
  const [plate, setPlate] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');

  // Result
  const [rokneId, setRokneId] = useState('');
  const [vehicleId, setVehicleId] = useState('');

  const qrRef = useRef<HTMLCanvasElement | null>(null);

  const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
  const qrUrl = `${window.location.origin}${BASE}/v/${rokneId}`;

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
      setRokneId(data.rokneId);
      setVehicleId(data.id);
      setStep(2);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    const canvas = document.createElement('canvas');
    const W = 800, H = 1000;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    // Background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, W, H);

    // Border
    ctx.strokeStyle = 'rgba(34,211,238,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, 24, 24, W - 48, H - 48, 24);
    ctx.stroke();

    // ROKNE heading
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 72px Montserrat, Arial';
    ctx.textAlign = 'center';
    ctx.letterSpacing = '12px';
    ctx.fillText('ROKNE', W / 2, 130);

    // Tagline
    ctx.fillStyle = '#22D3EE';
    ctx.font = '500 22px Inter, Arial';
    ctx.letterSpacing = '4px';
    ctx.fillText('VEHICLE PRIVACY PROTECTED', W / 2, 170);

    // QR code — copy from the rendered canvas
    const srcCanvas = qrRef.current;
    if (srcCanvas) {
      const qrSize = 400;
      const qrX = (W - qrSize) / 2;
      const qrY = 210;
      // White background behind QR
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 12);
      ctx.fill();
      ctx.drawImage(srcCanvas, qrX, qrY, qrSize, qrSize);
    }

    // ROKNE ID
    ctx.fillStyle = '#22D3EE';
    ctx.font = 'bold 38px Montserrat, Arial';
    ctx.letterSpacing = '8px';
    ctx.fillText(rokneId, W / 2, 685);

    // Plate / vehicle details
    if (plate) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 22px Montserrat, Arial';
      ctx.letterSpacing = '3px';
      const detail = [plate.toUpperCase(), make, color].filter(Boolean).join(' · ');
      ctx.fillText(detail, W / 2, 722);
    }

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(80, 758);
    ctx.lineTo(W - 80, 758);
    ctx.stroke();

    // Footer text
    ctx.fillStyle = '#475569';
    ctx.font = '400 18px Inter, Arial';
    ctx.letterSpacing = '1px';
    ctx.fillText('Scan to contact owner or report an emergency', W / 2, 800);

    ctx.fillStyle = '#334155';
    ctx.font = '400 15px Inter, Arial';
    ctx.letterSpacing = '0.5px';
    ctx.fillText('rokne.com · Vehicle Privacy & Kinetic Safety', W / 2, 840);

    // Download
    const link = document.createElement('a');
    link.download = `ROKNE-Tag-${rokneId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen" style={{ background: BG }}>
      {/* Nav */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,6,23,0.85)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', color: '#94A3B8', fontFamily: 'Inter, sans-serif', fontSize: 13 }}
          >
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: '0.14em', color: '#E2E8F0' }}>ROKNE</span>
        </div>
      </nav>

      <main style={{ maxWidth: 560, margin: '0 auto', padding: '40px 24px 80px' }}>

        {/* Page heading */}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: 32 }}>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', marginBottom: 10 }}>
            Step 1 of 3
          </p>
          <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 28, color: '#E2E8F0', letterSpacing: '0.02em', marginBottom: 6 }}>
            Register Your Vehicle
          </h1>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B', lineHeight: 1.7 }}>
            Add your vehicle to generate a Secure ROKNE QR Tag for your windscreen.
          </p>
        </motion.div>

        {/* Step bar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <StepBar current={step} />
        </motion.div>

        <AnimatePresence mode="wait">
          {/* ── Step 0: Vehicle Form ── */}
          {step === 0 && (
            <motion.div
              key="form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              <div style={{ ...GLASS, padding: '28px 28px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(34,211,238,0.07)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Car size={16} color="#22D3EE" />
                  </div>
                  <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, color: '#E2E8F0', margin: 0 }}>Vehicle Details</h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

                  {/* License Plate — hero field */}
                  <Field label="License Plate Number *">
                    <TextInput value={plate} onChange={setPlate} placeholder="ABC-1234" large />
                    <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#334155', marginTop: 6 }}>Used to generate your unique ROKNE Tag ID</p>
                  </Field>

                  {/* Nickname */}
                  <Field label="Vehicle Nickname">
                    <TextInput value={nickname} onChange={setNickname} placeholder="e.g. My Tesla, Black SUV" />
                  </Field>

                  {/* Make & Model side by side */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <Field label="Make">
                      <SelectInput value={make} onChange={setMake} options={MAKES} placeholder="Select make" />
                    </Field>
                    <Field label="Model">
                      <TextInput value={model} onChange={setModel} placeholder="e.g. Camry" />
                    </Field>
                  </div>

                  {/* Color */}
                  <Field label="Color">
                    <SelectInput value={color} onChange={setColor} options={COLORS} placeholder="Select color" />
                  </Field>

                </div>

                {/* Error */}
                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif', marginTop: 16 }}>
                      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  onClick={handleGenerate}
                  disabled={isLoading}
                  style={{ width: '100%', marginTop: 24, padding: '15px 0', borderRadius: 9, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'opacity 0.2s ease' }}
                >
                  {isLoading ? <><Loader2 size={16} className="animate-spin" /> Generating…</> : <><Tag size={16} /> Generate My Tag</>}
                </button>
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Tag generated ── */}
          {step === 2 && (
            <motion.div
              key="tag"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              {/* Success badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, padding: '10px 18px', borderRadius: 40, background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.2)', width: 'fit-content' }}>
                <CheckCircle size={15} color="#22D3EE" />
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#22D3EE', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Tag Generated · {rokneId}</span>
              </div>

              {/* Tag preview card */}
              <div style={{ ...GLASS, padding: '28px 24px', marginBottom: 16 }}>
                <TagPreview
                  rokneId={rokneId}
                  qrUrl={qrUrl}
                  plate={plate}
                  make={[make, model].filter(Boolean).join(' ')}
                  color={color}
                  qrRef={qrRef}
                />
              </div>

              {/* QR URL */}
              <div style={{ ...GLASS, padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748B', flex: 1, wordBreak: 'break-all' }}>{qrUrl}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(qrUrl)}
                  style={{ background: 'none', border: '0.5px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', color: '#94A3B8', fontFamily: 'Inter, sans-serif', fontSize: 11, flexShrink: 0 }}
                >
                  Copy
                </button>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button
                  onClick={handleDownload}
                  style={{ width: '100%', padding: '15px 0', borderRadius: 9, border: 'none', cursor: 'pointer', background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
                >
                  <Download size={16} /> Download Secure Print-Ready Tag
                </button>
                <button
                  onClick={() => navigate('/')}
                  style={{ width: '100%', padding: '13px 0', borderRadius: 9, background: 'none', border: '0.5px solid rgba(255,255,255,0.1)', cursor: 'pointer', color: '#94A3B8', fontFamily: 'Montserrat, sans-serif', fontWeight: 600, fontSize: 14, letterSpacing: '0.08em' }}
                >
                  Go to Dashboard
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

/* Canvas round-rect helper */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
