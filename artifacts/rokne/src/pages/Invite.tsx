import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import {
  Copy, Share2, MessageCircle, Mail, CheckCircle,
  ArrowLeft, Users, Shield, Loader2,
} from 'lucide-react';

/* ─── Design tokens ──────────────────────────────────────────────────────── */
const BG = '#020617';
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.72)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '0.5px solid rgba(255,255,255,0.09)',
  borderRadius: 20,
};

/* ─── Invite page ─────────────────────────────────────────────────────────── */
export function Invite() {
  const { userId } = useAuth();
  const [, navigate] = useLocation();

  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralCount, setReferralCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/users/${userId}/referral`)
      .then(r => r.json())
      .then(d => {
        setReferralCode(d.referralCode ?? null);
        setReferralCount(d.referralCount ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  const inviteLink = referralCode
    ? `${window.location.origin}?ref=${referralCode}`
    : window.location.origin;

  const shareText = `I'm using ROKNE to protect my vehicle's privacy and safety. Join the network and get your secure QR tag here: ${inviteLink}`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join ROKNE', text: shareText, url: inviteLink });
      } catch { /* user dismissed */ }
    } else {
      copyLink();
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const openWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
  };

  const openSMS = () => {
    window.open(`sms:?body=${encodeURIComponent(shareText)}`, '_blank');
  };

  const openEmail = () => {
    const subject = encodeURIComponent('Join me on ROKNE — Vehicle Privacy & Safety');
    window.open(`mailto:?subject=${subject}&body=${encodeURIComponent(shareText)}`, '_blank');
  };

  return (
    <div style={{ minHeight: '100vh', background: BG, paddingBottom: 112, overflowX: 'hidden' }}>

      {/* ── Ambient glow ── */}
      <div style={{
        position: 'fixed', top: -120, left: '50%', transform: 'translateX(-50%)',
        width: 500, height: 320,
        background: 'radial-gradient(ellipse at center, rgba(34,211,238,0.06) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* ── Header ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(2,6,23,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '0.5px solid rgba(255,255,255,0.06)',
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate('/settings')}
            style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <ArrowLeft size={16} color="#94A3B8" />
          </button>
          <div style={{ flex: 1 }}>
            <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: '#F8FAFC', margin: 0 }}>ROKNE</p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '32px 20px', position: 'relative', zIndex: 1 }}>

        {/* ── Page title ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ textAlign: 'center', marginBottom: 32 }}
        >
          <p style={{ ...HEADING, fontSize: 24, fontWeight: 800, color: '#F8FAFC', margin: '0 0 8px', letterSpacing: '0.04em' }}>
            PROTECT YOUR CIRCLE
          </p>
          <p style={{ ...BODY, fontSize: 14, color: '#475569', lineHeight: 1.7, maxWidth: 300, margin: '0 auto' }}>
            Privacy is more powerful when shared. Invite a friend to the ROKNE network and help secure the roads for everyone.
          </p>
        </motion.div>

        {/* ── Referral code card ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          style={{ ...GLASS, padding: '28px 24px', marginBottom: 16, textAlign: 'center' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 14 }}>
            <Shield size={13} color="rgba(34,211,238,0.5)" />
            <p style={{ ...BODY, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: 'rgba(192,192,192,0.35)', textTransform: 'uppercase', margin: 0 }}>
              Your Referral Code
            </p>
          </div>

          {loading ? (
            <div style={{ padding: '16px 0' }}>
              <Loader2 size={22} color="#22D3EE" className="animate-spin" style={{ margin: '0 auto' }} />
            </div>
          ) : (
            <>
              {/* Big referral code */}
              <motion.p
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.18, type: 'spring', stiffness: 200 }}
                style={{
                  ...HEADING,
                  fontSize: 32,
                  fontWeight: 800,
                  letterSpacing: '0.14em',
                  color: '#E2E8F0',
                  margin: '0 0 6px',
                  textShadow: '0 0 30px rgba(34,211,238,0.12)',
                }}
              >
                {referralCode ?? '—'}
              </motion.p>
              <p style={{ ...BODY, fontSize: 12, color: 'rgba(192,192,192,0.3)', margin: '0 0 22px', letterSpacing: '0.06em' }}>
                Unique node identifier
              </p>

              {/* Link preview */}
              <div style={{
                padding: '10px 16px', borderRadius: 12,
                background: 'rgba(34,211,238,0.04)',
                border: '0.5px solid rgba(34,211,238,0.12)',
                marginBottom: 20,
              }}>
                <p style={{ ...BODY, fontSize: 11, color: '#334155', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {inviteLink}
                </p>
              </div>

              {/* Primary share button */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleShare}
                style={{
                  width: '100%', padding: '15px 0', borderRadius: 14, border: 'none',
                  background: 'linear-gradient(135deg, #22D3EE, #06b6d4)',
                  color: '#020617',
                  ...HEADING, fontSize: 13, fontWeight: 800, letterSpacing: '0.12em',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9,
                  cursor: 'pointer',
                  boxShadow: '0 4px 24px rgba(34,211,238,0.22)',
                }}
              >
                <Share2 size={16} />
                SHARE INVITE LINK
              </motion.button>
            </>
          )}
        </motion.div>

        {/* ── Quick share icons ── */}
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 28 }}
          >
            {[
              { icon: Copy, label: copied ? 'Copied!' : 'Copy Link', action: copyLink, active: copied },
              { icon: MessageCircle, label: 'WhatsApp', action: openWhatsApp },
              { icon: Mail, label: 'SMS / Email', action: openEmail },
            ].map(({ icon: Icon, label, action, active }) => (
              <motion.button
                key={label}
                whileTap={{ scale: 0.92 }}
                onClick={action}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7,
                  background: 'none', border: 'none', cursor: 'pointer', padding: '8px 12px',
                }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: active ? 'rgba(34,197,94,0.1)' : 'rgba(15,23,42,0.8)',
                  border: `1px solid ${active ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.09)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s ease',
                }}>
                  {active
                    ? <CheckCircle size={18} color="#22c55e" />
                    : <Icon size={18} color="#94A3B8" />
                  }
                </div>
                <p style={{ ...BODY, fontSize: 10, fontWeight: 600, color: active ? '#22c55e' : '#475569', margin: 0, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                  {label}
                </p>
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* ── Nodes counter ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          style={{ ...GLASS, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16 }}
        >
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: 'rgba(34,211,238,0.06)',
            border: '0.5px solid rgba(34,211,238,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Users size={20} color="#22D3EE" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ ...HEADING, fontSize: 22, fontWeight: 800, color: '#E2E8F0', margin: '0 0 2px' }}>
              {loading ? '—' : referralCount}
            </p>
            <p style={{ ...BODY, fontSize: 12, color: '#475569', margin: 0 }}>
              Nodes Added to Your Circle
            </p>
          </div>
          {referralCount > 0 && (
            <div style={{ padding: '4px 10px', borderRadius: 20, background: 'rgba(34,211,238,0.08)', border: '0.5px solid rgba(34,211,238,0.2)' }}>
              <p style={{ ...BODY, fontSize: 11, fontWeight: 700, color: '#22D3EE', margin: 0, letterSpacing: '0.06em' }}>
                ACTIVE
              </p>
            </div>
          )}
        </motion.div>

        {/* ── How it works ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          style={{ marginTop: 28 }}
        >
          <p style={{ ...BODY, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(192,192,192,0.25)', marginBottom: 16, textAlign: 'center' }}>
            How it works
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { step: '01', text: 'Share your unique ROKNE code with a friend.' },
              { step: '02', text: 'They sign up using your link and register their vehicle.' },
              { step: '03', text: 'Your "Nodes Added" count grows — building your safety circle.' },
            ].map(({ step, text }) => (
              <div key={step} style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <p style={{ ...HEADING, fontSize: 9, fontWeight: 800, color: '#22D3EE', margin: 0, letterSpacing: '0.06em' }}>{step}</p>
                </div>
                <p style={{ ...BODY, fontSize: 13, color: '#475569', lineHeight: 1.6, margin: 0 }}>{text}</p>
              </div>
            ))}
          </div>
        </motion.div>

      </div>
    </div>
  );
}
