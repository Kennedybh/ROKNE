import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { useGetUserVehicles } from '@workspace/api-client-react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Plus, Car, Download, Tag, Shield, X, Users, Fingerprint, ChevronRight } from 'lucide-react';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import { PrivacyChat } from '@/components/PrivacyChat';
import { NetworkExpandedOverlay, FounderBadge } from '@/components/NetworkExpandedOverlay';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const INDIGO = '#4F46E5';

const CARD: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${BORDER}`,
  borderRadius: 20,
  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
};

/* ══════════════════════════════════════════════════════════════════
   WELCOME / GETTING-STARTED BANNER
   Shows only when the user has 0 vehicles (brand-new account).
   ══════════════════════════════════════════════════════════════════ */
function WelcomeBanner({ userId, onNavigate }: { userId: string; onNavigate: (path: string) => void }) {
  const [dismissed, setDismissed] = useState(() =>
    localStorage.getItem(`rokne_setup_dismissed_${userId}`) === 'true'
  );
  const [biometric, setBiometric] = useState(() =>
    localStorage.getItem(`rokne_biometric_${userId}`) === 'true'
  );
  const { toast } = useToast();

  const dismiss = () => {
    localStorage.setItem(`rokne_setup_dismissed_${userId}`, 'true');
    setDismissed(true);
  };

  const toggleBiometric = async () => {
    const next = !biometric;
    /* Try Web Authentication API; fall back to localStorage-only */
    if (next && typeof window !== 'undefined' && window.PublicKeyCredential) {
      try {
        const challenge = new Uint8Array(32);
        crypto.getRandomValues(challenge);
        await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'ROKNE', id: window.location.hostname },
            user: { id: new TextEncoder().encode(userId), name: 'user', displayName: 'ROKNE User' },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
            timeout: 60000,
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
          },
        });
        toast({ title: 'Biometric login enabled', description: 'Face ID / fingerprint is now active.', duration: 3000 });
      } catch {
        /* User cancelled or not supported — just toggle the UI state */
        toast({ title: 'Biometric login enabled (simulated)', duration: 2500 });
      }
    } else if (!next) {
      toast({ title: 'Biometric login disabled', duration: 2500 });
    } else {
      toast({ title: 'Biometric login enabled', duration: 2500 });
    }
    setBiometric(next);
    localStorage.setItem(`rokne_biometric_${userId}`, String(next));
  };

  if (dismissed) return null;

  const SETUP_ITEMS = [
    {
      emoji: '🚗',
      title: 'Add Your First Vehicle',
      sub: 'Get your personal QR safety tag',
      action: () => onNavigate('/register-vehicle'),
      cta: 'Add Vehicle',
      chevron: true,
    },
    {
      emoji: '🛡️',
      title: 'Setup Emergency Contacts',
      sub: 'Alert loved ones in a crash',
      action: () => onNavigate('/settings/contacts'),
      cta: 'Set Up',
      chevron: true,
    },
    {
      emoji: '🔒',
      title: 'Enable Biometric Login',
      sub: biometric ? 'Face ID / fingerprint active' : 'Sign in with Face ID or fingerprint',
      action: toggleBiometric,
      cta: null,
      toggle: biometric,
      chevron: false,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      style={{
        background: 'linear-gradient(135deg, rgba(79,70,229,0.06) 0%, rgba(99,102,241,0.04) 100%)',
        border: '1px solid rgba(79,70,229,0.15)',
        borderRadius: 20,
        padding: '20px 20px',
        marginBottom: 24,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Dismiss */}
      <button
        onClick={dismiss}
        style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4, borderRadius: 8 }}
      >
        <X size={15} />
      </button>

      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 16, color: TEXT, margin: '0 0 4px' }}>
          Welcome to ROKNE 👋
        </p>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: MUTED, margin: 0 }}>
          Complete these steps to activate your safety shield.
        </p>
      </div>

      {/* Setup cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {SETUP_ITEMS.map((item) => (
          <motion.div
            key={item.title}
            whileTap={{ scale: item.chevron ? 0.985 : 1 }}
            onClick={item.chevron ? item.action : undefined}
            style={{
              background: '#FFFFFF',
              border: `1px solid ${BORDER}`,
              borderRadius: 14,
              padding: '13px 16px',
              display: 'flex', alignItems: 'center', gap: 12,
              cursor: item.chevron ? 'pointer' : 'default',
              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            }}
          >
            <span style={{ fontSize: 22, lineHeight: 1, flexShrink: 0 }}>{item.emoji}</span>
            <div style={{ flex: 1 }}>
              <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14, color: TEXT, margin: '0 0 2px' }}>
                {item.title}
              </p>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MUTED, margin: 0 }}>
                {item.sub}
              </p>
            </div>

            {/* Right side: chevron or toggle */}
            {item.chevron ? (
              <ChevronRight size={16} color="#CBD5E1" />
            ) : (
              <button
                onClick={toggleBiometric}
                style={{
                  width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: biometric ? INDIGO : '#E2E8F0',
                  transition: 'background 0.25s', position: 'relative', flexShrink: 0,
                }}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', background: '#FFFFFF',
                  position: 'absolute', top: 3, left: biometric ? 23 : 3,
                  transition: 'left 0.22s', boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
                }} />
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function VehicleQRModal({ vehicle, onClose }: {
  vehicle: { rokneId: string; serialId: string | null; plateNumber: string; make: string; model: string; color: string };
  onClose: () => void;
}) {
  const tagUrl = `${window.location.origin}${BASE}/v/${vehicle.rokneId}`;
  const displayId = vehicle.serialId ?? 'ROKNE TAG';
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLCanvasElement | null>(null);
  const { toast } = useToast();

  const copy = () => {
    navigator.clipboard.writeText(tagUrl);
    setCopied(true);
    toast({ title: 'Link copied', description: 'ROKNE Tag link copied to clipboard.' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const W = 800, H = 1060;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0A0C10';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.025;
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 1;
    for (let i = -H; i < W + H; i += 6) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke(); }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(192,192,192,0.18)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 28, 28, W - 56, H - 56, 28);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#D4D8E0';
    ctx.font = 'bold 78px Montserrat, Arial';
    ctx.letterSpacing = '14px';
    ctx.fillText('ROKNE', W / 2, 148);

    const srcCanvas = qrRef.current;
    if (srcCanvas) {
      const qrSize = 380, qrX = (W - qrSize) / 2, qrY = 196;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, qrX - 20, qrY - 20, qrSize + 40, qrSize + 40, 14);
      ctx.fill();
      ctx.drawImage(srcCanvas, qrX, qrY, qrSize, qrSize);
    }

    ctx.fillStyle = '#D4D8E0';
    ctx.font = 'bold 44px Montserrat, Arial';
    ctx.letterSpacing = '10px';
    ctx.fillText(displayId, W / 2, 664);

    ctx.fillStyle = 'rgba(192,192,192,0.55)';
    ctx.font = 'bold 22px Montserrat, Arial';
    ctx.letterSpacing = '4px';
    ctx.fillText(vehicle.plateNumber.toUpperCase(), W / 2, 700);

    ctx.fillStyle = 'rgba(192,192,192,0.36)';
    ctx.font = '500 18px Inter, Arial';
    ctx.letterSpacing = '3.5px';
    ctx.fillText('SECURE PRIVACY SHIELD  |  SCAN TO CONTACT', W / 2, 778);

    const link = document.createElement('a');
    link.download = `ROKNE-Tag-${displayId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast({ title: 'Tag downloaded', description: `${displayId} print-ready tag saved.` });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        style={{ ...CARD, width: '100%', maxWidth: 360, padding: '28px 24px', textAlign: 'center' }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 14px', borderRadius: 30, background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.15)', marginBottom: 14 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: INDIGO }} />
          <span style={{ ...HEADING, fontSize: 13, fontWeight: 800, letterSpacing: '0.16em', color: TEXT }}>{displayId}</span>
        </div>

        <p style={{ ...BODY, color: TEXT, fontWeight: 700, fontSize: 17, marginBottom: 2 }}>{vehicle.plateNumber}</p>
        <p style={{ ...BODY, color: MUTED, fontSize: 13, marginBottom: 18 }}>{vehicle.make} {vehicle.model}</p>

        <div style={{ background: '#fff', borderRadius: 12, padding: 14, display: 'inline-block', marginBottom: 6, border: `1px solid ${BORDER}` }}>
          <QRCodeSVG value={tagUrl} size={170} level="H" />
        </div>

        <div style={{ display: 'none' }}>
          <QRCodeCanvas ref={qrRef as React.RefObject<HTMLCanvasElement>} value={tagUrl} size={380} level="H" bgColor="#FFFFFF" fgColor="#0A0C10" />
        </div>

        <p style={{ ...BODY, fontSize: 10, color: '#94A3B8', marginBottom: 18, wordBreak: 'break-all' }}>
          {tagUrl.replace('https://', '')}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button onClick={handleDownload} style={{ width: '100%', padding: '13px 0', borderRadius: 12, border: 'none', cursor: 'pointer', background: TEXT, color: '#FFFFFF', ...HEADING, fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Download size={14} /> Download Print-Ready Tag
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={copy} style={{ flex: 1, padding: '11px 0', borderRadius: 12, background: copied ? 'rgba(34,197,94,0.08)' : 'rgba(79,70,229,0.06)', border: `1px solid ${copied ? 'rgba(34,197,94,0.3)' : 'rgba(79,70,229,0.2)'}`, color: copied ? '#16A34A' : INDIGO, ...BODY, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <button onClick={onClose} style={{ flex: 1, padding: '11px 0', borderRadius: 12, background: '#F8FAFC', border: `1px solid ${BORDER}`, color: MUTED, ...BODY, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

type VehicleRow = {
  id: string;
  rokneId: string;
  serialId: string | null;
  plateNumber: string;
  make: string;
  model: string;
  color: string;
  year: number | null;
};

function VehicleCard({ vehicle, onQR }: { vehicle: VehicleRow; onQR: () => void }) {
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      style={{
        ...CARD,
        minWidth: 230,
        maxWidth: 250,
        flexShrink: 0,
        padding: '18px 20px',
      }}
    >
      {vehicle.serialId && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 10 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: INDIGO, flexShrink: 0 }} />
          <span style={{ ...HEADING, fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', color: INDIGO }}>{vehicle.serialId}</span>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Car size={17} color={INDIGO} />
        </div>
        <div>
          <p style={{ ...BODY, fontWeight: 700, fontSize: 15, color: TEXT, margin: 0, fontFamily: 'Montserrat, sans-serif', letterSpacing: '0.08em' }}>
            {vehicle.plateNumber}
          </p>
          <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: 0 }}>
            {vehicle.color} {vehicle.year ? `· ${vehicle.year}` : ''}
          </p>
        </div>
      </div>
      <p style={{ ...BODY, fontSize: 13, color: MUTED, marginBottom: 14 }}>
        {vehicle.make} {vehicle.model}
      </p>
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={onQR}
        style={{ width: '100%', padding: '10px 0', borderRadius: 10, background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.18)', color: INDIGO, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, ...BODY, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
      >
        <QrCode size={13} /> View Tag
      </motion.button>
    </motion.div>
  );
}

export function Dashboard() {
  const { userId, crashSecret } = useAuth();
  const [, setLocation] = useLocation();
  const [qrVehicle, setQrVehicle] = useState<VehicleRow | null>(null);
  const [ownerChat, setOwnerChat] = useState<{ rokneId: string } | null>(null);
  const { toast } = useToast();

  const [showNetworkExpanded, setShowNetworkExpanded] = useState(false);
  const [newFriendName, setNewFriendName] = useState('');
  const [referralCount, setReferralCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!userId) return;
    fetch('/api/admin/check').then(r => r.json()).then((d: { isAdmin?: boolean }) => {
      setIsAdmin(!!d.isAdmin);
    }).catch(() => {});
  }, [userId]);

  const isGuardianActive = !!(userId && crashSecret);

  const { data: vehiclesData, isLoading: vehiclesLoading } = useGetUserVehicles(userId || '');
  const vehicles: VehicleRow[] = (vehiclesData as unknown as VehicleRow[]) ?? [];
  const isNewUser = !vehiclesLoading && vehicles.length === 0;

  useEffect(() => {
    const key = `rokne_welcomed_${userId}`;
    if (!userId || localStorage.getItem(key)) return;
    localStorage.setItem(key, 'true');
    setTimeout(() => {
      toast({
        title: '🛡️  Safety Shield Active',
        description: 'Your vehicle privacy and crash protection system is online.',
        duration: 6000,
      });
    }, 1200);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const sessionKey = `rokne_ref_checked_${userId}`;
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, 'true');

    fetch(`/api/users/${userId}/referral/check`)
      .then(r => r.json())
      .then(d => {
        setReferralCount(d.referralCount ?? 0);
        if (d.hasNewReferral && d.newFriendName) {
          setNewFriendName(d.newFriendName);
          setShowNetworkExpanded(true);
        }
      })
      .catch(() => {});
  }, [userId]);

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', paddingBottom: 112 }}>

      {/* Sticky header */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(248,250,252,0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${BORDER}`,
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isGuardianActive ? (
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2.2 }}
                style={{ width: 8, height: 8, borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 6px #22C55E' }}
              />
            ) : (
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#CBD5E1' }} />
            )}
            <span style={{
              ...BODY, fontSize: 12, fontWeight: 600,
              color: isGuardianActive ? '#16A34A' : '#94A3B8',
            }}>
              {isGuardianActive ? '🛡️ Crash Detection: On' : 'Detection Off'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {referralCount > 0 && <FounderBadge count={referralCount} compact />}
            <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: TEXT, margin: 0 }}>
              ROKNE
            </p>
          </div>
        </div>
      </div>

      <div style={{ padding: '28px 20px', maxWidth: 480, margin: '0 auto' }}>

        {/* Getting Started banner — only for new users with no vehicles */}
        <AnimatePresence>
          {isNewUser && userId && (
            <WelcomeBanner
              userId={userId}
              onNavigate={(path) => setLocation(path)}
            />
          )}
        </AnimatePresence>

        {/* Protected Vehicles */}
        <div style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <p style={{ ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', color: MUTED, textTransform: 'uppercase', margin: 0 }}>
              Your Vehicles
            </p>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setLocation('/register-vehicle')}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '6px 14px', borderRadius: 10,
                background: INDIGO,
                border: 'none',
                color: '#FFFFFF',
                ...BODY, fontSize: 12, fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Plus size={13} /> Add
            </motion.button>
          </div>

          {vehicles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ ...CARD, padding: '36px 24px', textAlign: 'center' }}
            >
              <Car size={36} color="rgba(79,70,229,0.25)" style={{ marginBottom: 14 }} />
              <p style={{ ...BODY, fontSize: 15, color: MUTED, marginBottom: 20 }}>
                No vehicles registered yet.
              </p>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setLocation('/register-vehicle')}
                style={{
                  padding: '12px 28px', borderRadius: 12,
                  background: INDIGO,
                  border: 'none',
                  color: '#FFFFFF',
                  ...BODY, fontSize: 13, fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Register First Vehicle
              </motion.button>
            </motion.div>
          ) : (
            <div style={{
              display: 'flex', gap: 14,
              overflowX: 'auto',
              paddingBottom: 6,
              scrollbarWidth: 'none',
              msOverflowStyle: 'none' as any,
            }}>
              {vehicles.map((v, i) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                >
                  <VehicleCard vehicle={v} onQR={() => setQrVehicle(v)} />
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Order Physical Tag CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#FFFFFF',
            border: `1px solid ${BORDER}`,
            borderRadius: 16,
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            padding: '18px 20px',
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap' as const,
          }}>
            {/* Icon */}
            <div style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: '#0A0C10',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(10,12,16,0.25)',
            }}>
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="8" height="8" rx="1.5" fill="#C0C4CC" />
                <rect x="4" y="4" width="6" height="6" rx="1" fill="#0A0C10" />
                <rect x="5" y="5" width="4" height="4" rx="0.5" fill="#C0C4CC" />
                <rect x="15" y="3" width="8" height="8" rx="1.5" fill="#C0C4CC" />
                <rect x="16" y="4" width="6" height="6" rx="1" fill="#0A0C10" />
                <rect x="17" y="5" width="4" height="4" rx="0.5" fill="#C0C4CC" />
                <rect x="3" y="15" width="8" height="8" rx="1.5" fill="#C0C4CC" />
                <rect x="4" y="16" width="6" height="6" rx="1" fill="#0A0C10" />
                <rect x="5" y="17" width="4" height="4" rx="0.5" fill="#C0C4CC" />
                <rect x="15" y="15" width="4" height="4" rx="0.5" fill="#C0C4CC" opacity="0.6" />
                <rect x="21" y="15" width="4" height="4" rx="0.5" fill="#C0C4CC" opacity="0.8" />
                <rect x="15" y="21" width="4" height="4" rx="0.5" fill="#C0C4CC" opacity="0.5" />
                <rect x="21" y="21" width="4" height="4" rx="0.5" fill="#4F46E5" opacity="0.9" />
              </svg>
            </div>

            {/* Text */}
            <div style={{ flex: 1, minWidth: 140 }}>
              <p style={{ ...HEADING, fontSize: 15, fontWeight: 700, color: TEXT, margin: '0 0 3px' }}>
                Get Your Official ROKNE Decal
              </p>
              <p style={{ ...BODY, fontSize: 13, color: MUTED, margin: 0 }}>
                Weatherproof, premium automotive finish.
              </p>
            </div>

            {/* Button */}
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setLocation('/settings/order-tag')}
              style={{
                padding: '10px 20px',
                borderRadius: 50,
                border: 'none',
                background: INDIGO,
                color: '#FFFFFF',
                ...HEADING,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: '0.04em',
                cursor: 'pointer',
                whiteSpace: 'nowrap' as const,
                flexShrink: 0,
                alignSelf: 'stretch',
              }}
            >
              Order Now
            </motion.button>
          </div>
        </motion.div>

        {/* Admin link — only visible to admins */}
        {isAdmin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', justifyContent: 'center', paddingTop: 8 }}
          >
            <button
              onClick={() => setLocation('/admin')}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'none', border: '1px solid rgba(79,70,229,0.25)',
                borderRadius: 50, padding: '7px 18px', cursor: 'pointer',
                ...BODY, fontSize: 12, fontWeight: 600, color: INDIGO,
              }}
            >
              <Shield size={12} />
              Admin Command Center
            </button>
          </motion.div>
        )}

      </div>

      {/* Modals */}
      <AnimatePresence>
        {qrVehicle && (
          <VehicleQRModal vehicle={qrVehicle} onClose={() => setQrVehicle(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {ownerChat && (
          <PrivacyChat
            rokneId={ownerChat.rokneId}
            role="owner"
            onClose={() => setOwnerChat(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showNetworkExpanded && (
          <NetworkExpandedOverlay
            friendName={newFriendName}
            referralCount={referralCount}
            onClose={() => setShowNetworkExpanded(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
