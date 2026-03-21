import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import { useGetUserVehicles } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Car, Plus, Trash2, QrCode, Download, X } from 'lucide-react';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';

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
  borderRadius: 16,
  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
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

/* ─── Print-ready QR download canvas ──────────────────────────────────────── */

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

/* ─── QR Modal ─────────────────────────────────────────────────────────────── */

function VehicleQRModal({ vehicle, onClose }: { vehicle: VehicleRow; onClose: () => void }) {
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
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(15,23,42,0.6)',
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
          background: '#FFFFFF',
          border: `1px solid ${BORDER}`,
          borderRadius: '24px 24px 0 0',
          padding: '28px 24px 32px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.12)',
        }}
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

        <p style={{ ...BODY, fontSize: 10, color: '#94A3B8', marginBottom: 18, wordBreak: 'break-all', textAlign: 'center' }}>
          {tagUrl.replace('https://', '')}
        </p>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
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

/* ─── Vehicle Detail Sheet ─────────────────────────────────────────────────── */

function VehicleDetailSheet({
  vehicle,
  onClose,
  onQR,
  onDelete,
  deleting,
}: {
  vehicle: VehicleRow;
  onClose: () => void;
  onQR: () => void;
  onDelete: () => Promise<void>;
  deleting: boolean;
}) {
  const handleDelete = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this vehicle tag? This action cannot be undone.'
    );
    if (!confirmed) return;
    await onDelete();
    onClose();
  };

  const stats: { label: string; value: string }[] = [
    { label: 'Model', value: `${vehicle.make} ${vehicle.model}` },
    { label: 'Type', value: 'Personal Vehicle' },
    { label: 'Plate', value: vehicle.plateNumber },
    ...(vehicle.color ? [{ label: 'Color', value: vehicle.color }] : []),
    ...(vehicle.year  ? [{ label: 'Year',  value: String(vehicle.year) }] : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(15,23,42,0.55)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 340 }}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 420,
          background: '#FFFFFF',
          borderRadius: '24px 24px 0 0',
          padding: '0 0 32px',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.14)',
          overflow: 'hidden',
        }}
      >
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 0' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: '#E2E8F0' }} />
        </div>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 22px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Car size={20} color={INDIGO} />
            </div>
            <div>
              <p style={{ ...HEADING, fontSize: 16, fontWeight: 800, color: TEXT, margin: 0, letterSpacing: '0.06em' }}>{vehicle.plateNumber}</p>
              {vehicle.serialId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: INDIGO }} />
                  <span style={{ ...HEADING, fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', color: INDIGO }}>{vehicle.serialId}</span>
                </div>
              )}
            </div>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', background: '#F1F5F9', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <X size={15} color={MUTED} />
          </button>
        </div>

        {/* Vehicle stats */}
        <div style={{ padding: '0 22px' }}>
          <div style={{ background: '#F8FAFC', border: `1px solid ${BORDER}`, borderRadius: 14, overflow: 'hidden' }}>
            {stats.map((s, i) => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 16px', borderBottom: i < stats.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                <span style={{ ...BODY, fontSize: 12, color: MUTED, fontWeight: 500 }}>{s.label}</span>
                <span style={{ ...BODY, fontSize: 13, color: TEXT, fontWeight: 600 }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div style={{ margin: '18px 22px 0', height: 1, background: BORDER }} />

        {/* Actions */}
        <div style={{ padding: '16px 22px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onQR}
            style={{
              width: '100%', padding: '14px 0', borderRadius: 12,
              background: INDIGO, border: 'none',
              color: '#FFFFFF',
              ...HEADING, fontSize: 13, fontWeight: 700, letterSpacing: '0.06em',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(79,70,229,0.22)',
            }}
          >
            <QrCode size={15} />
            View or Print QR Tag
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleDelete}
            disabled={deleting}
            style={{
              width: '100%', padding: '12px 0', borderRadius: 12,
              background: 'transparent',
              border: '1px solid rgba(239,68,68,0.2)',
              color: deleting ? '#FCA5A5' : '#EF4444',
              ...BODY, fontSize: 13, fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              cursor: deleting ? 'default' : 'pointer',
              transition: 'background 0.15s ease, color 0.15s ease',
            }}
            onMouseEnter={e => { if (!deleting) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.05)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
          >
            <Trash2 size={14} />
            {deleting ? 'Deleting…' : 'Delete Tag'}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Simple Vehicle Card (tap to open details) ─────────────────────────────── */

function VehicleCard({ vehicle, onTap }: { vehicle: VehicleRow; onTap: () => void }) {
  return (
    <motion.div
      whileTap={{ scale: 0.985 }}
      onClick={onTap}
      style={{ ...CARD, padding: '16px 18px', marginBottom: 12, cursor: 'pointer' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 46, height: 46, borderRadius: 13, flexShrink: 0,
          background: 'rgba(79,70,229,0.07)',
          border: '1px solid rgba(79,70,229,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Car size={20} color={INDIGO} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {vehicle.serialId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: INDIGO, flexShrink: 0 }} />
              <span style={{ ...HEADING, fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', color: INDIGO }}>
                {vehicle.serialId}
              </span>
            </div>
          )}
          <p style={{ ...HEADING, fontSize: 16, fontWeight: 800, color: TEXT, margin: 0, letterSpacing: '0.06em' }}>
            {vehicle.plateNumber}
          </p>
          <p style={{ ...BODY, fontSize: 12, color: MUTED, margin: '2px 0 0' }}>
            {vehicle.make} {vehicle.model}
            {vehicle.color ? ` · ${vehicle.color}` : ''}
            {vehicle.year  ? ` · ${vehicle.year}`  : ''}
          </p>
        </div>

        <div style={{
          width: 28, height: 28, borderRadius: 8,
          background: '#F1F5F9',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <QrCode size={13} color={MUTED} />
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Main Vehicles Page ─────────────────────────────────────────────────── */

export function Vehicles() {
  const { userId } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [detailVehicle, setDetailVehicle] = useState<VehicleRow | null>(null);
  const [qrVehicle, setQrVehicle]         = useState<VehicleRow | null>(null);
  const [deletingId, setDeletingId]       = useState<string | null>(null);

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
          <p style={{ ...HEADING, fontSize: 15, fontWeight: 800, letterSpacing: '0.18em', color: TEXT, margin: 0 }}>ROKNE</p>
          <p style={{ ...BODY, fontSize: 13, fontWeight: 600, color: MUTED, margin: 0 }}>My Garage</p>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => setLocation('/register-vehicle')}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '7px 14px', borderRadius: 10,
              background: INDIGO, border: 'none',
              color: '#FFFFFF',
              ...BODY, fontSize: 13, fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={13} /> Add
          </motion.button>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 20px' }}>

        {isLoading && (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', border: `2px solid rgba(79,70,229,0.15)`, borderTopColor: INDIGO, animation: 'spin 0.8s linear infinite' }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {!isLoading && vehicles.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ background: '#FFFFFF', border: `1px solid ${BORDER}`, borderRadius: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', padding: '40px 24px', textAlign: 'center' }}
          >
            <Car size={38} color="rgba(79,70,229,0.2)" style={{ marginBottom: 16 }} />
            <p style={{ ...HEADING, fontSize: 17, fontWeight: 700, color: TEXT, marginBottom: 8 }}>No vehicles yet</p>
            <p style={{ ...BODY, fontSize: 14, color: MUTED, marginBottom: 28, lineHeight: 1.6 }}>
              Register your first vehicle to get your secure ROKNE tag and activate the privacy shield.
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setLocation('/register-vehicle')}
              style={{ padding: '13px 32px', borderRadius: 12, background: INDIGO, border: 'none', color: '#FFFFFF', ...BODY, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Register First Vehicle
            </motion.button>
          </motion.div>
        )}

        {!isLoading && vehicles.length > 0 && (
          <AnimatePresence>
            {vehicles.map((v, i) => (
              <motion.div
                key={v.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
                transition={{ delay: i * 0.05 }}
              >
                <VehicleCard vehicle={v} onTap={() => setDetailVehicle(v)} />
              </motion.div>
            ))}
          </AnimatePresence>
        )}

      </div>

      {/* Vehicle Detail Sheet */}
      <AnimatePresence>
        {detailVehicle && !qrVehicle && (
          <VehicleDetailSheet
            vehicle={detailVehicle}
            onClose={() => setDetailVehicle(null)}
            onQR={() => setQrVehicle(detailVehicle)}
            onDelete={() => handleDelete(detailVehicle.id)}
            deleting={deletingId === detailVehicle.id}
          />
        )}
      </AnimatePresence>

      {/* QR Modal (above detail sheet) */}
      <AnimatePresence>
        {qrVehicle && (
          <VehicleQRModal
            vehicle={qrVehicle}
            onClose={() => setQrVehicle(null)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
