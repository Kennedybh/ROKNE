import React, { useState, useEffect } from 'react';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { useGetUserVehicles } from '@workspace/api-client-react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, ScanLine, Plus, Car } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import { QRScanner } from '@/components/QRScanner';
import { PrivacyChat } from '@/components/PrivacyChat';
import { NetworkExpandedOverlay, FounderBadge } from '@/components/NetworkExpandedOverlay';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.72)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '0.5px solid rgba(255,255,255,0.09)',
  borderRadius: 18,
};

function VehicleQRModal({ vehicle, onClose }: {
  vehicle: { rokneId: string; plateNumber: string; make: string; model: string };
  onClose: () => void;
}) {
  const tagUrl = `${window.location.origin}${BASE}/v/${vehicle.rokneId}`;
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const copy = () => {
    navigator.clipboard.writeText(tagUrl);
    setCopied(true);
    toast({ title: 'Link copied', description: 'ROKNE Tag link copied to clipboard.' });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(2,6,23,0.85)',
        backdropFilter: 'blur(12px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        style={{ ...GLASS, padding: 28, maxWidth: 340, width: '100%', textAlign: 'center' }}
      >
        <p style={{ ...HEADING, fontSize: 11, letterSpacing: '0.2em', color: '#22D3EE', textTransform: 'uppercase', marginBottom: 6 }}>
          ROKNE TAG
        </p>
        <p style={{ ...BODY, color: '#F8FAFC', fontWeight: 700, fontSize: 18, marginBottom: 4 }}>
          {vehicle.plateNumber}
        </p>
        <p style={{ ...BODY, color: 'rgba(192,192,192,0.6)', fontSize: 12, marginBottom: 20 }}>
          {vehicle.make} {vehicle.model}
        </p>
        <div style={{
          background: '#fff', borderRadius: 12, padding: 16,
          display: 'inline-block', marginBottom: 20,
        }}>
          <QRCodeSVG value={tagUrl} size={180} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={copy}
            style={{
              flex: 1, padding: '12px 0', borderRadius: 10,
              background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(34,211,238,0.1)',
              border: `0.5px solid ${copied ? 'rgba(34,197,94,0.4)' : 'rgba(34,211,238,0.3)'}`,
              color: copied ? '#22c55e' : '#22D3EE',
              ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em',
              cursor: 'pointer', textTransform: 'uppercase',
            }}
          >
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1, padding: '12px 0', borderRadius: 10,
              background: 'rgba(192,192,192,0.06)',
              border: '0.5px solid rgba(192,192,192,0.15)',
              color: '#C0C0C0',
              ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em',
              cursor: 'pointer', textTransform: 'uppercase',
            }}
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

type VehicleRow = {
  id: string;
  rokneId: string;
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
        ...GLASS,
        minWidth: 230,
        maxWidth: 250,
        flexShrink: 0,
        padding: '18px 20px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: 'rgba(34,211,238,0.08)',
          border: '0.5px solid rgba(34,211,238,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Car size={17} color="#22D3EE" />
        </div>
        <div>
          <p style={{ ...BODY, fontWeight: 700, fontSize: 15, color: '#F8FAFC', margin: 0, fontFamily: 'monospace', letterSpacing: '0.1em' }}>
            {vehicle.plateNumber}
          </p>
          <p style={{ ...BODY, fontSize: 11, color: 'rgba(192,192,192,0.45)', margin: 0 }}>
            {vehicle.color} · {vehicle.year ?? '—'}
          </p>
        </div>
      </div>
      <p style={{ ...BODY, fontSize: 12, color: 'rgba(148,163,184,0.6)', marginBottom: 14 }}>
        {vehicle.make} {vehicle.model}
      </p>
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={onQR}
        style={{
          width: '100%', padding: '10px 0',
          borderRadius: 10,
          background: 'rgba(34,211,238,0.08)',
          border: '0.5px solid rgba(34,211,238,0.25)',
          color: '#22D3EE',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          ...BODY, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase',
          cursor: 'pointer',
        }}
      >
        <QrCode size={13} /> View / Print QR Tag
      </motion.button>
    </motion.div>
  );
}

