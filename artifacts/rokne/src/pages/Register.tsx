import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { Link } from 'wouter';
import { Eye, EyeOff, CheckCircle2, Loader2, ChevronDown } from 'lucide-react';

const INDIGO = '#4F46E5';
const TEXT   = '#0F172A';
const MUTED  = '#64748B';
const BORDER = '#E2E8F0';
const BG     = '#F8FAFC';

/* ── Field wrapper that shows indigo border on focus ─── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: MUTED, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const INPUT_BASE: React.CSSProperties = {
  width: '100%', minHeight: 48, borderRadius: 12,
  border: `1.5px solid ${BORDER}`, background: 'rgba(248,250,252,0.5)',
  padding: '0 16px', fontFamily: 'Inter, sans-serif', fontSize: 14,
  color: TEXT, outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
};

function TextInput({ type = 'text', placeholder, value, onChange, style }: {
  type?: string; placeholder: string; value: string; onChange: (v: string) => void; style?: React.CSSProperties;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{ ...INPUT_BASE, borderColor: focused ? INDIGO : BORDER, ...style }}
    />
  );
}

function PhoneField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: 'flex', gap: 0, border: `1.5px solid ${focused ? INDIGO : BORDER}`, borderRadius: 12, background: 'rgba(248,250,252,0.5)', overflow: 'hidden', transition: 'border-color 0.15s' }}>
      <div style={{ padding: '0 12px', display: 'flex', alignItems: 'center', borderRight: `1px solid ${BORDER}`, flexShrink: 0 }}>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: TEXT, fontWeight: 500 }}>🌍 +1</span>
      </div>
      <input
        type="tel"
        placeholder="(555) 000-0000"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ flex: 1, minHeight: 48, border: 'none', outline: 'none', background: 'transparent', padding: '0 16px', fontFamily: 'Inter, sans-serif', fontSize: 14, color: TEXT }}
      />
    </div>
  );
}

function SelectField({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ ...INPUT_BASE, borderColor: focused ? INDIGO : BORDER, appearance: 'none', WebkitAppearance: 'none', paddingRight: 40, cursor: 'pointer' }}
      >
        <option value="" disabled>{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={15} color={MUTED} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
    </div>
  );
}

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        type={show ? 'text' : 'password'}
        placeholder="Create a password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ ...INPUT_BASE, borderColor: focused ? INDIGO : BORDER, paddingRight: 48 }}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: MUTED, display: 'flex', alignItems: 'center', padding: 0 }}
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

/* ── Social brand icons (inline SVG, keep it small) ─── */
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.859-3.048.859-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M14.236 9.55c-.02-2.16 1.763-3.2 1.843-3.254-1.004-1.467-2.564-1.668-3.12-1.693-1.33-.136-2.6.786-3.276.786-.676 0-1.726-.768-2.84-.748-1.46.02-2.806.85-3.557 2.16-1.52 2.638-.39 6.54 1.09 8.68.726 1.046 1.587 2.22 2.722 2.18 1.096-.04 1.513-.706 2.84-.706 1.327 0 1.702.706 2.86.685 1.176-.018 1.917-1.063 2.636-2.113a9.22 9.22 0 0 0 1.195-2.443c-.027-.012-2.29-.879-2.313-3.535zm-2.16-6.49c.595-.735.999-1.748.888-2.765-.858.036-1.928.582-2.548 1.298-.55.637-1.038 1.677-.907 2.662.956.074 1.934-.488 2.567-1.196z" fill="#000"/>
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect width="18" height="18" rx="4" fill="#1877F2"/>
      <path d="M12.5 11.25l.45-2.92H10.1V6.58c0-.8.39-1.58 1.65-1.58h1.27V2.52A15.6 15.6 0 0 0 10.75 2.3c-2.33 0-3.85 1.41-3.85 3.97v2.06H4.5v2.92H6.9V18h3.2v-6.75h2.4z" fill="white"/>
    </svg>
  );
}

