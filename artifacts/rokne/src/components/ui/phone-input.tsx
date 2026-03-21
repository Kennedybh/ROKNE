import React, { useState } from 'react';
import { parsePhoneNumber, getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js';
import { cn } from '@/lib/utils';

const POPULAR_COUNTRIES: CountryCode[] = ['US', 'GB', 'CA', 'AU', 'NP', 'IN', 'NG', 'ZA', 'KE', 'PK', 'BD', 'SG', 'MY', 'NZ', 'AE'];

interface PhoneInputProps {
  value: string;
  onChange: (e164: string) => void;
  placeholder?: string;
  className?: string;
}

const FLAG_BASE = 'https://flagcdn.com/16x12';

function getFlagUrl(country: CountryCode): string {
  return `${FLAG_BASE}/${country.toLowerCase()}.png`;
}

export function PhoneInput({ value, onChange, placeholder = '+1 555 000 0000', className }: PhoneInputProps) {
  const [country, setCountry] = useState<CountryCode>('US');
  const [raw, setRaw] = useState('');
  const [open, setOpen] = useState(false);

  const allCountries = getCountries();
  const popular = POPULAR_COUNTRIES;
  const others = allCountries.filter((c) => !popular.includes(c)).sort();

  const handleRawChange = (input: string) => {
    setRaw(input);
    try {
      const cleaned = input.replace(/\s/g, '');
      if (cleaned.startsWith('+')) {
        const parsed = parsePhoneNumber(cleaned);
        if (parsed?.isValid()) {
          onChange(parsed.number);
          return;
        }
      }
      const parsed = parsePhoneNumber(input, country);
      if (parsed?.isValid()) {
        onChange(parsed.number);
        return;
      }
    } catch {}
    onChange(`+${getCountryCallingCode(country)}${input.replace(/^\+?\d{0,3}/, '')}`);
  };

  const handleCountryChange = (c: CountryCode) => {
    setCountry(c);
    setOpen(false);
    setRaw('');
    onChange('');
  };

  return (
    <div className={cn('flex items-stretch rounded-xl border border-white/10 bg-black/20 overflow-hidden focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 transition-all', className)}>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="h-full px-3 flex items-center gap-1.5 text-sm text-slate-300 hover:bg-white/5 border-r border-white/10 transition-colors"
        >
          <img
            src={getFlagUrl(country)}
            alt={country}
            className="w-4 h-3 object-cover"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
          <span className="font-mono text-xs text-primary">+{getCountryCallingCode(country)}</span>
          <span className="text-white/30 text-xs">▾</span>
        </button>

        {open && (
          <div
            className="absolute left-0 top-full mt-1 z-50 bg-slate-900 border border-white/10 rounded-xl shadow-2xl w-64 max-h-72 overflow-y-auto"
            style={{ backdropFilter: 'blur(20px)' }}
          >
            <div className="px-3 py-2 text-[10px] font-bold text-primary/60 uppercase tracking-widest">Popular</div>
            {popular.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleCountryChange(c)}
                className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-white/5 transition-colors text-left ${c === country ? 'text-primary' : 'text-slate-300'}`}
              >
                <img src={getFlagUrl(c)} alt={c} className="w-4 h-3 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                <span>{c}</span>
                <span className="ml-auto font-mono text-xs text-slate-500">+{getCountryCallingCode(c)}</span>
              </button>
            ))}
            <div className="px-3 py-2 text-[10px] font-bold text-white/20 uppercase tracking-widest border-t border-white/5">All Countries</div>
            {others.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleCountryChange(c)}
                className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-white/5 transition-colors text-left ${c === country ? 'text-primary' : 'text-slate-300'}`}
              >
                <img src={getFlagUrl(c)} alt={c} className="w-4 h-3 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                <span>{c}</span>
                <span className="ml-auto font-mono text-xs text-slate-500">+{getCountryCallingCode(c)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        type="tel"
        value={raw}
        onChange={(e) => handleRawChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 bg-transparent px-3 py-3 text-sm text-white placeholder:text-muted-foreground focus:outline-none min-w-0"
      />
    </div>
  );
}
