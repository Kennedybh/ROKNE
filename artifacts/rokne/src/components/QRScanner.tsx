import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shield, CheckCircle, Loader2, CameraOff } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerProps {
  onScan: (rokneId: string) => void;
  onClose: () => void;
}

/* ── Suppress html5-qrcode built-in UI (borders, buttons, text) ── */
const SUPPRESS_STYLE = `
  #__rokne_qr_container video {
    position: absolute !important;
    inset: 0 !important;
    width: 100% !important;
    height: 100% !important;
    object-fit: cover !important;
    opacity: 0.85;
  }
  #__rokne_qr_container > div > div { display: none !important; }
  #__rokne_qr_container img { display: none !important; }
  #__rokne_qr_container canvas { display: none !important; }
  #__rokne_qr_container > div { background: transparent !important; border: none !important; }
`;

/* ── Web Audio success beep ── */
function playBeep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.35);
  } catch { /* silence */ }
}

/* ── Corner bracket component ── */
function Corner({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const size = 28;
  const thick = 3;
  const radius = 10;
  const color = '#34d399'; /* emerald-400 */
  const glow = '0 0 12px rgba(52,211,153,0.8)';

  const top    = pos.startsWith('t') ? 0 : undefined;
  const bottom = pos.startsWith('b') ? 0 : undefined;
  const left   = pos.endsWith('l')   ? 0 : undefined;
  const right  = pos.endsWith('r')   ? 0 : undefined;

  const borderTop    = (pos === 'tl' || pos === 'tr') ? `${thick}px solid ${color}` : 'none';
  const borderBottom = (pos === 'bl' || pos === 'br') ? `${thick}px solid ${color}` : 'none';
  const borderLeft   = (pos === 'tl' || pos === 'bl') ? `${thick}px solid ${color}` : 'none';
  const borderRight  = (pos === 'tr' || pos === 'br') ? `${thick}px solid ${color}` : 'none';

  const borderRadius =
    pos === 'tl' ? `${radius}px 0 0 0` :
    pos === 'tr' ? `0 ${radius}px 0 0` :
    pos === 'bl' ? `0 0 0 ${radius}px` :
                   `0 0 ${radius}px 0`;

  return (
    <div style={{
      position: 'absolute',
      top, bottom, left, right,
      width: size, height: size,
      borderTop, borderBottom, borderLeft, borderRight,
      borderRadius,
      boxShadow: glow,
    }} />
  );
}

/* ── Main component ── */
export function QRScanner({ onScan, onClose }: QRScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [state, setState] = useState<'starting' | 'scanning' | 'denied' | 'success' | 'invalid'>('starting');
  const scannedRef = useRef(false);

  /* Inject style override once */
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = SUPPRESS_STYLE;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  /* Camera & scanning */
  useEffect(() => {
    const scanner = new Html5Qrcode('__rokne_qr_container');
    scannerRef.current = scanner;

    const stop = () => scanner.stop().catch(() => {}).finally(() => scanner.clear());

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 12, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (scannedRef.current) return;
          scannedRef.current = true;

          const match = decodedText.match(/\/v\/([0-9a-f-]{36})/i);
          const rokneId = match
            ? match[1]
            : /^[0-9a-f-]{36}$/i.test(decodedText)
              ? decodedText
              : null;

          if (rokneId) {
            stop();
            playBeep();
            setState('success');
            setTimeout(() => onScan(rokneId), 900);
          } else {
            setState('invalid');
            setTimeout(() => {
              scannedRef.current = false;
              setState('scanning');
            }, 2500);
          }
        },
        undefined
      )
      .then(() => setState('scanning'))
      .catch(() => setState('denied'));

    return stop;
  }, []);

  const statusLabel =
    state === 'starting' ? 'Initialising camera…' :
    state === 'denied'   ? 'Camera access denied' :
    state === 'success'  ? 'Tag Verified ✓' :
    state === 'invalid'  ? 'Not a ROKNE tag' :
                           'Scanning tag signature…';

  const statusColor =
    state === 'success' ? '#34d399' :
    state === 'invalid' ? '#f87171' :
    state === 'denied'  ? '#f87171' :
    '#94a3b8';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 300, background: '#000', display: 'flex', flexDirection: 'column' }}
    >

      {/* ── Full-screen camera feed ── */}
      <div id="__rokne_qr_container" style={{ position: 'absolute', inset: 0 }} />

      {/* ── Dark gradient top ── */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '40%', background: 'linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 5 }} />

      {/* ── Dark gradient bottom ── */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 5 }} />

      {/* ── Header ── */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, padding: '48px 24px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 18, color: '#FFFFFF', letterSpacing: '0.22em', marginBottom: 8 }}>
          ROKNE
        </span>
        <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 600, fontSize: 17, color: '#FFFFFF', letterSpacing: '0.08em', marginBottom: 6 }}>
          SCAN ROKNE TAG
        </span>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#CBD5E1' }}>
          Point camera at an official ROKNE QR code.
        </span>

        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: 48, right: 24,
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(255,255,255,0.1)',
            backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} color="#FFFFFF" />
        </button>
      </div>

      {/* ── Viewfinder reticle ── */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>

        {/* Dim sides */}
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)' }} />

        {/* Reticle cutout (transparent center) */}
        <div style={{ position: 'relative', width: 256, height: 256, zIndex: 2 }}>

          {/* Clear the dim for the reticle area */}
          <div style={{ position: 'absolute', inset: 0, background: 'transparent' }} />

          {/* Rounded border */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 24, border: '2px solid rgba(255,255,255,0.3)' }} />

          {/* Corner brackets */}
          <Corner pos="tl" />
          <Corner pos="tr" />
          <Corner pos="bl" />
          <Corner pos="br" />

          {/* Success ring */}
          <AnimatePresence>
            {state === 'success' && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
                style={{ position: 'absolute', inset: 0, borderRadius: 24, border: '2px solid #34d399', boxShadow: '0 0 24px rgba(52,211,153,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <CheckCircle size={64} color="#34d399" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Center pulsing shield (hidden on success/error states) */}
          {(state === 'scanning' || state === 'starting') && (
            <motion.div
              animate={{ opacity: [0.3, 0.55, 0.3], scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Shield size={48} color="rgba(255,255,255,0.45)" />
            </motion.div>
          )}

          {/* Scan line */}
          {state === 'scanning' && (
            <motion.div
              animate={{ top: ['12%', '82%', '12%'] }}
              transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
              style={{ position: 'absolute', left: '8%', right: '8%', height: 1.5, background: 'linear-gradient(90deg, transparent, #34d399, transparent)', boxShadow: '0 0 6px rgba(52,211,153,0.6)' }}
            />
          )}

          {/* Camera denied / invalid overlay inside reticle */}
          <AnimatePresence>
            {(state === 'denied' || state === 'invalid') && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ position: 'absolute', inset: 0, borderRadius: 22, background: 'rgba(0,0,0,0.75)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16, textAlign: 'center', gap: 10 }}
              >
                <CameraOff size={28} color={state === 'denied' ? '#f87171' : '#fbbf24'} />
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: state === 'denied' ? '#f87171' : '#fde68a', lineHeight: 1.55, margin: 0 }}>
                  {state === 'denied'
                    ? 'Camera access is required to scan tags. Please enable it in your browser settings.'
                    : 'Not a valid ROKNE tag. Try another code.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Bottom glassmorphism HUD ── */}
      <div style={{
        position: 'absolute', bottom: 32, left: 16, right: 16, zIndex: 20,
        background: 'rgba(15,23,42,0.8)',
        backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
        border: '1px solid rgba(71,85,105,0.5)',
        borderRadius: 32, padding: '20px 22px',
        color: '#FFFFFF',
      }}>

        {/* Status row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <motion.div
              animate={state === 'scanning' ? { opacity: [0.4, 1, 0.4] } : {}}
              transition={{ repeat: Infinity, duration: 1.8 }}
              style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', flexShrink: 0 }}
            />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#94A3B8', letterSpacing: '0.04em' }}>
              STATUS:{' '}
              <span style={{ color: '#22c55e', fontWeight: 600 }}>ROKNE Network Connected</span>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Shield size={11} color="#64748B" />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#64748B' }}>Connection: Secured</span>
          </div>
        </div>

        {/* Scanning action well */}
        <div style={{
          background: 'rgba(0,0,0,0.4)', borderRadius: 16, padding: '14px 16px',
          marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          border: '1px solid rgba(255,255,255,0.05)',
        }}>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#F8FAFC', fontWeight: 500 }}>
            {statusLabel}
          </span>

          <AnimatePresence mode="wait" initial={false}>
            {state === 'success' ? (
              <motion.div key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                <CheckCircle size={20} color="#34d399" />
              </motion.div>
            ) : state === 'denied' || state === 'invalid' ? (
              <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={12} color="#FFFFFF" />
                </div>
              </motion.div>
            ) : (
              <motion.div key="spin" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2.5px solid rgba(52,211,153,0.25)', borderTopColor: '#34d399' }} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Privacy row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <CameraOff size={13} color="#64748B" />
          </div>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#64748B', lineHeight: 1.4 }}>
            CAMERA PRIVACY: Instant Verification. No Recording.
          </span>
        </div>
      </div>

    </motion.div>
  );
}
