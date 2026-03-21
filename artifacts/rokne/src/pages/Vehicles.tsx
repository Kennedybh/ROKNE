import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { useGetUserVehicles } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Car, Plus, Trash2, QrCode, Download } from 'lucide-react';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };
const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.72)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '0.5px solid rgba(255,255,255,0.09)',
  borderRadius: 16,
};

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
  vehicle: VehicleRow;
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

    ctx.save();
    ctx.strokeStyle = 'rgba(192,192,192,0.06)';
    ctx.lineWidth = 1;
    roundRect(ctx, 36, 36, W - 72, H - 72, 22);
    ctx.stroke();
    ctx.restore();

    const grd = ctx.createLinearGradient(0, 0, W, 0);
    grd.addColorStop(0, 'rgba(192,192,192,0)');
    grd.addColorStop(0.5, 'rgba(192,192,192,0.35)');
    grd.addColorStop(1, 'rgba(192,192,192,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(60, 200, W - 120, 1);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#D4D8E0';
    ctx.font = `800 82px Montserrat, sans-serif`;
    ctx.letterSpacing = '0.25em';
    ctx.fillText('ROKNE', W / 2, 160);

    const qrCanvas = qrRef.current;
    if (qrCanvas) {
      const qrSize = 380;
      const qrX = (W - qrSize - 40) / 2;
      const qrY = 230;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 18);
      ctx.fill();
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
    }

    ctx.fillStyle = '#D4D8E0';
    ctx.font = `800 54px Montserrat, sans-serif`;
    ctx.letterSpacing = '0.15em';
    ctx.fillText(displayId, W / 2, 700);

    ctx.fillStyle = 'rgba(192,192,192,0.5)';
    ctx.font = `500 28px Inter, sans-serif`;
    ctx.letterSpacing = '0.08em';
    ctx.fillText(vehicle.plateNumber, W / 2, 752);

    ctx.fillStyle = 'rgba(192,192,192,0.15)';
    ctx.fillRect(60, H - 110, W - 120, 0.5);

    ctx.fillStyle = 'rgba(192,192,192,0.35)';
    ctx.font = `700 17px Inter, sans-serif`;
    ctx.letterSpacing = '0.22em';
    ctx.fillText('SECURE PRIVACY SHIELD  ·  SCAN TO CONTACT', W / 2, H - 52);

    const link = document.createElement('a');
    link.download = `ROKNE-TAG-${vehicle.plateNumber}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    toast({ title: 'Tag downloaded', description: 'Print-ready ROKNE Tag saved.' });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(2,6,23,0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        padding: '0 0 90px',
      }}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 380,
          background: 'rgba(10,14,26,0.98)',
          border: '0.5px solid rgba(255,255,255,0.1)',
          borderRadius: '24px 24px 0 0',
          padding: '28px 24px 32px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 14px', borderRadius: 30, background: 'rgba(192,192,192,0.06)', border: '0.5px solid rgba(192,192,192,0.2)', marginBottom: 14 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22D3EE', boxShadow: '0 0 6px #22D3EE' }} />
          <span style={{ ...HEADING, fontSize: 13, fontWeight: 800, letterSpacing: '0.18em', color: '#D4D8E0' }}>{displayId}</span>
        </div>

        <p style={{ ...BODY, color: '#F8FAFC', fontWeight: 700, fontSize: 17, marginBottom: 2 }}>{vehicle.plateNumber}</p>
        <p style={{ ...BODY, color: 'rgba(192,192,192,0.5)', fontSize: 12, marginBottom: 18 }}>{vehicle.make} {vehicle.model}</p>

        <div style={{ background: '#fff', borderRadius: 12, padding: 14, display: 'inline-block', marginBottom: 6, border: '1px solid rgba(255,255,255,0.06)' }}>
          <QRCodeSVG value={tagUrl} size={170} level="H" />
        </div>

        <div style={{ display: 'none' }}>
          <QRCodeCanvas ref={qrRef as React.RefObject<HTMLCanvasElement>} value={tagUrl} size={380} level="H" bgColor="#FFFFFF" fgColor="#0A0C10" />
        </div>

        <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.3)', letterSpacing: '0.04em', marginBottom: 18, wordBreak: 'break-all', textAlign: 'center' }}>
          {tagUrl.replace('https://', '')}
        </p>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button onClick={handleDownload} style={{ width: '100%', padding: '13px 0', borderRadius: 10, border: 'none', cursor: 'pointer', background: '#D4D8E0', color: '#0A0C10', ...HEADING, fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Download size={14} /> Download Print-Ready Tag
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={copy} style={{ flex: 1, padding: '11px 0', borderRadius: 10, background: copied ? 'rgba(34,197,94,0.12)' : 'rgba(34,211,238,0.08)', border: `0.5px solid ${copied ? 'rgba(34,197,94,0.35)' : 'rgba(34,211,238,0.25)'}`, color: copied ? '#22c55e' : '#22D3EE', ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', cursor: 'pointer', textTransform: 'uppercase' }}>
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <button onClick={onClose} style={{ flex: 1, padding: '11px 0', borderRadius: 10, background: 'rgba(192,192,192,0.05)', border: '0.5px solid rgba(192,192,192,0.12)', color: '#C0C0C0', ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', cursor: 'pointer', textTransform: 'uppercase' }}>
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const DELETE_REVEAL = 76;

function SwipeableVehicleCard({
  vehicle,
  onQR,
  onDelete,
  deleting,
}: {
  vehicle: VehicleRow;
  onQR: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const [offset, setOffset] = useState(0);
  const startX = useRef(0);
  const dragging = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    dragging.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!dragging.current) return;
    const dx = startX.current - e.touches[0].clientX;
    if (dx < 0) { setOffset(0); return; }
    setOffset(Math.min(dx, DELETE_REVEAL));
  };

  const handleTouchEnd = () => {
    dragging.current = false;
    setOffset(prev => (prev > DELETE_REVEAL / 2 ? DELETE_REVEAL : 0));
  };

  const dismiss = () => setOffset(0);

  return (
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}>
      {/* Delete zone behind the card */}
      <div style={{
        position: 'absolute', right: 0, top: 0, bottom: 0,
        width: DELETE_REVEAL,
        background: 'rgba(239,68,68,0.12)',
        borderRadius: '0 16px 16px 0',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <button
          onClick={onDelete}
          disabled={deleting}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(239,68,68,0.18)',
            border: '0.5px solid rgba(239,68,68,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            opacity: deleting ? 0.5 : 1,
          }}
        >
          <Trash2 size={16} color="#f87171" />
        </button>
      </div>

      {/* Sliding card */}
      <motion.div
        style={{
          ...GLASS,
          padding: '16px 18px',
          transform: `translateX(-${offset}px)`,
          transition: dragging.current ? 'none' : 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          cursor: offset > 0 ? 'default' : 'default',
          position: 'relative',
          zIndex: 1,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={offset > 0 ? dismiss : undefined}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Icon */}
          <div style={{
            width: 46, height: 46, borderRadius: 13, flexShrink: 0,
            background: 'rgba(34,211,238,0.07)',
            border: '0.5px solid rgba(34,211,238,0.18)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Car size={20} color="#22D3EE" />
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {vehicle.serialId && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#22D3EE', boxShadow: '0 0 4px #22D3EE', flexShrink: 0 }} />
                <span style={{ ...HEADING, fontSize: 10, fontWeight: 800, letterSpacing: '0.16em', color: '#22D3EE' }}>
                  {vehicle.serialId}
                </span>
              </div>
            )}
            <p style={{ ...HEADING, fontSize: 16, fontWeight: 800, color: '#F8FAFC', margin: 0, letterSpacing: '0.08em' }}>
              {vehicle.plateNumber}
            </p>
            <p style={{ ...BODY, fontSize: 12, color: 'rgba(148,163,184,0.6)', margin: '2px 0 0' }}>
              {vehicle.make} {vehicle.model}
              {vehicle.color ? ` · ${vehicle.color}` : ''}
              {vehicle.year ? ` · ${vehicle.year}` : ''}
            </p>
          </div>

          {/* QR button */}
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={(e) => { e.stopPropagation(); onQR(); }}
            style={{
              flexShrink: 0,
              width: 38, height: 38, borderRadius: 10,
              background: 'rgba(34,211,238,0.08)',
              border: '0.5px solid rgba(34,211,238,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <QrCode size={16} color="#22D3EE" />
          </motion.button>
        </div>

        {/* Swipe hint for desktop — trash icon button (always visible on right side for non-touch) */}
        <div style={{
          position: 'absolute', right: 14, bottom: 14,
          opacity: 0.2,
          pointerEvents: 'none',
        }}>
          <Trash2 size={13} color="#C0C0C0" />
        </div>
      </motion.div>
    </div>
  );
}

export function Vehicles() {
  const { userId } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [qrVehicle, setQrVehicle] = useState<VehicleRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: vehiclesData, isLoading } = useGetUserVehicles(userId || '');
  const vehicles: VehicleRow[] = (vehiclesData as unknown as VehicleRow[]) ?? [];

  const handleDelete = useCallback(async (vehicleId: string) => {
    if (!userId) return;
    setDeletingId(vehicleId);
    try {
      const res = await fetch(`/api/users/${userId}/vehicles/${vehicleId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}/vehicles`] });
      toast({ title: 'Vehicle removed', description: 'Vehicle has been deleted from your account.' });
    } catch {
      toast({ title: 'Error', description: 'Could not delete vehicle. Try again.', duration: 4000 });
    } finally {
      setDeletingId(null);
    }
  }, [userId, queryClient, toast]);

  return (
    <div style={{ minHeight: '100vh', background: '#020617', paddingBottom: 90 }}>

      {/* Sticky header */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(2,6,23,0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '0.5px solid rgba(255,255,255,0.06)',
        padding: '0 20px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: '#F8FAFC', margin: 0 }}>
              ROKNE
            </p>
          </div>
          <p style={{ ...BODY, fontSize: 12, fontWeight: 600, color: '#475569', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
            My Vehicles
          </p>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => setLocation('/register-vehicle')}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '7px 14px', borderRadius: 10,
              background: 'rgba(34,211,238,0.08)',
              border: '0.5px solid rgba(34,211,238,0.3)',
              color: '#22D3EE',
              ...BODY, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em',
              cursor: 'pointer',
            }}
          >
            <Plus size={13} /> Add
          </motion.button>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 20px' }}>

        {/* Swipe hint */}
        {vehicles.length > 0 && (
          <p style={{ ...BODY, fontSize: 11, color: 'rgba(148,163,184,0.35)', letterSpacing: '0.04em', marginBottom: 16, textAlign: 'center' }}>
            Swipe left on a card to remove it
          </p>
        )}

        {/* Loading */}
        {isLoading && (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', border: '1.5px solid rgba(34,211,238,0.2)', borderTopColor: '#22D3EE', animation: 'spin 0.8s linear infinite' }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && vehicles.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ ...GLASS, padding: '40px 24px', textAlign: 'center' }}
          >
            <Car size={38} color="rgba(34,211,238,0.2)" style={{ marginBottom: 16 }} />
            <p style={{ ...HEADING, fontSize: 17, fontWeight: 700, color: '#F8FAFC', marginBottom: 8, letterSpacing: '0.04em' }}>
              No vehicles yet
            </p>
            <p style={{ ...BODY, fontSize: 13, color: 'rgba(148,163,184,0.45)', marginBottom: 28, lineHeight: 1.6 }}>
              Register your first vehicle to get your Secure ROKNE Tag and activate the Privacy Shield.
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setLocation('/register-vehicle')}
              style={{
                padding: '13px 32px', borderRadius: 12,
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
        )}

        {/* Vehicle list */}
        {!isLoading && vehicles.length > 0 && (
          <div style={{ overflowY: 'auto' }}>
            <AnimatePresence>
              {vehicles.map((v, i) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
                  transition={{ delay: i * 0.05 }}
                >
                  <SwipeableVehicleCard
                    vehicle={v}
                    onQR={() => setQrVehicle(v)}
                    onDelete={() => handleDelete(v.id)}
                    deleting={deletingId === v.id}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

      </div>

      {/* QR Modal */}
      <AnimatePresence>
        {qrVehicle && (
          <VehicleQRModal vehicle={qrVehicle} onClose={() => setQrVehicle(null)} />
        )}
      </AnimatePresence>

    </div>
  );
}
