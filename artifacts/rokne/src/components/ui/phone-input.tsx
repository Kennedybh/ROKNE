import React, { useState, useEffect, useRef } from 'react';
import { parsePhoneNumber, getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js';
import { cn } from '@/lib/utils';
import { Search, ChevronDown } from 'lucide-react';

const FLAG_BASE = 'https://flagcdn.com/20x15';

function getFlagUrl(country: CountryCode): string {
  return `${FLAG_BASE}/${country.toLowerCase()}.png`;
}

function getCountryName(code: CountryCode): string {
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    return dn.of(code) ?? code;
  } catch {
    return code;
  }
}

interface PhoneInputProps {
  value: string;
  onChange: (e164: string, isValid: boolean) => void;
  placeholder?: string;
  className?: string;
}

export function PhoneInput({ value, onChange, placeholder, className }: PhoneInputProps) {
  const [country, setCountry] = useState<CountryCode>('US');
  const [raw, setRaw] = useState('');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [isValid, setIsValid] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('https://ipapi.co/json/')
      .then((r) => r.json())
      .then((data) => {
        if (data?.country_code) {
          const code = data.country_code as CountryCode;
          const allCountries = getCountries();
          if (allCountries.includes(code)) {
            setCountry(code);
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (open && searchRef.current) {
      setTimeout(() => searchRef.current?.focus(), 50);
    }
    if (!open) setSearch('');
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allCountries = getCountries();
  const filtered = search.trim()
    ? allCountries.filter((c) => {
        const name = getCountryName(c).toLowerCase();
        const code = `+${getCountryCallingCode(c)}`;
        return name.includes(search.toLowerCase()) || code.includes(search) || c.toLowerCase().includes(search.toLowerCase());
      })
    : allCountries.sort((a, b) => getCountryName(a).localeCompare(getCountryName(b)));

  const handleRawChange = (input: string) => {
    setRaw(input);
    try {
      const cleaned = input.replace(/\s/g, '');
      if (cleaned.startsWith('+')) {
        const parsed = parsePhoneNumber(cleaned);
        if (parsed?.isValid()) {
          setIsValid(true);
          onChange(parsed.number, true);
          return;
        }
      }
      const parsed = parsePhoneNumber(input, country);
      if (parsed?.isValid()) {
        setIsValid(true);
        onChange(parsed.number, true);
        return;
      }
    } catch {}
    setIsValid(false);
    onChange('', false);
  };

  const handleCountryChange = (c: CountryCode) => {
    setCountry(c);
    setOpen(false);
    setSearch('');
    setRaw('');
    setIsValid(false);
    onChange('', false);
  };

  const displayPlaceholder = placeholder ?? `e.g. ${getCountryCallingCode(country) === '1' ? '555 000 0000' : '700 000 000'}`;

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: '#1E293B',
          border: `1px solid ${open ? '#22D3EE' : '#C0C0C0'}`,
          borderRadius: 8,
          overflow: 'hidden',
          transition: 'border-color 0.15s ease',
        }}
      >
        <button
          type="button"
          onClick={() => setOpen(!open)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '14px 16px',
            background: 'none',
            border: 'none',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            cursor: 'pointer',
            flexShrink: 0,
            color: '#94a3b8',
          }}
        >
          <img
            src={getFlagUrl(country)}
            alt={country}
            className="w-5 h-3.5 object-cover rounded-sm"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
          <span style={{ fontFamily: 'monospace', fontSize: 13, color: '#C0C0C0' }}>
            +{getCountryCallingCode(country)}
          </span>
          <ChevronDown className={cn('w-3 h-3 transition-transform', open && 'rotate-180')} style={{ color: '#64748b' }} />
        </button>

        <input
          type="tel"
          value={raw}
          onChange={(e) => handleRawChange(e.target.value)}
          placeholder={displayPlaceholder}
          className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-600 focus:outline-none min-w-0 font-mono"
          style={{ padding: '14px 16px' }}
          onFocus={() => {}}
        />

        {raw.length > 0 && (
          <div className="flex items-center pr-3">
            <div className={cn('w-2 h-2 rounded-full', isValid ? 'bg-emerald-400' : 'bg-rose-500/60')} />
          </div>
        )}
      </div>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 w-full sm:w-80 bg-[#0A0F1E] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-white/5">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5">
              <Search className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-600 focus:outline-none"
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-slate-600">No countries found</div>
            ) : (
              filtered.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleCountryChange(c)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-white/5 transition-colors text-left',
                    c === country ? 'bg-[#22D3EE]/10 text-[#22D3EE]' : 'text-slate-300'
                  )}
                >
                  <img
                    src={getFlagUrl(c)}
                    alt={c}
                    className="w-5 h-3.5 object-cover rounded-sm flex-shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <span className="truncate flex-1">{getCountryName(c)}</span>
                  <span className="font-mono text-xs text-slate-500 flex-shrink-0">+{getCountryCallingCode(c)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