/* ── Main component ─── */
export function Register() {
  const { login, isLoading } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail]       = useState('');
  const [phone, setPhone]       = useState('');
  const [dob, setDob]           = useState('');
  const [gender, setGender]     = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed]     = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]   = useState(false);

  const firstName = fullName.trim().split(/\s+/)[0] || 'there';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    setSubmitting(true);
    /* Show success state briefly, then trigger Replit Auth */
    setSuccess(true);
    await new Promise((r) => setTimeout(r, 2200));
    login();
  };

  const handleSocial = () => { login(); };

  return (
    <div style={{ minHeight: '100vh', background: BG, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <div style={{ width: '100%', maxWidth: 448 }}>

        {/* Logo above card */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: 'center', marginBottom: 24 }}>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 26, letterSpacing: '0.14em', color: TEXT }}>
            ROKNE
          </span>
        </motion.div>

        {/* ── White card ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}
          style={{ background: '#FFFFFF', borderRadius: 24, boxShadow: '0 1px 24px rgba(0,0,0,0.07)', padding: '32px 28px', position: 'relative', overflow: 'hidden' }}
        >

          {/* ── Success overlay ── */}
          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ position: 'absolute', inset: 0, background: '#FFFFFF', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, borderRadius: 24 }}
              >
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  style={{ marginBottom: 20 }}
                >
                  <CheckCircle2 size={72} color="#10b981" strokeWidth={1.8} />
                </motion.div>
                <h2 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 22, color: TEXT, margin: '0 0 8px', textAlign: 'center' }}>
                  Registration Successful!
                </h2>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: MUTED, textAlign: 'center', margin: '0 0 24px' }}>
                  Welcome to ROKNE, {firstName}.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Loader2 size={14} color={INDIGO} className="animate-spin" />
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED }}>Taking you to your dashboard…</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Title */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 22, color: TEXT, margin: '0 0 6px' }}>
              Create your secure account
            </h1>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: MUTED, margin: 0 }}>
              Join the universal vehicle safety network.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            <Field label="Full Name">
              <TextInput placeholder="Your full name" value={fullName} onChange={setFullName} />
            </Field>

            <Field label="Email Address">
              <TextInput type="email" placeholder="you@example.com" value={email} onChange={setEmail} />
            </Field>

            <Field label="Phone Number">
              <PhoneField value={phone} onChange={setPhone} />
            </Field>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Date of Birth">
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  style={{ ...INPUT_BASE, cursor: 'pointer' }}
                  onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = INDIGO; }}
                  onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = BORDER; }}
                />
              </Field>
              <Field label="Gender">
                <SelectField
                  value={gender} onChange={setGender}
                  placeholder="Select…"
                  options={['Male', 'Female', 'Prefer not to say']}
                />
              </Field>
            </div>

            <Field label="Password">
              <PasswordField value={password} onChange={setPassword} />
            </Field>

            {/* Agreement */}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', marginTop: 2 }}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: INDIGO, marginTop: 2, flexShrink: 0, cursor: 'pointer' }}
              />
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED, lineHeight: 1.5 }}>
                I agree to the{' '}
                <Link href="/terms" style={{ color: INDIGO, textDecoration: 'none', fontWeight: 500 }}>Terms of Service</Link>
                {' '}and{' '}
                <Link href="/privacy" style={{ color: INDIGO, textDecoration: 'none', fontWeight: 500 }}>Privacy Policy</Link>.
              </span>
            </label>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={!agreed || submitting || isLoading}
              whileTap={{ scale: 0.98 }}
              style={{
                width: '100%', padding: '14px 0', borderRadius: 999, border: 'none',
                background: agreed ? INDIGO : '#C7D2FE',
                color: '#FFFFFF', cursor: agreed ? 'pointer' : 'not-allowed',
                fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15,
                letterSpacing: '0.04em', marginTop: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'background 0.2s',
              }}
            >
              {submitting
                ? <><Loader2 size={16} className="animate-spin" /> Creating Account…</>
                : 'Create Account'}
            </motion.button>
          </form>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0' }}>
            <div style={{ flex: 1, borderTop: `1px solid ${BORDER}` }} />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94A3B8', margin: '0 14px', whiteSpace: 'nowrap' }}>
              Or continue with
            </span>
            <div style={{ flex: 1, borderTop: `1px solid ${BORDER}` }} />
          </div>

          {/* Social buttons */}
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { label: 'Google',   Icon: GoogleIcon },
              { label: 'Facebook', Icon: FacebookIcon },
              { label: 'Apple',    Icon: AppleIcon },
            ].map(({ label, Icon }) => (
              <motion.button
                key={label}
                whileTap={{ scale: 0.97 }}
                onClick={handleSocial}
                style={{
                  flex: 1, padding: '10px 6px', borderRadius: 999,
                  border: `1px solid ${BORDER}`, background: '#FFFFFF',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500, color: TEXT,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = BG; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#FFFFFF'; }}
              >
                <Icon />
                <span style={{ display: 'none' }}>{label}</span>
              </motion.button>
            ))}
          </div>

          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', textAlign: 'center', marginTop: 16 }}>
            Already have an account?{' '}
            <button onClick={login} style={{ background: 'none', border: 'none', color: INDIGO, cursor: 'pointer', fontFamily: 'inherit', fontSize: 'inherit', fontWeight: 600, padding: 0 }}>
              Sign In
            </button>
          </p>
        </motion.div>

        {/* Footer links */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 20 }}>
          <Link href="/privacy" style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', textDecoration: 'none' }}>Privacy Policy</Link>
          <Link href="/terms"   style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', textDecoration: 'none' }}>Terms of Service</Link>
        </div>
      </div>
    </div>
  );
}
