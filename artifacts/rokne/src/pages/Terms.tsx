import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  ArrowLeft, AlertTriangle, Smartphone, Bell, Ban,
  Lock, Globe, Scale, Gavel, ShieldAlert, Info, Clock,
  ChevronRight, Database,
} from 'lucide-react';

/* ─── Regular sections 01–07 ──────────────────────────────────────────────── */
const SECTIONS = [
  {
    number: '01', icon: AlertTriangle, title: 'Nature of Service',
    body: 'ROKNE is a supplemental safety and privacy tool. It is not a replacement for professional emergency services (911/999), vehicle-integrated safety systems, or cautious driving. Always contact emergency services directly in any life-threatening situation.',
  },
  {
    number: '02', icon: Smartphone, title: 'System Requirements',
    body: 'For Kinetic Guardian (Crash Detection) to function, the user must grant "Always Allow" location permissions and ensure the device has sufficient battery and cellular data. ROKNE accepts no liability for alert failures resulting from device or network conditions outside its control.',
  },
  {
    number: '03', icon: Bell, title: 'No Guarantee of Response',
    body: "While ROKNE attempts to notify your emergency contacts during an accident, we cannot guarantee the delivery of SMS or the responsiveness of third parties. Contact availability, carrier routing, and network conditions are outside of ROKNE's control.",
  },
  {
    number: '04', icon: Ban, title: 'Community Conduct',
    body: 'Users agree not to use the Bystander Portal to harass or spam vehicle owners. Abuse of the "Report" or "Masked Call" features will result in an immediate permanent ban. ROKNE reserves the right to report egregious violations to law enforcement.',
  },
  {
    number: '05', icon: Lock, title: 'Data Privacy & Encryption',
    body: 'All sensitive user data — including phone numbers, medical information, and emergency contact details — is stored using AES-256-GCM encryption at rest. ROKNE does not sell or share personally identifiable information with third-party commercial entities. Data is only accessible to verified system administrators and, where legally required, authorized law enforcement officials.',
  },
  {
    number: '06', icon: Globe, title: 'Third-Party Services',
    body: 'ROKNE integrates with third-party services including Twilio (SMS and voice), Replit (authentication), and payment processors. Use of these services is governed by their respective terms. ROKNE is not responsible for the availability, accuracy, or data handling practices of any third-party provider.',
  },
  {
    number: '07', icon: Scale, title: 'Limitation of Liability',
    body: 'To the maximum extent permitted by law, ROKNE and its affiliates shall not be liable for any indirect, incidental, or consequential damages arising from the use or inability to use the platform. ROKNE\'s total liability to any user for any claim arising under these terms shall not exceed the total amount paid by the user in the 12 months preceding the claim.',
  },
];

const BODY_FONT = { fontFamily: 'Inter, system-ui, -apple-system, sans-serif' };
const HEADING_FONT = { fontFamily: 'Montserrat, system-ui, sans-serif' };

