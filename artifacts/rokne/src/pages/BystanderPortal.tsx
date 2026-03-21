import React, { useState, useRef } from 'react';
import { useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone, MessageSquare, AlertTriangle, Car, Heart,
  Lock, CheckCircle2, Lightbulb, ParkingSquare,
  AppWindow, Send, Loader2, Camera, Navigation,
} from 'lucide-react';

import { useGetBystanderInfo, useBystanderPing, useBystanderEmergency } from '@workspace/api-client-react';
import { PrivacyChat } from '@/components/PrivacyChat';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

type PingEventType = 'message' | 'blocked_exit' | 'lights_on' | 'window_open';

/* ── Quick action card ─────────────────────────────────────────────── */
interface QuickAction {
  id: PingEventType;
  emoji: string;
  label: string;
  message: string;
  icon: React.ElementType;
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: 'lights_on',    emoji: '💡', label: 'Lights are on',   message: 'Your headlights are on.',          icon: Lightbulb },
  { id: 'blocked_exit', emoji: '🚗', label: 'Blocking my car', message: 'You are blocking my vehicle.',     icon: Car },
  { id: 'window_open',  emoji: '🪟', label: 'Window is open',  message: 'A window is left open.',           icon: AppWindow },
  { id: 'message',      emoji: '🅿️', label: 'Parking issue',   message: 'There is a parking issue.',        icon: ParkingSquare },
];

function QuickActionCard({
  action, onTap, disabled,
}: { action: QuickAction; onTap: (id: PingEventType, msg: string) => Promise<void>; disabled: boolean }) {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (sent || loading || disabled) return;
    setLoading(true);
    try {
      await onTap(action.id, action.message);
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.button
      onClick={handle}
      whileTap={{ scale: sent ? 1 : 0.95 }}
      disabled={disabled || loading}
      style={{
        background: sent ? 'rgba(16,185,129,0.06)' : '#FFFFFF',
        border: `1.5px solid ${sent ? 'rgba(16,185,129,0.25)' : '#E2E8F0'}`,
        borderRadius: 16,
        padding: '16px 12px',
        cursor: sent ? 'default' : 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        transition: 'border-color 0.2s, background 0.2s',
        minHeight: 100,
        justifyContent: 'center',
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <motion.div key="check" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.2 }}>
            <CheckCircle2 size={26} color="#10b981" />
          </motion.div>
        ) : loading ? (
          <motion.div key="load" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Loader2 size={22} color="#94A3B8" className="animate-spin" />
          </motion.div>
        ) : (
          <motion.span key="emoji" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ fontSize: 26, lineHeight: 1 }}>
            {action.emoji}
          </motion.span>
        )}
      </AnimatePresence>

      <span style={{
        fontFamily: 'Inter, sans-serif',
        fontWeight: sent ? 600 : 500,
        fontSize: 12,
        color: sent ? '#059669' : '#334155',
        textAlign: 'center',
        lineHeight: 1.3,
      }}>
        {sent ? 'Message Sent!' : action.label}
      </span>
    </motion.button>
  );
}

