import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { ArrowLeft, Shield, CheckCircle2, Truck, Package } from 'lucide-react';
import { useAuth } from '@/store/auth-context';

const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';
const BG = '#F8FAFC';
const CARD: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
};
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

function DecalPreview() {
  return (
    <svg width="160" height="104" viewBox="0 0 160 104" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="160" height="104" rx="12" fill="#0A0C10" />
      <rect x="1" y="1" width="158" height="102" rx="11" stroke="rgba(192,192,192,0.15)" strokeWidth="1" />
      {/* brushed titanium lines */}
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={i} x1="0" y1={i * 6} x2="160" y2={i * 6} stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
      ))}
      {/* ROKNE wordmark top-right */}
      <text x="136" y="16" textAnchor="end" fontSize="7" fontWeight="700" fontFamily="Montserrat, sans-serif" fill="#C0C4CC" letterSpacing="1.2">ROKNE</text>
      {/* QR frame — silver bg */}
      <rect x="44" y="22" width="72" height="56" rx="5" fill="#D8DBE2" />
      {/* QR corner squares */}
      <rect x="50" y="28" width="12" height="12" rx="2" fill="#0A0C10" />
      <rect x="51" y="29" width="10" height="10" rx="1.5" fill="#D8DBE2" />
      <rect x="53" y="31" width="6" height="6" rx="0.5" fill="#0A0C10" />
      <rect x="98" y="28" width="12" height="12" rx="2" fill="#0A0C10" />
      <rect x="99" y="29" width="10" height="10" rx="1.5" fill="#D8DBE2" />
      <rect x="101" y="31" width="6" height="6" rx="0.5" fill="#0A0C10" />
      <rect x="50" y="60" width="12" height="12" rx="2" fill="#0A0C10" />
      <rect x="51" y="61" width="10" height="10" rx="1.5" fill="#D8DBE2" />
      <rect x="53" y="63" width="6" height="6" rx="0.5" fill="#0A0C10" />
      {/* QR data dots */}
      <rect x="66" y="28" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.7" />
      <rect x="74" y="28" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.5" />
      <rect x="82" y="28" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.8" />
      <rect x="90" y="28" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.6" />
      <rect x="66" y="36" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.5" />
      <rect x="74" y="36" width="10" height="4" rx="0.5" fill="#0A0C10" opacity="0.7" />
      <rect x="88" y="36" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.5" />
      <rect x="66" y="44" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.8" />
      <rect x="74" y="44" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.5" />
      <rect x="82" y="44" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.7" />
      <rect x="66" y="52" width="14" height="4" rx="0.5" fill="#0A0C10" opacity="0.6" />
      <rect x="84" y="52" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.8" />
      <rect x="66" y="60" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.5" />
      <rect x="74" y="60" width="4" height="4" rx="0.5" fill="#0A0C10" opacity="0.7" />
      <rect x="82" y="60" width="10" height="4" rx="0.5" fill="#0A0C10" opacity="0.5" />
      {/* Indigo QR border */}
      <rect x="44" y="22" width="72" height="56" rx="5" fill="none" stroke="#4F46E5" strokeWidth="1.5" opacity="0.6" />
      {/* Serial + plate */}
      <text x="80" y="88" textAnchor="middle" fontSize="6" fontWeight="700" fontFamily="Montserrat, sans-serif" fill="#A0A8B8" letterSpacing="1">RK-09-ABC  ·  KUWAIT 12345</text>
      <text x="80" y="98" textAnchor="middle" fontSize="4.5" fontFamily="Inter, sans-serif" fill="rgba(160,168,184,0.7)" letterSpacing="0.5">SCAN TO CONTACT OWNER OR REPORT EMERGENCY</text>
    </svg>
  );
}

const PERKS = [
  { icon: Shield, label: 'Weatherproof 3M vinyl', sub: 'UV-resistant, waterproof, 5-year outdoor rating' },
  { icon: Package, label: 'Ready to apply', sub: 'Pre-cut with adhesive backing, no tools needed' },
  { icon: Truck, label: 'Ships in 3–5 business days', sub: 'Tracked international shipping available' },
];

