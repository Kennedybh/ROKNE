import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation, Link } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { Eye, EyeOff, AlertCircle, CheckSquare, Square, Check, Car, Users, MapPin, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

type Mode = 'register' | 'login';

/* ── Shared style constants ─────────────────────────────────────── */
const LABEL = 'block text-[10px] font-semibold tracking-[0.18em] uppercase mb-2';
const labelStyle = { fontFamily: 'Inter, sans-serif', color: 'rgba(192,192,192,0.55)' };

/* border: 1px solid platinum at rest → cyan on focus, no glow */
function fieldStyle(focused: boolean): React.CSSProperties {
  return {
    background: '#1E293B',
    border: `1px solid ${focused ? '#22D3EE' : '#C0C0C0'}`,
    borderRadius: 8,
    transition: 'border-color 0.15s ease',
  };
}

const INPUT = 'w-full bg-transparent text-[14px] text-[#F8FAFC] placeholder:text-[#475569] focus:outline-none';

/* ── Sub-components ─────────────────────────────────────────────── */
function FieldInput({
  label, type = 'text', value, onChange, placeholder, autoComplete, required,
}: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label className={LABEL} style={labelStyle}>
        {label}{required && <span style={{ color: '#f87171' }}> *</span>}
      </label>
      <div style={fieldStyle(focused)}>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={INPUT}
          style={{ fontFamily: 'Inter, sans-serif', padding: '14px 20px' }}
        />
      </div>
    </div>
  );
}

