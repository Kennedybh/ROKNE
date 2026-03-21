import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation, Link } from 'wouter';
import { PhoneInput } from '@/components/ui/phone-input';
import { Eye, EyeOff, AlertCircle, CheckSquare, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

type Mode = 'register' | 'login';

const FIELD_BASE = 'bg-[#1E293B] rounded-lg transition-all duration-200 border border-transparent';
const FIELD_FOCUSED = 'border-[#22D3EE]';
const INPUT_TEXT = 'w-full bg-transparent px-4 py-[13px] text-[15px] text-white placeholder:text-slate-500 focus:outline-none';
const LABEL = 'block text-[11px] font-semibold text-slate-400 tracking-widest uppercase mb-2';

function FieldInput({
  label, type = 'text', value, onChange, placeholder, autoComplete, required,
}: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label className={LABEL} style={{ fontFamily: 'Inter, sans-serif' }}>
        {label}{required && <span className="text-rose-500 ml-1">*</span>}
      </label>
      <div className={cn(FIELD_BASE, focused && FIELD_FOCUSED)}>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={INPUT_TEXT}
          style={{ fontFamily: 'Inter, sans-serif' }}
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
      <label className={LABEL} style={{ fontFamily: 'Inter, sans-serif' }}>
        {label} <span className="text-rose-500">*</span>
      </label>
      <div className={cn(FIELD_BASE, 'flex items-center', focused && FIELD_FOCUSED)}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? '••••••••'}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={cn(INPUT_TEXT, 'flex-1')}
          style={{ fontFamily: 'Inter, sans-serif' }}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="px-4 text-slate-500 hover:text-slate-300 transition-colors flex-shrink-0"
          tabIndex={-1}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export function Register() {
  const { setUserId, setCrashSecret } = useAuth();
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<Mode>('register');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPhoneValid, setRegPhoneValid] = useState(false);
  const [regPassword, setRegPassword] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!regName.trim()) { setError('Full name is required.'); return; }
    if (!regEmail.trim()) { setError('Email is required.'); return; }
    if (!regPhone || !regPhoneValid) { setError('Please enter a valid phone number.'); return; }
    if (regPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (!agreed) { setError('You must agree to the Terms and Privacy Policy.'); return; }

    setIsLoading(true);
    try {
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName.trim(), email: regEmail.trim(), phone: regPhone, password: regPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? 'Registration failed. Please try again.');
        return;
      }
      setUserId(data.id);
      if (data.crashSecret) setCrashSecret(data.crashSecret);
      navigate('/');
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
      if (!res.ok) {
        setError(data.message ?? 'Login failed. Please check your credentials.');
        return;
      }
      setUserId(data.id);
      if (data.crashSecret) setCrashSecret(data.crashSecret);
      navigate('/');
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative"
      style={{ background: '#020617' }}
    >
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(34,211,238,0.05) 0%, transparent 70%)' }}
      />

      <div className="w-full max-w-md relative z-10">

        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <img
            src="/logo.png"
            alt="ROKNE Logo"
            className="w-24 h-auto mx-auto mb-6"
          />
          <h1
            className="text-3xl font-black text-white tracking-[0.15em] uppercase"
            style={{ fontFamily: 'Montserrat, sans-serif' }}
          >
            ROKNE
          </h1>
          <p className="text-slate-500 text-sm mt-1 tracking-wider" style={{ fontFamily: 'Inter, sans-serif' }}>
            Vehicle Privacy & Active Safety
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex rounded-xl bg-white/5 p-1 mb-8 border border-white/[0.06]">
          {(['register', 'login'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setError(''); setAgreed(false); }}
              className={cn(
                'flex-1 py-2.5 rounded-lg text-sm font-bold tracking-widest uppercase transition-all duration-200',
                mode === m
                  ? 'bg-[#22D3EE] text-[#020617]'
                  : 'text-slate-500 hover:text-white'
              )}
              style={{ fontFamily: 'Montserrat, sans-serif' }}
            >
              {m === 'register' ? 'Create Account' : 'Log In'}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {mode === 'register' ? (
            <motion.form
              key="register"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleRegister}
              className="space-y-5"
            >
              <FieldInput
                label="Full Name"
                value={regName}
                onChange={setRegName}
                placeholder="Jane Smith"
                autoComplete="name"
                required
              />
              <FieldInput
                label="Secure Email"
                type="email"
                value={regEmail}
                onChange={setRegEmail}
                placeholder="jane@example.com"
                autoComplete="email"
                required
              />
              <div>
                <label className={LABEL} style={{ fontFamily: 'Inter, sans-serif' }}>
                  Phone (Encrypted) <span className="text-rose-500">*</span>
                </label>
                <PhoneInput
                  value={regPhone}
                  onChange={(e164, valid) => { setRegPhone(e164); setRegPhoneValid(valid); }}
                />
                <p className="text-[11px] text-slate-600 mt-1.5 pl-1">
                  E.164 format · Encrypted at rest · Never shared
                </p>
              </div>
              <PasswordField
                label="Password"
                value={regPassword}
                onChange={setRegPassword}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
              />

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span style={{ fontFamily: 'Inter, sans-serif' }}>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Agreement checkbox */}
              <div
                className="flex items-start gap-3 cursor-pointer select-none group"
                onClick={() => setAgreed(!agreed)}
                role="checkbox"
                aria-checked={agreed}
                tabIndex={0}
                onKeyDown={(e) => e.key === ' ' && setAgreed(!agreed)}
              >
                <div className="flex-shrink-0 mt-0.5">
                  {agreed
                    ? <CheckSquare className="w-5 h-5 text-[#22D3EE]" />
                    : <Square className="w-5 h-5 text-slate-600 group-hover:text-slate-400 transition-colors" />
                  }
                </div>
                <p className="text-xs text-slate-400 leading-relaxed" style={{ fontFamily: 'Inter, sans-serif' }}>
                  I agree to the{' '}
                  <Link
                    href="/terms"
                    className="text-[#22D3EE] hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Terms of Service
                  </Link>
                  {' '}and{' '}
                  <Link
                    href="/privacy"
                    className="text-[#22D3EE] hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading || !agreed}
                className={cn(
                  'w-full py-[14px] rounded-lg font-bold text-sm tracking-widest uppercase transition-all duration-200',
                  'bg-[#22D3EE] text-[#020617] hover:bg-[#38BDF8]',
                  (!agreed || isLoading) && 'opacity-40 cursor-not-allowed hover:bg-[#22D3EE]'
                )}
                style={{ fontFamily: 'Montserrat, sans-serif' }}
              >
                {isLoading ? 'Initializing…' : 'Create Account'}
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleLogin}
              className="space-y-5"
            >
              <FieldInput
                label="Secure Email"
                type="email"
                value={loginEmail}
                onChange={setLoginEmail}
                placeholder="jane@example.com"
                autoComplete="email"
                required
              />
              <PasswordField
                label="Password"
                value={loginPassword}
                onChange={setLoginPassword}
                autoComplete="current-password"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-xs text-slate-500 hover:text-[#22D3EE] transition-colors"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  Forgot password?
                </button>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span style={{ fontFamily: 'Inter, sans-serif' }}>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={isLoading}
                className={cn(
                  'w-full py-[14px] rounded-lg font-bold text-sm tracking-widest uppercase transition-all duration-200',
                  'bg-[#22D3EE] text-[#020617] hover:bg-[#38BDF8]',
                  'disabled:opacity-40 disabled:cursor-not-allowed'
                )}
                style={{ fontFamily: 'Montserrat, sans-serif' }}
              >
                {isLoading ? 'Authenticating…' : 'Log In'}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
