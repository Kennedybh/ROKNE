import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowLeft, Shield, Zap, EyeOff, Lock } from 'lucide-react';

const SECTIONS = [
  {
    number: '01',
    icon: Shield,
    title: 'Data We Collect',
    body: 'We only collect the information necessary to provide vehicle safety and privacy. This includes your name, verified phone number, and vehicle plate details. Nothing more is gathered without your explicit consent.',
  },
  {
    number: '02',
    icon: Zap,
    title: 'Kinetic Data (Crash Detection)',
    body: 'Your GPS and accelerometer data are processed locally on your device. ROKNE only transmits location data to your designated emergency contacts if and only if a high-G impact event is detected and you do not cancel the SOS alert.',
  },
  {
    number: '03',
    icon: EyeOff,
    title: 'The Privacy Shield',
    body: 'We use proxy technology for the Bystander Portal. When a stranger scans your QR tag, they never see your real phone number. All communication is masked to protect your identity at every step.',
  },
  {
    number: '04',
    icon: Lock,
    title: 'Third-Party Sharing',
    body: 'We do not sell your personal data to advertisers. We only share data with service providers (like SMS gateways) required to send your emergency alerts. Your information is never traded, licensed, or monetised.',
  },
];

export function Privacy() {
  const [, navigate] = useLocation();

  return (
    <div
      className="min-h-screen"
      style={{ background: '#020617' }}
    >
      {/* Nav */}
      <nav
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(2,6,23,0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '0.5px solid rgba(255,255,255,0.07)',
        }}
      >
        <div
          style={{
            maxWidth: 760,
            margin: '0 auto',
            padding: '0 24px',
            height: 56,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <button
            onClick={() => navigate('/register')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'none',
              border: '0.5px solid rgba(255,255,255,0.12)',
              borderRadius: 8,
              padding: '6px 14px',
              cursor: 'pointer',
              color: '#94A3B8',
              fontFamily: 'Inter, sans-serif',
              fontSize: 13,
              transition: 'color 0.15s ease, border-color 0.15s ease',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#E2E8F0'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#94A3B8'; }}
          >
            <ArrowLeft size={14} />
            Back to Register
          </button>

          <span
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 800,
              fontSize: 15,
              letterSpacing: '0.14em',
              color: '#E2E8F0',
            }}
          >
            ROKNE
          </span>
        </div>
      </nav>

      {/* Content */}
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '48px 24px 80px' }}>

        {/* Page title */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          style={{ marginBottom: 48 }}
        >
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.22em',
              color: '#22D3EE',
              textTransform: 'uppercase',
              marginBottom: 12,
            }}
          >
            Legal · Privacy
          </p>
          <h1
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 800,
              fontSize: 36,
              color: '#E2E8F0',
              letterSpacing: '-0.01em',
              marginBottom: 14,
            }}
          >
            ROKNE Privacy Commitment
          </h1>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B', lineHeight: 1.7 }}>
            Effective January 1, 2025 · Last updated March 2026
          </p>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#94A3B8', lineHeight: 1.8, marginTop: 10 }}>
            ROKNE is built on a foundational principle: your safety data belongs to you. This policy explains exactly what we collect, why we collect it, and how it is protected.
          </p>
        </motion.div>

        {/* Sections */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {SECTIONS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.number}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08 + i * 0.07 }}
                style={{
                  background: 'rgba(15,23,42,0.65)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: '0.5px solid rgba(255,255,255,0.08)',
                  borderRadius: 14,
                  padding: '28px 32px',
                  display: 'flex',
                  gap: 24,
                }}
              >
                {/* Number + icon column */}
                <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      fontFamily: 'Montserrat, sans-serif',
                      fontWeight: 800,
                      fontSize: 13,
                      color: 'rgba(34,211,238,0.5)',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {s.number}
                  </span>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: 'rgba(34,211,238,0.06)',
                      border: '0.5px solid rgba(34,211,238,0.18)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={16} color="#22D3EE" />
                  </div>
                </div>

                {/* Text column */}
                <div>
                  <h2
                    style={{
                      fontFamily: 'Montserrat, sans-serif',
                      fontWeight: 700,
                      fontSize: 16,
                      color: '#E2E8F0',
                      marginBottom: 10,
                      letterSpacing: '0.02em',
                    }}
                  >
                    {s.title}
                  </h2>
                  <p
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 14,
                      color: '#94A3B8',
                      lineHeight: 1.8,
                      margin: 0,
                    }}
                  >
                    {s.body}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Footer note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          style={{
            marginTop: 48,
            paddingTop: 28,
            borderTop: '0.5px solid rgba(255,255,255,0.06)',
            textAlign: 'center',
          }}
        >
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569' }}>
            Questions about this policy?{' '}
            <a href="mailto:privacy@rokne.com" style={{ color: '#22D3EE', textDecoration: 'none' }}>
              privacy@rokne.com
            </a>
          </p>
          <button
            onClick={() => navigate('/terms')}
            style={{
              marginTop: 14,
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              color: '#475569',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline',
              textUnderlineOffset: 3,
            }}
          >
            View Terms of Service →
          </button>
        </motion.div>
      </main>
    </div>
  );
}