function PasswordField({
  label, value, onChange, placeholder, autoComplete,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label className={LABEL} style={labelStyle}>
        {label} <span style={{ color: '#f87171' }}>*</span>
      </label>
      <div style={{ ...fieldStyle(focused), display: 'flex', alignItems: 'center' }}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? '••••••••'}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={cn(INPUT, 'flex-1')}
          style={{ fontFamily: 'Inter, sans-serif', padding: '14px 20px' }}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          tabIndex={-1}
          style={{ padding: '0 16px', color: '#475569', flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer' }}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

/* ── Onboarding steps data ──────────────────────────────────────── */
const ONBOARDING_STEPS = [
  {
    icon: Car,
    step: '01',
    title: 'Register Vehicle',
    desc: 'Add your plate number to generate your first Secure QR Tag.',
  },
  {
    icon: Users,
    step: '02',
    title: 'Emergency Contacts',
    desc: 'Set your 3 ICE contacts for the Kinetic Guardian module.',
  },
  {
    icon: MapPin,
    step: '03',
    title: 'Enable Sensors',
    desc: "Grant 'Always' location permissions for crash detection.",
  },
];

/* ── Page ───────────────────────────────────────────────────────── */
export function Register() {
  const { setUserId, setCrashSecret } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<Mode>('register');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [pendingUserId, setPendingUserId] = useState('');
  const [pendingCrashSecret, setPendingCrashSecret] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPhoneValid, setRegPhoneValid] = useState(false);
  const [regPassword, setRegPassword] = useState('');

  /* ── Fire welcome toast once success screen mounts ────────────── */
  useEffect(() => {
    if (!registered || !regPhone) return;
    const masked = regPhone.length > 4 ? '****' + regPhone.slice(-4) : '****';
    const t = setTimeout(() => {
      toast({
        title: '📱  Welcome SMS sent',
        description: `MOCKED SMS: Welcome message sent to ${masked}`,
        duration: 6000,
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [registered]);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!regName.trim()) { setError('Full name is required.'); return; }
    if (!regEmail.trim()) { setError('Email is required.'); return; }
    if (!regPhone || !regPhoneValid) { setError('Please enter a valid phone number.'); return; }
    if (regPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (!agreed) { setError('Please accept the Terms of Service to continue.'); return; }

    setIsLoading(true);
    try {
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName.trim(), email: regEmail.trim(), phone: regPhone, password: regPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message ?? 'Registration failed. Please try again.'); return; }
      setPendingUserId(data.id);
      if (data.crashSecret) setPendingCrashSecret(data.crashSecret);
      setRegistered(true);
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim()) { setError('Email is required.'); return; }
    if (!loginPassword) { setError('Password is required.'); return; }

    setIsLoading(true);
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message ?? 'Incorrect email or password.'); return; }
      setUserId(data.id);
      if (data.crashSecret) setCrashSecret(data.crashSecret);
      navigate('/');
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  /* ── Success / onboarding screen ─────────────────────────────── */
  if (registered) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
        style={{ background: '#020617' }}
      >
        <div className="w-full max-w-[480px]">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 44 }}
          >
            {/* Animated checkmark circle */}
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5, type: 'spring', stiffness: 200, damping: 18 }}
              style={{
                width: 88,
                height: 88,
                borderRadius: '50%',
                border: '1.5px solid rgba(192,192,192,0.35)',
                background: 'rgba(34,211,238,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 28,
              }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.35, duration: 0.3, type: 'spring', stiffness: 260, damping: 20 }}
              >
                <Check size={36} color="#22D3EE" strokeWidth={2.5} />
              </motion.div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.35 }}
              style={{
                fontFamily: 'Montserrat, sans-serif',
                fontWeight: 700,
                fontSize: 28,
                letterSpacing: '0.06em',
                color: '#E2E8F0',
                marginBottom: 14,
              }}
            >
              IDENTITY VERIFIED
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.35 }}
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: 16,
                color: '#64748B',
                lineHeight: 1.7,
                maxWidth: 360,
              }}
            >
              Welcome to the ROKNE Network. Your vehicle privacy and kinetic safety modules are ready for activation.
            </motion.p>
          </motion.div>

          {/* Privacy Shield pulse indicator */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.3 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              marginBottom: 36,
              padding: '10px 20px',
              borderRadius: 40,
              background: 'rgba(34,211,238,0.05)',
              border: '0.5px solid rgba(34,211,238,0.18)',
              width: 'fit-content',
              margin: '0 auto 36px',
            }}
          >
            {/* Pulsing dot */}
            <div style={{ position: 'relative', width: 10, height: 10, flexShrink: 0 }}>
              <motion.div
                animate={{ scale: [1, 2.2, 1], opacity: [0.8, 0, 0.8] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  background: '#22D3EE',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 2,
                  borderRadius: '50%',
                  background: '#22D3EE',
                }}
              />
            </div>
            <Phone size={13} color="#22D3EE" />
            <span
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.14em',
                color: 'rgba(34,211,238,0.75)',
                textTransform: 'uppercase',
              }}
            >
              Privacy Shield Initializing…
            </span>
          </motion.div>

          {/* 3-step onboarding tiles */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 32 }}>
            {ONBOARDING_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.1, duration: 0.35 }}
                  style={{
                    background: 'rgba(15,23,42,0.65)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    border: '0.5px solid rgba(255,255,255,0.08)',
                    borderRadius: 14,
                    padding: '18px 22px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: 'rgba(34,211,238,0.07)',
                      border: '0.5px solid rgba(34,211,238,0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} color="#22D3EE" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <span
                        style={{
                          fontFamily: 'Montserrat, sans-serif',
                          fontSize: 10,
                          fontWeight: 700,
                          color: 'rgba(34,211,238,0.55)',
                          letterSpacing: '0.12em',
                        }}
                      >
                        STEP {step.step}
                      </span>
                    </div>
                    <p
                      style={{
                        fontFamily: 'Montserrat, sans-serif',
                        fontWeight: 700,
                        fontSize: 14,
                        color: '#E2E8F0',
                        marginBottom: 4,
                        letterSpacing: '0.01em',
                      }}
                    >
                      {step.title}
                    </p>
                    <p
                      style={{
                        fontFamily: 'Inter, sans-serif',
                        fontSize: 13,
                        color: '#64748B',
                        lineHeight: 1.5,
                        margin: 0,
                      }}
                    >
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Enter Dashboard button */}
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.35 }}
            onClick={() => {
              setUserId(pendingUserId);
              if (pendingCrashSecret) setCrashSecret(pendingCrashSecret);
              navigate('/');
            }}
            style={{
              width: '100%',
              padding: '16px 0',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              background: '#22D3EE',
              color: '#020617',
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 700,
              fontSize: 16,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              transition: 'opacity 0.15s ease',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.88'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
          >
            Enter Dashboard
          </motion.button>
        </div>
      </div>
    );
  }

  /* ── Registration / Login form ────────────────────────────────── */
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: '#020617' }}
    >
      <div className="w-full max-w-[420px]">

        {/* Text-based brand mark */}
        <div className="flex flex-col items-center mb-8">
          <h1
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 800,
              fontSize: 32,
              letterSpacing: '0.12em',
              color: '#E2E8F0',
              marginBottom: 6,
              textAlign: 'center',
            }}
          >
            ROKNE
          </h1>
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontWeight: 400,
              fontSize: 12,
              letterSpacing: '0.18em',
              color: '#94A3B8',
              textTransform: 'uppercase',
              textAlign: 'center',
            }}
          >
            Vehicle Privacy &amp; Kinetic Safety
          </p>
        </div>

        {/* Card */}
        <div
          style={{
            background: 'rgba(15,23,42,0.7)',
            backdropFilter: 'blur(15px)',
            WebkitBackdropFilter: 'blur(15px)',
            border: '0.5px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: '32px 32px 28px',
          }}
        >
          {/* Card heading */}
          <h1
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 700,
              fontSize: 24,
              letterSpacing: '1px',
              color: '#F8FAFC',
              marginBottom: 6,
            }}
          >
            Identity Core
          </h1>
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              color: 'rgba(192,192,192,0.4)',
              marginBottom: 28,
            }}
          >
            {mode === 'register' ? 'Create your secure vehicle profile.' : 'Sign in to your account.'}
          </p>

          {/* Mode tabs */}
          <div
            style={{
              display: 'flex',
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 10,
              padding: 3,
              marginBottom: 28,
              border: '0.5px solid rgba(255,255,255,0.07)',
            }}
          >
            {(['register', 'login'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setMode(m); setError(''); setAgreed(false); }}
                style={{
                  flex: 1,
                  padding: '9px 0',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  letterSpacing: '0.1em',
                  transition: 'all 0.18s ease',
                  ...(mode === m
                    ? {
                        background: '#22D3EE',
                        color: '#020617',
                        fontFamily: 'Montserrat, sans-serif',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                      }
                    : {
                        background: 'transparent',
                        color: 'rgba(192,192,192,0.45)',
                        fontFamily: 'Inter, sans-serif',
                        fontWeight: 400,
                      }),
                }}
              >
                {m === 'register' ? 'Create Account' : 'Log In'}
              </button>
            ))}
          </div>

          {/* Forms */}
          <AnimatePresence mode="wait">
            {mode === 'register' ? (
              <motion.form
                key="register"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.17 }}
                onSubmit={handleRegister}
                style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
              >
                <FieldInput label="Full Name" value={regName} onChange={setRegName} placeholder="Jane Smith" autoComplete="name" required />
                <FieldInput label="Secure Email" type="email" value={regEmail} onChange={setRegEmail} placeholder="jane@example.com" autoComplete="email" required />

                <div>
                  <label className={LABEL} style={labelStyle}>
                    Phone <span style={{ color: '#f87171' }}>*</span>
                  </label>
                  <PhoneInput
                    value={regPhone}
                    onChange={(e164, valid) => { setRegPhone(e164); setRegPhoneValid(valid); }}
                  />
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: 'rgba(100,116,139,0.8)', marginTop: 6 }}>
                    E.164 format · Encrypted at rest · Never shared
                  </p>
                </div>

                <PasswordField label="Password" value={regPassword} onChange={setRegPassword} placeholder="Minimum 8 characters" autoComplete="new-password" />

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif' }}
                    >
                      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Agreement */}
                <div
                  onClick={() => setAgreed(!agreed)}
                  onKeyDown={(e) => e.key === ' ' && setAgreed(!agreed)}
                  role="checkbox"
                  aria-checked={agreed}
                  tabIndex={0}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', userSelect: 'none' }}
                >
                  <div style={{ flexShrink: 0, marginTop: 1 }}>
                    {agreed
                      ? <CheckSquare size={17} color="#C0C0C0" />
                      : <Square size={17} color="rgba(100,116,139,0.6)" />}
                  </div>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: 'rgba(192,192,192,0.55)', lineHeight: '1.5' }}>
                    I agree to the{' '}
                    <Link href="/terms" onClick={(e) => e.stopPropagation()}
                      style={{ color: '#C0C0C0', textDecoration: 'underline', textUnderlineOffset: 2 }}>
                      Terms of Service
                    </Link>
                    {' '}and{' '}
                    <Link href="/privacy" onClick={(e) => e.stopPropagation()}
                      style={{ color: '#C0C0C0', textDecoration: 'underline', textUnderlineOffset: 2 }}>
                      Privacy Policy
                    </Link>.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !agreed}
                  style={{
                    width: '100%',
                    padding: '14px 0',
                    borderRadius: 8,
                    border: 'none',
                    cursor: isLoading || !agreed ? 'not-allowed' : 'pointer',
                    opacity: isLoading || !agreed ? 0.35 : 1,
                    background: agreed ? '#22D3EE' : 'rgba(192,192,192,0.25)',
                    color: '#020617',
                    fontFamily: 'Montserrat, sans-serif',
                    fontWeight: 700,
                    fontSize: 16,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    transition: 'background 0.2s ease, opacity 0.2s ease',
                  }}
                >
                  {isLoading ? 'Initializing…' : 'Create Account'}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="login"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.17 }}
                onSubmit={handleLogin}
                style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
              >
                <FieldInput label="Email" type="email" value={loginEmail} onChange={setLoginEmail} placeholder="jane@example.com" autoComplete="email" required />
                <PasswordField label="Password" value={loginPassword} onChange={setLoginPassword} autoComplete="current-password" />

                <div style={{ textAlign: 'right', marginTop: -6 }}>
                  <button type="button" style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: 'rgba(100,116,139,0.8)', background: 'none', border: 'none', cursor: 'pointer' }}>
                    Forgot password?
                  </button>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontFamily: 'Inter, sans-serif' }}
                    >
                      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    padding: '14px 0',
                    borderRadius: 8,
                    border: 'none',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    opacity: isLoading ? 0.38 : 1,
                    background: '#22D3EE',
                    color: '#020617',
                    fontFamily: 'Montserrat, sans-serif',
                    fontWeight: 700,
                    fontSize: 16,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    transition: 'opacity 0.2s ease',
                  }}
                >
                  {isLoading ? 'Authenticating…' : 'Log In'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