export function Dashboard() {
  const { userId, crashSecret } = useAuth();
  const [, setLocation] = useLocation();
  const [qrVehicle, setQrVehicle] = useState<VehicleRow | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [ownerChat, setOwnerChat] = useState<{ rokneId: string } | null>(null);
  const { toast } = useToast();

  /* ── Referral state ── */
  const [showNetworkExpanded, setShowNetworkExpanded] = useState(false);
  const [newFriendName, setNewFriendName] = useState('');
  const [referralCount, setReferralCount] = useState(0);

  const isGuardianActive = !!(userId && crashSecret);

  const { data: vehiclesEnvelope } = useGetUserVehicles(userId || '');
  const vehicles: VehicleRow[] = (vehiclesEnvelope as any)?.vehicles ?? [];

  useEffect(() => {
    const key = `rokne_welcomed_${userId}`;
    if (!userId || localStorage.getItem(key)) return;
    localStorage.setItem(key, 'true');
    setTimeout(() => {
      toast({
        title: '🔐  Privacy Shield Active',
        description: 'Your vehicle privacy and crash protection system is online.',
        duration: 6000,
      });
    }, 1200);
  }, [userId]);

  /* ── Check for new referrals once per session ── */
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

  const handleScan = (rokneId: string) => {
    setScannerOpen(false);
    setLocation(`/v/${rokneId}`);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#020617', paddingBottom: 90 }}>

      {/* ── SECTION 1: Active Alerts / System Status ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(2,6,23,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '0.5px solid rgba(255,255,255,0.06)',
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isGuardianActive ? (
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2.2 }}
                style={{ width: 8, height: 8, borderRadius: '50%', background: '#22D3EE', boxShadow: '0 0 8px #22D3EE' }}
              />
            ) : (
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(192,192,192,0.25)' }} />
            )}
            <span style={{
              ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.04em',
              color: isGuardianActive ? '#22D3EE' : 'rgba(192,192,192,0.4)',
            }}>
              {isGuardianActive ? '🛡️ Kinetic Guardian: Monitoring' : 'Guardian Inactive'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {referralCount > 0 && <FounderBadge count={referralCount} compact />}
            <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: '#F8FAFC', margin: 0 }}>
              ROKNE
            </p>
          </div>
        </div>
      </div>

      <div style={{ padding: '28px 20px', maxWidth: 480, margin: '0 auto' }}>

        {/* ── SECTION 2: Protected Vehicles ── */}
        <div style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <p style={{ ...HEADING, fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: 'rgba(192,192,192,0.45)', textTransform: 'uppercase', margin: 0 }}>
              Your Protected Vehicles
            </p>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setLocation('/register-vehicle')}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 8,
                background: 'rgba(34,211,238,0.07)',
                border: '0.5px solid rgba(34,211,238,0.2)',
                color: '#22D3EE',
                ...BODY, fontSize: 11, fontWeight: 600, letterSpacing: '0.06em',
                cursor: 'pointer',
              }}
            >
              <Plus size={12} /> Add
            </motion.button>
          </div>

          {vehicles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ ...GLASS, padding: '32px 24px', textAlign: 'center' }}
            >
              <Car size={34} color="rgba(34,211,238,0.25)" style={{ marginBottom: 14 }} />
              <p style={{ ...BODY, fontSize: 14, color: 'rgba(148,163,184,0.5)', marginBottom: 20 }}>
                No vehicles registered yet.
              </p>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setLocation('/register-vehicle')}
                style={{
                  padding: '12px 28px', borderRadius: 12,
                  background: 'rgba(34,211,238,0.1)',
                  border: '0.5px solid rgba(34,211,238,0.3)',
                  color: '#22D3EE',
                  ...BODY, fontSize: 12, fontWeight: 700, letterSpacing: '0.12em',
                  cursor: 'pointer', textTransform: 'uppercase',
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

        {/* ── SECTION 3: Global Scanner ── */}
        <div>
          <p style={{ ...HEADING, fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: 'rgba(192,192,192,0.45)', textTransform: 'uppercase', marginBottom: 16 }}>
            Global Scanner
          </p>
          <motion.button
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.975 }}
            onClick={() => setScannerOpen(true)}
            style={{
              width: '100%',
              padding: '28px 0',
              borderRadius: 20,
              background: 'linear-gradient(135deg, rgba(34,211,238,0.1), rgba(34,211,238,0.03))',
              border: '1px solid rgba(34,211,238,0.2)',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 12,
              cursor: 'pointer',
              position: 'relative', overflow: 'hidden',
            }}
          >
            <motion.div
              animate={{ scale: [1, 1.4, 1], opacity: [0.2, 0.08, 0.2] }}
              transition={{ repeat: Infinity, duration: 3.5 }}
              style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(circle at center, rgba(34,211,238,0.12) 0%, transparent 65%)',
                pointerEvents: 'none',
              }}
            />
            <ScanLine size={38} color="#22D3EE" />
            <div>
              <p style={{ ...HEADING, fontSize: 16, fontWeight: 800, letterSpacing: '0.22em', color: '#22D3EE', textTransform: 'uppercase', margin: '0 0 4px', textAlign: 'center' }}>
                SCAN ROKNE TAG
              </p>
              <p style={{ ...BODY, fontSize: 11, color: 'rgba(34,211,238,0.45)', letterSpacing: '0.06em', textAlign: 'center', margin: 0 }}>
                Point camera at any ROKNE QR code
              </p>
            </div>
          </motion.button>
        </div>

      </div>

      {/* ── Modals ── */}
      <AnimatePresence>
        {qrVehicle && (
          <VehicleQRModal vehicle={qrVehicle} onClose={() => setQrVehicle(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {scannerOpen && (
          <QRScanner onScan={handleScan} onClose={() => setScannerOpen(false)} />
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

      {/* ── Network Expanded overlay ── */}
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