/* ── Main portal ───────────────────────────────────────────────────── */
export function BystanderPortal() {
  const params = useParams<{ rokneId: string }>();
  const rokneId = params.rokneId ?? '';

  const [view, setView]           = useState<'main' | 'emergency'>('main');
  const [toastMsg, setToastMsg]   = useState<string | null>(null);
  const [chatOpen, setChatOpen]   = useState(false);
  const [customMsg, setCustomMsg] = useState('');
  const [sendingCustom, setSendingCustom] = useState(false);
  const [emergencyData, setEmergencyData] = useState<{
    bloodType?: string | null; allergies?: string | null; criticalInfo?: string | null;
    ownerName?: string; iceContacts?: { name: string; relation: string; phone: string }[];
    simulated?: boolean;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [captureStatus, setCaptureStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');

  const { data: info, isLoading, isError } = useGetBystanderInfo(rokneId);
  const { mutateAsync: ping, isPending: isPinging } = useBystanderPing();
  const { mutateAsync: emergency, isPending: isEmergency } = useBystanderEmergency();

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handlePing = async (eventType: PingEventType, message?: string) => {
    try {
      await ping({ rokneId, data: { eventType, message, bystanderPhone: undefined } });
      showToast('Owner notified securely.');
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 429) {
        showToast('To protect owner privacy, message limits have been reached.');
      } else {
        showToast('Failed to send. Please try again.');
      }
    }
  };

  const handleCustomSend = async () => {
    const text = customMsg.trim();
    if (!text) return;
    setSendingCustom(true);
    try {
      await ping({ rokneId, data: { eventType: 'message', message: text, bystanderPhone: undefined } });
      setCustomMsg('');
      showToast('Message delivered to vehicle owner.');
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      showToast(
        status === 429
          ? 'To protect owner privacy, message limits have been reached.'
          : 'Failed to send. Please try again.'
      );
    } finally {
      setSendingCustom(false);
    }
  };

  const handleCapturePhoto = async (file: File) => {
    setCaptureStatus('uploading');
    try {
      /* Read image as base64 */
      const imageData: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      /* Try to get GPS via browser geolocation */
      let lat: number | undefined, lon: number | undefined, accuracy: number | undefined;
      try {
        const pos = await new Promise<GeolocationPosition>((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000, maximumAge: 10000 })
        );
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
        accuracy = pos.coords.accuracy;
      } catch { /* GPS not available */ }

      /* Compute SHA-256 hash of the base64 image for court admissibility */
      const base64only = imageData.replace(/^data:[^;]+;base64,/, "");
      let sha256Hash: string | undefined;
      try {
        const rawBytes = Uint8Array.from(atob(base64only), c => c.charCodeAt(0));
        const hashBuffer = await crypto.subtle.digest("SHA-256", rawBytes);
        sha256Hash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");
      } catch { /* non-fatal */ }

      /* Build EXIF-like metadata from available data */
      const exifData: Record<string, unknown> = {
        capturedVia: 'ROKNE Bystander Portal',
        deviceMimeType: file.type,
        fileSizeBytes: file.size,
        capturedAt: new Date().toISOString(),
        ...(lat !== undefined && { GPSLatitude: lat, GPSLongitude: lon, GPSAccuracyMeters: accuracy }),
      };

      await fetch(`${BASE}/api/scan-images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rokneId,
          imageData,
          mimeType: file.type || 'image/jpeg',
          exifData,
          lat, lon, accuracy,
          capturedAt: new Date().toISOString(),
          sha256Hash,
        }),
      });

      setCaptureStatus('done');
      showToast('Evidence photo uploaded and archived with location metadata.');
      setTimeout(() => setCaptureStatus('idle'), 4000);
    } catch {
      setCaptureStatus('error');
      showToast('Failed to upload evidence photo. Please try again.');
      setTimeout(() => setCaptureStatus('idle'), 3000);
    }
  };

  const handleEmergency = async () => {
    try {
      const data = await emergency({ rokneId });
      setEmergencyData({
        bloodType: data.bloodType, allergies: data.allergies, criticalInfo: data.criticalInfo,
        ownerName: data.ownerName, iceContacts: data.iceContacts, simulated: data.simulated,
      });
      setView('emergency');
    } catch {
      showToast('Emergency alert failed. Please call 112 / 911 directly.');
    }
  };

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} color="#4F46E5" className="animate-spin" />
      </div>
    );
  }

  /* ── Not found ── */
  if (isError || !info) {
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px', textAlign: 'center' }}>
        <AlertTriangle size={36} color="#F59E0B" style={{ marginBottom: 16 }} />
        <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 20, color: '#0F172A', marginBottom: 8 }}>
          Tag Not Found
        </h1>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748B' }}>
          This ROKNE tag is invalid or has been deactivated.
        </p>
      </div>
    );
  }

  const vehicleLabel = [info.color, info.year, info.make, info.model].filter(Boolean).join(' ');

  /* ── Toast ── */
  const Toast = (
    <AnimatePresence>
      {toastMsg && (
        <motion.div
          initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          style={{
            position: 'fixed', top: 16, left: 16, right: 16, zIndex: 200,
            background: '#0F172A', color: '#F8FAFC', borderRadius: 14,
            padding: '12px 18px', textAlign: 'center',
            fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500,
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          }}
        >
          {toastMsg}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC' }}>
      {Toast}

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '0 16px 100px' }}>

        {/* ── Header ── */}
        <div style={{ paddingTop: 24, paddingBottom: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 22, color: '#0F172A', letterSpacing: '0.08em' }}>
            ROKNE
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Lock size={11} color="#059669" />
            <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 11, color: '#059669', letterSpacing: '0.04em' }}>
              Secure Connection
            </span>
          </div>
        </div>

        <AnimatePresence mode="wait">

          {/* ══════════════════════════════ MAIN VIEW ══════════════════════════════ */}
          {view === 'main' && (
            <motion.div key="main" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>

              {/* Vehicle card */}
              <div style={{
                background: '#FFFFFF', borderRadius: 24,
                padding: '24px 20px', textAlign: 'center', marginTop: 16,
                boxShadow: '0 8px 30px rgba(0,0,0,0.04)',
                border: '1px solid #E2E8F0',
              }}>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94A3B8', marginBottom: 8 }}>
                  You are contacting the owner of:
                </p>
                <p style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 30, color: '#0F172A', letterSpacing: '0.12em', margin: '0 0 8px' }}>
                  {info.plateNumber}
                </p>
                {vehicleLabel && (
                  <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 15, color: '#475569', margin: 0 }}>
                    {vehicleLabel}
                  </p>
                )}
              </div>

              {/* Quick actions */}
              <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 17, color: '#0F172A', marginTop: 28, marginBottom: 12, marginLeft: 2 }}>
                How can we help?
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {QUICK_ACTIONS.map((action) => (
                  <QuickActionCard
                    key={action.id}
                    action={action}
                    onTap={handlePing}
                    disabled={isPinging}
                  />
                ))}
              </div>

              {/* Custom message */}
              <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center' }}>
                <input
                  ref={inputRef}
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleCustomSend(); }}
                  placeholder="Or type a custom message…"
                  style={{
                    flex: 1, height: 48, borderRadius: 14,
                    border: '1.5px solid #E2E8F0', background: '#FFFFFF',
                    padding: '0 16px', fontFamily: 'Inter, sans-serif', fontSize: 14,
                    color: '#0F172A', outline: 'none',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = '#4F46E5'; }}
                  onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = '#E2E8F0'; }}
                />
                <motion.button
                  whileTap={{ scale: 0.93 }}
                  onClick={handleCustomSend}
                  disabled={!customMsg.trim() || sendingCustom}
                  style={{
                    width: 48, height: 48, borderRadius: 14, border: 'none', flexShrink: 0,
                    background: customMsg.trim() ? '#4F46E5' : '#E2E8F0',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: customMsg.trim() ? 'pointer' : 'not-allowed',
                    transition: 'background 0.15s',
                  }}
                >
                  {sendingCustom
                    ? <Loader2 size={18} color="#FFFFFF" className="animate-spin" />
                    : <Send size={18} color={customMsg.trim() ? '#FFFFFF' : '#94A3B8'} />}
                </motion.button>
              </div>

              {/* Privacy Chat link */}
              <button
                onClick={() => setChatOpen(true)}
                style={{
                  width: '100%', marginTop: 10, height: 48, borderRadius: 14,
                  border: '1.5px solid rgba(79,70,229,0.2)', background: 'rgba(79,70,229,0.04)',
                  color: '#4F46E5', fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(79,70,229,0.08)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(79,70,229,0.04)'; }}
              >
                <MessageSquare size={16} /> Open Anonymous Privacy Chat
              </button>

              {/* Hidden camera input */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleCapturePhoto(file);
                  e.target.value = '';
                }}
              />

              {/* Capture Evidence Photo button */}
              <button
                onClick={() => cameraInputRef.current?.click()}
                disabled={captureStatus === 'uploading'}
                style={{
                  width: '100%', marginTop: 10, height: 48, borderRadius: 14,
                  border: `1.5px solid ${captureStatus === 'done' ? 'rgba(16,185,129,0.35)' : captureStatus === 'error' ? 'rgba(239,68,68,0.35)' : 'rgba(51,65,85,0.35)'}`,
                  background: captureStatus === 'done' ? 'rgba(16,185,129,0.06)' : captureStatus === 'error' ? 'rgba(239,68,68,0.06)' : 'rgba(15,23,42,0.04)',
                  color: captureStatus === 'done' ? '#059669' : captureStatus === 'error' ? '#EF4444' : '#475569',
                  fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 13,
                  cursor: captureStatus === 'uploading' ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  transition: 'all 0.2s', opacity: captureStatus === 'uploading' ? 0.7 : 1,
                }}
              >
                {captureStatus === 'uploading'
                  ? <><Loader2 size={15} className="animate-spin" style={{ color: '#94A3B8' }} /> Archiving with GPS…</>
                  : captureStatus === 'done'
                  ? <><CheckCircle2 size={15} /> Evidence Photo Archived</>
                  : captureStatus === 'error'
                  ? <><Camera size={15} /> Upload Failed — Tap to Retry</>
                  : <><Camera size={15} /> Capture Evidence Photo</>}
              </button>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#94A3B8', textAlign: 'center', marginTop: 4 }}>
                Photos are archived with GPS coordinates for court use
              </p>

              {/* Emergency button */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleEmergency}
                disabled={isEmergency}
                style={{
                  width: '100%', marginTop: 24,
                  border: '2px solid #FECACA', borderRadius: 999,
                  paddingTop: 14, paddingBottom: 14, background: 'none',
                  color: '#EF4444', fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 15,
                  cursor: isEmergency ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  transition: 'background 0.15s, border-color 0.15s',
                  opacity: isEmergency ? 0.6 : 1,
                }}
                onMouseEnter={(e) => { if (!isEmergency) { (e.currentTarget as HTMLButtonElement).style.background = '#FEF2F2'; } }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
              >
                {isEmergency
                  ? <><Loader2 size={16} className="animate-spin" /> Alerting contacts…</>
                  : <>🚨 Report Severe Emergency</>}
              </motion.button>

              {/* Privacy footer */}
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#CBD5E1', textAlign: 'center', marginTop: 32, lineHeight: 1.6 }}>
                Your phone number is hidden. This is a secure, anonymous ROKNE connection.
              </p>
            </motion.div>
          )}

          {/* ══════════════════════════════ EMERGENCY VIEW ══════════════════════════════ */}
          {view === 'emergency' && emergencyData && (
            <motion.div key="emergency" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>

              {/* Emergency header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 20 }}>
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  style={{ width: 40, height: 40, borderRadius: '50%', background: '#FEF2F2', border: '1.5px solid #FECACA', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                >
                  <AlertTriangle size={18} color="#EF4444" />
                </motion.div>
                <div>
                  <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#EF4444', textTransform: 'uppercase', marginBottom: 2 }}>
                    Emergency Mode Active
                  </div>
                  <div style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, color: '#0F172A' }}>
                    {emergencyData.ownerName}'s Medical ID
                  </div>
                </div>
              </div>

              {emergencyData.simulated && (
                <div style={{ padding: '10px 14px', borderRadius: 12, background: '#FFFBEB', border: '1px solid #FDE68A', fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#92400E', marginBottom: 16 }}>
                  [DEV MODE] ICE contacts alerted (simulated). Check System Logs in Dashboard.
                </div>
              )}

              {/* Medical card */}
              <div style={{ background: '#FFFFFF', border: '1px solid #FECACA', borderRadius: 20, padding: '20px', marginBottom: 14, boxShadow: '0 4px 20px rgba(239,68,68,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                  <Heart size={16} color="#EF4444" />
                  <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 14, color: '#0F172A' }}>Medical Information</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: emergencyData.criticalInfo ? 10 : 0 }}>
                  <div style={{ padding: '12px', borderRadius: 12, background: '#FEF2F2', border: '1px solid #FECACA', textAlign: 'center' }}>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#F87171', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Blood Type</div>
                    <div style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fontSize: 26, color: '#EF4444' }}>{emergencyData.bloodType || 'N/A'}</div>
                  </div>
                  <div style={{ padding: '12px', borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Allergies</div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 13, color: '#0F172A' }}>{emergencyData.allergies || 'None listed'}</div>
                  </div>
                </div>
                {emergencyData.criticalInfo && (
                  <div style={{ padding: '12px', borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Critical Info</div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#0F172A', lineHeight: 1.6 }}>{emergencyData.criticalInfo}</div>
                  </div>
                )}
              </div>

              {/* ICE contacts */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 20, padding: '20px', marginBottom: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>
                  ICE Contacts — Alerted
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {emergencyData.iceContacts?.map((c, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 14, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div>
                        <div style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14, color: '#0F172A' }}>{c.name}</div>
                        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', marginTop: 2 }}>{c.relation}</div>
                      </div>
                      <a
                        href={`tel:${c.phone}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', borderRadius: 10, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#059669', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 12, textDecoration: 'none' }}
                      >
                        <Phone size={12} /> Call
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Call emergency services */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => { window.location.href = 'tel:112'; }}
                style={{ width: '100%', padding: '16px', borderRadius: 16, border: 'none', background: '#EF4444', color: '#FFFFFF', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <Phone size={18} /> Call Emergency Services (112 / 911)
              </motion.button>

              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#CBD5E1', textAlign: 'center', marginTop: 24, lineHeight: 1.6 }}>
                Your phone number is hidden. This is a secure, anonymous ROKNE connection.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Privacy Chat overlay */}
      <AnimatePresence>
        {chatOpen && (
          <PrivacyChat rokneId={rokneId} role="bystander" onClose={() => setChatOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
