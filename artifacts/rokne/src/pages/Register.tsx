import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { Link } from 'wouter';
import { Eye, EyeOff, CheckCircle2, Loader2, ChevronDown, Search } from 'lucide-react';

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

/* ── Comprehensive country list (flag · name · dial code) ─── */
interface Country { code: string; name: string; dial: string; flag: string }
const COUNTRIES: Country[] = [
  { code: 'AF', name: 'Afghanistan',           dial: '+93',  flag: '🇦🇫' },
  { code: 'AL', name: 'Albania',               dial: '+355', flag: '🇦🇱' },
  { code: 'DZ', name: 'Algeria',               dial: '+213', flag: '🇩🇿' },
  { code: 'AR', name: 'Argentina',             dial: '+54',  flag: '🇦🇷' },
  { code: 'AU', name: 'Australia',             dial: '+61',  flag: '🇦🇺' },
  { code: 'AT', name: 'Austria',               dial: '+43',  flag: '🇦🇹' },
  { code: 'BH', name: 'Bahrain',               dial: '+973', flag: '🇧🇭' },
  { code: 'BD', name: 'Bangladesh',            dial: '+880', flag: '🇧🇩' },
  { code: 'BE', name: 'Belgium',               dial: '+32',  flag: '🇧🇪' },
  { code: 'BR', name: 'Brazil',                dial: '+55',  flag: '🇧🇷' },
  { code: 'BN', name: 'Brunei',                dial: '+673', flag: '🇧🇳' },
  { code: 'BG', name: 'Bulgaria',              dial: '+359', flag: '🇧🇬' },
  { code: 'CA', name: 'Canada',                dial: '+1',   flag: '🇨🇦' },
  { code: 'CL', name: 'Chile',                 dial: '+56',  flag: '🇨🇱' },
  { code: 'CN', name: 'China',                 dial: '+86',  flag: '🇨🇳' },
  { code: 'CO', name: 'Colombia',              dial: '+57',  flag: '🇨🇴' },
  { code: 'HR', name: 'Croatia',               dial: '+385', flag: '🇭🇷' },
  { code: 'CY', name: 'Cyprus',                dial: '+357', flag: '🇨🇾' },
  { code: 'CZ', name: 'Czech Republic',        dial: '+420', flag: '🇨🇿' },
  { code: 'DK', name: 'Denmark',               dial: '+45',  flag: '🇩🇰' },
  { code: 'EG', name: 'Egypt',                 dial: '+20',  flag: '🇪🇬' },
  { code: 'EE', name: 'Estonia',               dial: '+372', flag: '🇪🇪' },
  { code: 'ET', name: 'Ethiopia',              dial: '+251', flag: '🇪🇹' },
  { code: 'FI', name: 'Finland',               dial: '+358', flag: '🇫🇮' },
  { code: 'FR', name: 'France',                dial: '+33',  flag: '🇫🇷' },
  { code: 'DE', name: 'Germany',               dial: '+49',  flag: '🇩🇪' },
  { code: 'GH', name: 'Ghana',                 dial: '+233', flag: '🇬🇭' },
  { code: 'GR', name: 'Greece',                dial: '+30',  flag: '🇬🇷' },
  { code: 'HK', name: 'Hong Kong',             dial: '+852', flag: '🇭🇰' },
  { code: 'HU', name: 'Hungary',               dial: '+36',  flag: '🇭🇺' },
  { code: 'IN', name: 'India',                 dial: '+91',  flag: '🇮🇳' },
  { code: 'ID', name: 'Indonesia',             dial: '+62',  flag: '🇮🇩' },
  { code: 'IQ', name: 'Iraq',                  dial: '+964', flag: '🇮🇶' },
  { code: 'IE', name: 'Ireland',               dial: '+353', flag: '🇮🇪' },
  { code: 'IL', name: 'Israel',                dial: '+972', flag: '🇮🇱' },
  { code: 'IT', name: 'Italy',                 dial: '+39',  flag: '🇮🇹' },
  { code: 'JM', name: 'Jamaica',               dial: '+1876',flag: '🇯🇲' },
  { code: 'JP', name: 'Japan',                 dial: '+81',  flag: '🇯🇵' },
  { code: 'JO', name: 'Jordan',                dial: '+962', flag: '🇯🇴' },
  { code: 'KZ', name: 'Kazakhstan',            dial: '+7',   flag: '🇰🇿' },
  { code: 'KE', name: 'Kenya',                 dial: '+254', flag: '🇰🇪' },
  { code: 'KW', name: 'Kuwait',                dial: '+965', flag: '🇰🇼' },
  { code: 'LB', name: 'Lebanon',               dial: '+961', flag: '🇱🇧' },
  { code: 'LY', name: 'Libya',                 dial: '+218', flag: '🇱🇾' },
  { code: 'LT', name: 'Lithuania',             dial: '+370', flag: '🇱🇹' },
  { code: 'LU', name: 'Luxembourg',            dial: '+352', flag: '🇱🇺' },
  { code: 'MY', name: 'Malaysia',              dial: '+60',  flag: '🇲🇾' },
  { code: 'MV', name: 'Maldives',              dial: '+960', flag: '🇲🇻' },
  { code: 'MT', name: 'Malta',                 dial: '+356', flag: '🇲🇹' },
  { code: 'MX', name: 'Mexico',                dial: '+52',  flag: '🇲🇽' },
  { code: 'MA', name: 'Morocco',               dial: '+212', flag: '🇲🇦' },
  { code: 'NP', name: 'Nepal',                 dial: '+977', flag: '🇳🇵' },
  { code: 'NL', name: 'Netherlands',           dial: '+31',  flag: '🇳🇱' },
  { code: 'NZ', name: 'New Zealand',           dial: '+64',  flag: '🇳🇿' },
  { code: 'NG', name: 'Nigeria',               dial: '+234', flag: '🇳🇬' },
  { code: 'NO', name: 'Norway',                dial: '+47',  flag: '🇳🇴' },
  { code: 'OM', name: 'Oman',                  dial: '+968', flag: '🇴🇲' },
  { code: 'PK', name: 'Pakistan',              dial: '+92',  flag: '🇵🇰' },
  { code: 'PH', name: 'Philippines',           dial: '+63',  flag: '🇵🇭' },
  { code: 'PL', name: 'Poland',                dial: '+48',  flag: '🇵🇱' },
  { code: 'PT', name: 'Portugal',              dial: '+351', flag: '🇵🇹' },
  { code: 'QA', name: 'Qatar',                 dial: '+974', flag: '🇶🇦' },
  { code: 'RO', name: 'Romania',               dial: '+40',  flag: '🇷🇴' },
  { code: 'RU', name: 'Russia',                dial: '+7',   flag: '🇷🇺' },
  { code: 'SA', name: 'Saudi Arabia',          dial: '+966', flag: '🇸🇦' },
  { code: 'SN', name: 'Senegal',               dial: '+221', flag: '🇸🇳' },
  { code: 'RS', name: 'Serbia',                dial: '+381', flag: '🇷🇸' },
  { code: 'SG', name: 'Singapore',             dial: '+65',  flag: '🇸🇬' },
  { code: 'SK', name: 'Slovakia',              dial: '+421', flag: '🇸🇰' },
  { code: 'ZA', name: 'South Africa',          dial: '+27',  flag: '🇿🇦' },
  { code: 'KR', name: 'South Korea',           dial: '+82',  flag: '🇰🇷' },
  { code: 'ES', name: 'Spain',                 dial: '+34',  flag: '🇪🇸' },
  { code: 'LK', name: 'Sri Lanka',             dial: '+94',  flag: '🇱🇰' },
  { code: 'SE', name: 'Sweden',                dial: '+46',  flag: '🇸🇪' },
  { code: 'CH', name: 'Switzerland',           dial: '+41',  flag: '🇨🇭' },
  { code: 'SY', name: 'Syria',                 dial: '+963', flag: '🇸🇾' },
  { code: 'TW', name: 'Taiwan',                dial: '+886', flag: '🇹🇼' },
  { code: 'TZ', name: 'Tanzania',              dial: '+255', flag: '🇹🇿' },
  { code: 'TH', name: 'Thailand',              dial: '+66',  flag: '🇹🇭' },
  { code: 'TN', name: 'Tunisia',               dial: '+216', flag: '🇹🇳' },
  { code: 'TR', name: 'Turkey',                dial: '+90',  flag: '🇹🇷' },
  { code: 'UG', name: 'Uganda',                dial: '+256', flag: '🇺🇬' },
  { code: 'UA', name: 'Ukraine',               dial: '+380', flag: '🇺🇦' },
  { code: 'AE', name: 'United Arab Emirates',  dial: '+971', flag: '🇦🇪' },
  { code: 'GB', name: 'United Kingdom',        dial: '+44',  flag: '🇬🇧' },
  { code: 'US', name: 'United States',         dial: '+1',   flag: '🇺🇸' },
  { code: 'UY', name: 'Uruguay',               dial: '+598', flag: '🇺🇾' },
  { code: 'UZ', name: 'Uzbekistan',            dial: '+998', flag: '🇺🇿' },
  { code: 'VE', name: 'Venezuela',             dial: '+58',  flag: '🇻🇪' },
  { code: 'VN', name: 'Vietnam',               dial: '+84',  flag: '🇻🇳' },
  { code: 'YE', name: 'Yemen',                 dial: '+967', flag: '🇾🇪' },
  { code: 'ZM', name: 'Zambia',                dial: '+260', flag: '🇿🇲' },
  { code: 'ZW', name: 'Zimbabwe',              dial: '+263', flag: '🇿🇼' },
];