export function Terms() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen" style={{ background: '#020617' }}>

      {/* ── Sticky nav ──────────────────────────────────────────────────── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(2,6,23,0.9)', backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '0.5px solid rgba(255,255,255,0.07)',
      }}>
        <div style={{
          maxWidth: 760, margin: '0 auto', padding: '0 24px',
          height: 56, display: 'flex', alignItems: 'center', gap: 16,
        }}>
          <button
            onClick={() => navigate('/')}
            style={{
              display: 'flex', alignItems: 'center', gap: 8, background: 'none',
              border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8,
              padding: '6px 14px', cursor: 'pointer', color: '#94A3B8',
              ...BODY_FONT, fontSize: 13, transition: 'color 0.15s ease',
            }}
            onMouseEnter={e => (e.currentTarget.style.color = '#E2E8F0')}
            onMouseLeave={e => (e.currentTarget.style.color = '#94A3B8')}
          >
            <ArrowLeft size={14} />
            Home
          </button>

          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', ...BODY_FONT, fontSize: 12, color: '#475569' }}>Home</button>
            <ChevronRight size={12} color="#334155" />
            <span style={{ ...BODY_FONT, fontSize: 12, color: '#94A3B8', fontWeight: 500 }}>Terms of Service</span>
          </div>

          <span style={{ marginLeft: 'auto', ...HEADING_FONT, fontWeight: 800, fontSize: 14, letterSpacing: '0.14em', color: '#E2E8F0' }}>ROKNE</span>
        </div>
      </nav>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '48px 24px 100px' }}>

        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} style={{ marginBottom: 48 }}>
          <p style={{ ...BODY_FONT, fontSize: 11, fontWeight: 600, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', marginBottom: 12 }}>
            Legal · Terms
          </p>
          <h1 style={{ ...HEADING_FONT, fontWeight: 800, fontSize: 36, color: '#E2E8F0', letterSpacing: '-0.01em', marginBottom: 14, margin: '0 0 14px' }}>
            ROKNE Terms of Service
          </h1>
          <p style={{ ...BODY_FONT, fontSize: 14, color: '#64748B', lineHeight: 1.7, margin: '0 0 10px' }}>
            Effective January 1, 2025 · Last updated March 2026
          </p>
          <p style={{ ...BODY_FONT, fontSize: 14, color: '#94A3B8', lineHeight: 1.8, margin: 0 }}>
            Please read these terms carefully before using the ROKNE platform. By creating an account, you acknowledge and agree to all terms stated here.
          </p>
        </motion.div>

        {/* Sections 01–07 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {SECTIONS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.number}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.06 + i * 0.06 }}
                style={{
                  background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)', border: '0.5px solid rgba(255,255,255,0.08)',
                  borderRadius: 14, padding: '28px 32px', display: 'flex', gap: 24,
                }}
              >
                <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <span style={{ ...HEADING_FONT, fontWeight: 800, fontSize: 13, color: 'rgba(34,211,238,0.5)', letterSpacing: '0.06em' }}>{s.number}</span>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={16} color="#22D3EE" />
                  </div>
                </div>
                <div>
                  <h2 style={{ ...HEADING_FONT, fontWeight: 700, fontSize: 16, color: '#E2E8F0', marginBottom: 10, letterSpacing: '0.02em', margin: '0 0 10px' }}>{s.title}</h2>
                  <p style={{ ...BODY_FONT, fontSize: 14, color: '#94A3B8', lineHeight: 1.8, margin: 0 }}>{s.body}</p>
                </div>
              </motion.div>
            );
          })}

          {/* ─── Section 08: Law Enforcement Cooperation ───────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.55 }}
            style={{
              background: 'rgba(15,23,42,0.8)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 16,
              overflow: 'hidden',
            }}
          >
            {/* Section header strip */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(127,29,29,0.5) 0%, rgba(30,41,59,0.8) 100%)',
              borderBottom: '1px solid rgba(239,68,68,0.2)',
              padding: '20px 32px',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
            }}>
              <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span style={{ ...HEADING_FONT, fontWeight: 800, fontSize: 13, color: 'rgba(239,68,68,0.7)', letterSpacing: '0.06em' }}>08</span>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Gavel size={18} color="#F87171" />
                </div>
              </div>
              <div>
                <p style={{ ...BODY_FONT, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: 'rgba(239,68,68,0.6)', textTransform: 'uppercase', margin: '0 0 4px' }}>Legal Compliance</p>
                <h2 style={{ ...HEADING_FONT, fontWeight: 800, fontSize: 18, color: '#FCA5A5', margin: 0, letterSpacing: '0.01em' }}>
                  Section 8: Cooperation with Law Enforcement &amp; Public Safety
                </h2>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '28px 32px' }}>
              <p style={{ ...BODY_FONT, fontSize: 14, color: '#CBD5E1', lineHeight: 1.85, marginBottom: 24 }}>
                ROKNE is committed to the safety of our community and the public at large. While we prioritize user privacy, we strictly comply with valid legal requests from government and law enforcement agencies.
              </p>
              <p style={{ ...BODY_FONT, fontSize: 14, color: '#94A3B8', lineHeight: 1.8, marginBottom: 20 }}>
                In the event of a reported crime (including but not limited to vehicle theft, hit-and-runs, or physical assault), ROKNE reserves the right to:
              </p>

              {/* Bullet points */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
                {[
                  { icon: <ShieldAlert size={15} color="#F87171" />, text: 'Provide verified user identity and contact information to authorized officials.' },
                  { icon: <Database size={15} color="#F87171" />, text: 'Share time-stamped location data and camera "snapshots" captured during tag scanning sessions.' },
                  { icon: <Clock size={15} color="#F87171" />, text: 'Preserve account data even after a deletion request if a legal hold is active.' },
                ].map((item, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 14,
                      padding: '14px 18px', borderRadius: 12,
                      background: 'rgba(127,29,29,0.12)',
                      border: '1px solid rgba(239,68,68,0.12)',
                    }}
                  >
                    <div style={{ flexShrink: 0, marginTop: 1 }}>{item.icon}</div>
                    <p style={{ ...BODY_FONT, fontSize: 14, color: '#CBD5E1', lineHeight: 1.7, margin: 0 }}>{item.text}</p>
                  </div>
                ))}
              </div>

              <p style={{ ...BODY_FONT, fontSize: 14, color: '#94A3B8', lineHeight: 1.85, marginBottom: 28 }}>
                Our <span style={{ color: '#FCA5A5', fontWeight: 600 }}>Confidential Evidence Vault</span> is designed specifically to assist the legal system in providing justice while maintaining a secure audit log of all data access.
              </p>

              {/* ── Divider ── */}
              <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(239,68,68,0.2), transparent)', marginBottom: 28 }} />

              {/* ── Data Retention sub-clause ── */}
              <div style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <Clock size={14} color="#94A3B8" />
                  <h3 style={{ ...HEADING_FONT, fontWeight: 700, fontSize: 14, color: '#E2E8F0', margin: 0, letterSpacing: '0.03em' }}>8.1 — Data Retention Policy</h3>
                </div>
                <p style={{ ...BODY_FONT, fontSize: 14, color: '#94A3B8', lineHeight: 1.85, margin: 0 }}>
                  ROKNE retains all user account data, interaction logs, and vehicle scan records for a minimum of <strong style={{ color: '#E2E8F0' }}>30 days</strong> following any account closure or deletion request. This grace period exists to ensure that evidence relevant to recent incidents remains available for law enforcement review. During an active legal hold, data is preserved indefinitely until officially released by the requesting authority or ROKNE's legal team.
                </p>
              </div>

              {/* ── Important Note consent box ── */}
              <div style={{
                borderRadius: 14, overflow: 'hidden',
                border: '1px solid rgba(245,158,11,0.4)',
                background: 'rgba(120,53,15,0.15)',
              }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '12px 18px',
                  background: 'rgba(245,158,11,0.1)',
                  borderBottom: '1px solid rgba(245,158,11,0.2)',
                }}>
                  <Info size={15} color="#FCD34D" />
                  <span style={{ ...HEADING_FONT, fontSize: 12, fontWeight: 800, color: '#FCD34D', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Important Notice — User Consent</span>
                </div>
                <div style={{ padding: '18px 20px' }}>
                  <p style={{ ...BODY_FONT, fontSize: 14, color: '#FDE68A', lineHeight: 1.85, margin: 0 }}>
                    By using ROKNE, you explicitly consent to the collection and potential legal disclosure of interaction data as described in our Privacy Policy. This includes, but is not limited to, bystander scan events, vehicle identification records, emergency contact information, and account activity logs. This consent is a condition of using the ROKNE platform and cannot be individually revoked.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.65 }}
          style={{ marginTop: 56, paddingTop: 28, borderTop: '0.5px solid rgba(255,255,255,0.06)', textAlign: 'center' }}
        >
          <p style={{ ...BODY_FONT, fontSize: 12, color: '#475569', marginBottom: 12 }}>
            Legal enquiries?{' '}
            <a href="mailto:legal@rokne.com" style={{ color: '#22D3EE', textDecoration: 'none' }}>legal@rokne.com</a>
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20 }}>
            <button onClick={() => navigate('/privacy')} style={{ ...BODY_FONT, fontSize: 12, color: '#475569', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
              View Privacy Policy →
            </button>
            <button onClick={() => navigate('/')} style={{ ...BODY_FONT, fontSize: 12, color: '#475569', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
              Back to Home →
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
