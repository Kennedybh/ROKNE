import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowLeft, AlertTriangle, Smartphone, Bell, Ban } from 'lucide-react';

const SECTIONS = [
  {
    number: '01',
    icon: AlertTriangle,
    title: 'Nature of Service',
    body: 'ROKNE is a supplemental safety and privacy tool. It is not a replacement for professional emergency services (911/999), vehicle-integrated safety systems, or cautious driving. Always contact emergency services directly in any life-threatening situation.',
  },
  {
    number: '02',
    icon: Smartphone,
    title: 'System Requirements',
    body: 'For Kinetic Guardian (Crash Detection) to function, the user must grant "Always Allow" location permissions and ensure the device has sufficient battery and cellular data. ROKNE accepts no liability for alert failures resulting from device or network conditions outside its control.',
  },
  {
    number: '03',
    icon: Bell,
    title: 'No Guarantee of Response',
    body: 'While ROKNE attempts to notify your emergency contacts during an accident, we cannot guarantee the delivery of SMS or the responsiveness of third parties. Contact availability, carrier routing, and network conditions are outside of ROKNE\'s control.',
  },
  {
    number: '04',
    icon: Ban,
    title: 'Community Conduct',
    body: 'Users agree not to use the Bystander Portal to harass or spam vehicle owners. Abuse of the "Report" or "Masked Call" features will result in an immediate permanent ban. ROKNE reserves the right to report egregious violations to law enforcement.',
  },
];

export function Terms() {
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
              transition: 'color 0.15s ease',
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
            Legal · Terms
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
            ROKNE Terms of Service
          </h1>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B', lineHeight: 1.7 }}>
            Effective January 1, 2025 · Last updated March 2026
          </p>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#94A3B8', lineHeight: 1.8, marginTop: 10 }}>
            Please read these terms carefully before using the ROKNE platform. By creating an account, you acknowledge and agree to all terms stated here.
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
            Legal enquiries?{' '}
            <a href="mailto:legal@rokne.com" style={{ color: '#22D3EE', textDecoration: 'none' }}>
              legal@rokne.com
            </a>
          </p>
          <button
            onClick={() => navigate('/privacy')}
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
            View Privacy Policy →
          </button>
        </motion.div>
      </main>
    </div>
  );
}