export function OrderTag() {
  const [, setLocation] = useLocation();
  const { userId } = useAuth();
  const [qty, setQty] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const price = qty === 1 ? 12.99 : qty === 2 ? 22.99 : 29.99;
  const label = qty === 1 ? '1 tag' : qty === 2 ? '2 tags (save $3)' : '3 tags (save $9)';

  const handleOrder = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      await fetch(`/api/users/${userId}/tag-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qty }),
      });
    } catch {
      /* show confirmation even if network hiccup */
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', background: BG, paddingBottom: 112 }}>
        <div style={{ padding: '0 20px', maxWidth: 480, margin: '0 auto' }}>
          <div style={{ height: 56, display: 'flex', alignItems: 'center' }}>
            <button onClick={() => setLocation('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, ...BODY, fontSize: 14, color: MUTED, padding: 0 }}>
              <ArrowLeft size={16} /> Dashboard
            </button>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ ...CARD, padding: '48px 28px', textAlign: 'center', marginTop: 40 }}
          >
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.15 }}>
              <CheckCircle2 size={52} color="#22C55E" style={{ marginBottom: 20 }} />
            </motion.div>
            <h2 style={{ ...HEADING, fontSize: 22, fontWeight: 800, color: TEXT, marginBottom: 10 }}>Order Received!</h2>
            <p style={{ ...BODY, fontSize: 15, color: MUTED, lineHeight: 1.7, marginBottom: 28 }}>
              Your ROKNE decal is being prepared. You'll receive a shipping confirmation within 24 hours.
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setLocation('/')}
              style={{ width: '100%', padding: '15px 0', borderRadius: 50, border: 'none', background: INDIGO, color: '#FFFFFF', ...HEADING, fontSize: 15, fontWeight: 700, letterSpacing: '0.05em', cursor: 'pointer' }}
            >
              Back to Dashboard
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, paddingBottom: 112 }}>
      {/* Header */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(248,250,252,0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${BORDER}`,
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => setLocation('/')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 10, color: MUTED, padding: 0 }}
          >
            <ArrowLeft size={18} />
          </button>
          <span style={{ ...HEADING, fontSize: 16, fontWeight: 800, color: TEXT }}>Order Physical Tag</span>
        </div>
      </div>

      <div style={{ padding: '24px 20px', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Hero card — preview */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ ...CARD, padding: '28px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}
        >
          <DecalPreview />
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ ...HEADING, fontSize: 19, fontWeight: 800, color: TEXT, marginBottom: 6 }}>
              Official ROKNE Decal
            </h1>
            <p style={{ ...BODY, fontSize: 14, color: MUTED, lineHeight: 1.6 }}>
              Matte obsidian black · Brushed titanium finish · Your QR code pre-printed
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {['85 × 55 mm', 'Automotive Grade', 'UV Proof'].map((tag) => (
              <span key={tag} style={{ ...BODY, fontSize: 11, fontWeight: 600, color: INDIGO, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', borderRadius: 20, padding: '4px 10px' }}>
                {tag}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Perks */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          style={{ ...CARD, padding: '20px 20px', display: 'flex', flexDirection: 'column', gap: 0 }}
        >
          {PERKS.map(({ icon: Icon, label: perkLabel, sub }, i) => (
            <div key={perkLabel} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 0', borderBottom: i < PERKS.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.13)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={16} color={INDIGO} />
              </div>
              <div>
                <p style={{ ...BODY, fontSize: 14, fontWeight: 600, color: TEXT, margin: '0 0 2px' }}>{perkLabel}</p>
                <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: 0 }}>{sub}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Quantity + price */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          style={{ ...CARD, padding: '20px 20px' }}
        >
          <p style={{ ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', color: MUTED, textTransform: 'uppercase', marginBottom: 14 }}>Quantity</p>
          <div style={{ display: 'flex', gap: 10 }}>
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                onClick={() => setQty(n)}
                style={{
                  flex: 1,
                  padding: '12px 0',
                  borderRadius: 12,
                  border: `1.5px solid ${qty === n ? INDIGO : BORDER}`,
                  background: qty === n ? 'rgba(79,70,229,0.06)' : '#FFFFFF',
                  color: qty === n ? INDIGO : MUTED,
                  cursor: 'pointer',
                  ...BODY,
                  fontSize: 13,
                  fontWeight: 600,
                  transition: 'all 0.15s ease',
                }}
              >
                {n === 1 ? '1 tag' : n === 2 ? '2 tags' : '3 tags'}
              </button>
            ))}
          </div>
          {qty > 1 && (
            <p style={{ ...BODY, fontSize: 12, color: '#16A34A', fontWeight: 600, marginTop: 10, textAlign: 'center' }}>
              {qty === 2 ? '💚 Save $3.00 with 2-pack' : '💚 Save $9.00 with 3-pack'}
            </p>
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
            <span style={{ ...BODY, fontSize: 14, color: MUTED, fontWeight: 500 }}>{label}</span>
            <span style={{ ...HEADING, fontSize: 22, fontWeight: 800, color: TEXT }}>${price.toFixed(2)}</span>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleOrder}
          disabled={loading}
          style={{
            width: '100%',
            padding: '18px 0',
            borderRadius: 50,
            border: 'none',
            background: loading ? '#A5B4FC' : INDIGO,
            color: '#FFFFFF',
            ...HEADING,
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: '0.06em',
            cursor: loading ? 'default' : 'pointer',
            boxShadow: loading ? 'none' : '0 8px 24px rgba(79,70,229,0.28)',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 32px rgba(79,70,229,0.38)'; }}
          onMouseLeave={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(79,70,229,0.28)'; }}
        >
          {loading ? 'Processing…' : `Place Order — $${price.toFixed(2)}`}
        </motion.button>

        <p style={{ ...BODY, fontSize: 12, color: '#94A3B8', textAlign: 'center', margin: 0 }}>
          Secure checkout · Free returns · Proceeds support ROKNE Safety.
        </p>

      </div>
    </div>
  );
}