const DEFAULT_COUNTRY = COUNTRIES.find(c => c.code === 'KW')!;

/* ── International Phone Field ─── */
function PhoneField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [rawNumber, setRawNumber] = useState('');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /* Sync outward E.164 value */
  useEffect(() => {
    const digits = rawNumber.replace(/\D/g, '');
    onChange(digits ? `${country.dial}${digits}` : '');
  }, [country, rawNumber]);

  /* Close on outside click */
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  /* Focus search when dropdown opens */
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 60);
  }, [open]);

  const filtered = COUNTRIES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.dial.includes(search) ||
    c.code.toLowerCase().includes(search.toLowerCase())
  );

  const borderColor = open || focused ? INDIGO : BORDER;

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Input row */}
      <div style={{
        display: 'flex', border: `1.5px solid ${borderColor}`, borderRadius: 12,
        background: 'rgba(248,250,252,0.5)', overflow: 'visible',
        transition: 'border-color 0.15s', minHeight: 48,
      }}>

        {/* Country trigger */}
        <button
          type="button"
          onClick={() => { setOpen(o => !o); setSearch(''); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '0 12px 0 14px', borderRight: `1px solid ${BORDER}`,
            background: 'transparent', border: 'none', cursor: 'pointer',
            flexShrink: 0, minHeight: 46,
          }}
        >
          <span style={{ fontSize: 18, lineHeight: 1 }}>{country.flag}</span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 600, color: TEXT }}>
            {country.dial}
          </span>
          <ChevronDown
            size={13} color={MUTED}
            style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.18s', flexShrink: 0 }}
          />
        </button>

        {/* Number input */}
        <input
          type="tel"
          placeholder={`e.g. ${country.code === 'KW' ? '5000 0000' : country.code === 'US' ? '(555) 000-0000' : '000 000 000'}`}
          value={rawNumber}
          onChange={e => setRawNumber(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1, minHeight: 46, border: 'none', outline: 'none',
            background: 'transparent', padding: '0 16px',
            fontFamily: 'Inter, sans-serif', fontSize: 14, color: TEXT,
          }}
        />
      </div>

      {/* E.164 preview hint */}
      {rawNumber && (
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#A5B4FC', margin: '4px 0 0 2px' }}>
          Will send as: {country.dial}{rawNumber.replace(/\D/g, '')}
        </p>
      )}

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            style={{
              position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
              background: '#FFFFFF', borderRadius: 14,
              border: `1.5px solid ${BORDER}`,
              boxShadow: '0 12px 40px rgba(0,0,0,0.14)',
              zIndex: 9999,
              overflow: 'hidden',
            }}
          >
            {/* Search bar */}
            <div style={{ padding: '10px 10px 8px', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Search size={14} color={MUTED} style={{ flexShrink: 0 }} />
              <input
                ref={searchRef}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search country or code…"
                style={{
                  flex: 1, border: 'none', outline: 'none',
                  fontFamily: 'Inter, sans-serif', fontSize: 13, color: TEXT,
                  background: 'transparent',
                }}
              />
            </div>

            {/* Country list */}
            <div style={{ maxHeight: 220, overflowY: 'auto' }}>
              {filtered.length === 0 ? (
                <p style={{ padding: '16px', textAlign: 'center', fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED, margin: 0 }}>
                  No matches found
                </p>
              ) : filtered.map(c => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => { setCountry(c); setOpen(false); setSearch(''); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', padding: '9px 14px',
                    background: c.code === country.code ? 'rgba(79,70,229,0.06)' : 'transparent',
                    border: 'none', cursor: 'pointer', textAlign: 'left',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => { if (c.code !== country.code) (e.currentTarget as HTMLButtonElement).style.background = '#F8FAFC'; }}
                  onMouseLeave={e => { if (c.code !== country.code) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <span style={{ fontSize: 17, lineHeight: 1, flexShrink: 0 }}>{c.flag}</span>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: TEXT, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.name}
                  </span>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED, fontWeight: 600, flexShrink: 0 }}>
                    {c.dial}
                  </span>
                  {c.code === country.code && (
                    <span style={{ fontSize: 12, color: INDIGO, flexShrink: 0 }}>✓</span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
