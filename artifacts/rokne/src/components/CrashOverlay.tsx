import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, ShieldCheck, PhoneCall, CheckCircle2, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SimulatedLog {
  type: string;
  to: string;
  message: string;
}

interface CrashOverlayProps {
  triggered: boolean;
  userId: string | null;
  crashSecret: string | null;
  lastKnownPosition: { lat: number; lon: number } | null;
  onDismiss: () => void;
}

const COUNTDOWN_SECONDS = 20;
const HOLD_DURATION_MS = 1500;

/* ─────────────────────────────────────────────────────────────────────────
   Pre-warm the AudioContext on the first user gesture (avoids autoplay block).
   Call this from Settings when Kinetic Guardian is toggled on.
───────────────────────────────────────────────────────────────────────── */
let _prewarmCtx: AudioContext | null = null;

export function prewarmAudioContext() {
  try {
    if (!_prewarmCtx || _prewarmCtx.state === 'closed') {
      _prewarmCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    _prewarmCtx.suspend().catch(() => {});
  } catch {}
}

export function CrashOverlay({ triggered, userId, crashSecret, lastKnownPosition, onDismiss }: CrashOverlayProps) {
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [alertSent, setAlertSent] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);
  const [simulated, setSimulated] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const { toast } = useToast();

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const hasSentAlert = useRef(false);
  const positionRef = useRef(lastKnownPosition);
  const userIdRef = useRef(userId);
  const crashSecretRef = useRef(crashSecret);

  /* ─── Audio refs ─── */
  const audioCtxRef     = useRef<AudioContext | null>(null);
  const oscillatorRef   = useRef<OscillatorNode | null>(null);   // main sawtooth
  const lfoRef          = useRef<OscillatorNode | null>(null);   // sine LFO
  const masterGainRef   = useRef<GainNode | null>(null);
  const modGainRef      = useRef<GainNode | null>(null);
  const vibIntervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { positionRef.current = lastKnownPosition; }, [lastKnownPosition]);
  useEffect(() => { userIdRef.current = userId; }, [userId]);
  useEffect(() => { crashSecretRef.current = crashSecret; }, [crashSecret]);

  /* ─────────────────────────────────────────────────────────────────────
     ALARM: start  — LFO-modulated sawtooth "tsunami / air-raid" siren
  ───────────────────────────────────────────────────────────────────── */
  const startAlarm = useCallback(() => {
    try {
      /* Re-use pre-warmed context if available, otherwise create fresh */
      const ctx: AudioContext = (_prewarmCtx && _prewarmCtx.state !== 'closed')
        ? _prewarmCtx
        : new (window.AudioContext || (window as any).webkitAudioContext)();
      _prewarmCtx = null;

      ctx.resume().then(() => {
        audioCtxRef.current = ctx;

        /* ── Main oscillator: harsh sawtooth centred at 550 Hz ── */
        const mainOsc = ctx.createOscillator();
        mainOsc.type = 'sawtooth';
        mainOsc.frequency.value = 550;

        /* ── LFO: slow sine sweep — one full cycle ≈ 6.5 s ── */
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.15;   // ~6.5 s per sweep

        /* ── Modulation depth: ±250 Hz → sweeps 300 Hz–800 Hz ── */
        const modGain = ctx.createGain();
        modGain.gain.value = 250;

        /* ── Master volume ── */
        const masterGain = ctx.createGain();
        masterGain.gain.value = 0.7;

        /* ── Routing: LFO → modGain → mainOsc.frequency ── */
        lfo.connect(modGain);
        modGain.connect(mainOsc.frequency);

        /* ── Routing: mainOsc → masterGain → speakers ── */
        mainOsc.connect(masterGain);
        masterGain.connect(ctx.destination);

        /* Start both oscillators immediately — they run indefinitely */
        lfo.start();
        mainOsc.start();

        oscillatorRef.current = mainOsc;
        lfoRef.current        = lfo;
        masterGainRef.current = masterGain;
        modGainRef.current    = modGain;
      }).catch(() => {});
    } catch (e) {
      console.warn('[ROKNE] Audio alarm init failed:', e);
    }

    /* ─── Haptic: heavy long pulses matching siren cadence ─── */
    const HAPTIC_PATTERN = [1000, 500, 1000, 500, 1000] as number[];
    if ('vibrate' in navigator) {
      navigator.vibrate(HAPTIC_PATTERN);
      /* Repeat every ~4 s so it keeps going for the full 20-second countdown */
      vibIntervalRef.current = setInterval(() => {
        if ('vibrate' in navigator) navigator.vibrate(HAPTIC_PATTERN);
      }, 4000);
    }
  }, []);

  /* ─────────────────────────────────────────────────────────────────────
     ALARM: stop — instantly kills all oscillators and vibration
  ───────────────────────────────────────────────────────────────────── */
  const stopAlarm = useCallback(() => {
    /* Stop main oscillator */
    if (oscillatorRef.current) {
      try { oscillatorRef.current.stop(); oscillatorRef.current.disconnect(); } catch {}
      oscillatorRef.current = null;
    }
    /* Stop LFO */
    if (lfoRef.current) {
      try { lfoRef.current.stop(); lfoRef.current.disconnect(); } catch {}
      lfoRef.current = null;
    }
    /* Disconnect gain nodes */
    if (modGainRef.current) {
      try { modGainRef.current.disconnect(); } catch {}
      modGainRef.current = null;
    }
    if (masterGainRef.current) {
      try { masterGainRef.current.disconnect(); } catch {}
      masterGainRef.current = null;
    }
    /* Close audio context */
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch {}
      audioCtxRef.current = null;
    }
    /* Cancel all vibration */
    if ('vibrate' in navigator) navigator.vibrate(0);
    if (vibIntervalRef.current) {
      clearInterval(vibIntervalRef.current);
      vibIntervalRef.current = null;
    }
  }, []);

  /* ─── Alert sender ─── */
  const sendAlert = useCallback(async () => {
    if (hasSentAlert.current || !userIdRef.current) return;
    hasSentAlert.current = true;
    stopAlarm();

    try {
      const body: Record<string, unknown> = { userId: userIdRef.current };
      const pos = positionRef.current;
      if (pos) { body.lat = pos.lat; body.lon = pos.lon; }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (crashSecretRef.current) headers['X-Crash-Secret'] = crashSecretRef.current;

      const res = await fetch('/api/crash-alert', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setAlertSent(true);
        setSimulated(!!data.simulated);
        if (data.simulated && Array.isArray(data.logs)) {
          data.logs.forEach((log: SimulatedLog) => {
            toast({
              title: `[DEV] Simulated ${log.type.toUpperCase()} dispatched`,
              description: `To ${log.to}: ${log.message.substring(0, 80)}${log.message.length > 80 ? '…' : ''}`,
            });
          });
        }
      } else {
        setAlertError(data?.message || 'Failed to send alert');
      }
    } catch {
      setAlertError('Network error — alert could not be sent');
    }
  }, [toast, stopAlarm]);

  /* ─── Triggered lifecycle ─── */
  useEffect(() => {
    if (!triggered) {
      stopAlarm();
      setCountdown(COUNTDOWN_SECONDS);
      setAlertSent(false);
      setAlertError(null);
      setHoldProgress(0);
      setHolding(false);
      setSimulated(false);
      hasSentAlert.current = false;
      if (countdownRef.current) clearInterval(countdownRef.current);
      return;
    }

    /* Start audio + haptics immediately */
    startAlarm();

    /* Start countdown */
    const id = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          sendAlert();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    countdownRef.current = id;

    return () => {
      clearInterval(id);
      stopAlarm();
    };
  }, [triggered, sendAlert, startAlarm, stopAlarm]);

  /* ─── Hold-to-cancel ─── */
  const startHold = useCallback(() => {
    if (alertSent) return;
    setHolding(true);
    holdStartRef.current = Date.now();

    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - (holdStartRef.current ?? Date.now());
      const progress = Math.min(elapsed / HOLD_DURATION_MS, 1);
      setHoldProgress(progress);

      if (progress >= 1) {
        clearInterval(holdTimerRef.current!);
        if (countdownRef.current) clearInterval(countdownRef.current);
        stopAlarm();         /* ← Kill sound & vibration immediately */
        setHolding(false);
        setHoldProgress(0);
        onDismiss();
      }
    }, 16);
  }, [alertSent, onDismiss, stopAlarm]);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    setHolding(false);
    setHoldProgress(0);
  }, []);

  return (
    <AnimatePresence>
      {triggered && (
        <motion.div
          key="crash-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.92)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
        >
          {/* Slow red ambient pulse on the backdrop */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            animate={{ opacity: [0.4, 0.9, 0.4] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(239,68,68,0.12) 0%, transparent 70%)' }}
          />

          {/* Modal card */}
          <motion.div
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-sm flex flex-col items-center gap-6 p-8"
            style={{
              background: 'rgba(15,23,42,0.97)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              borderRadius: 32,
              border: '1px solid rgba(239,68,68,0.18)',
              boxShadow: '0 0 40px rgba(239,68,68,0.2), 0 40px 80px rgba(0,0,0,0.7)',
            }}
          >
            {/* Icon */}
            <motion.div
              animate={{ scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1.5px solid rgba(239,68,68,0.3)' }}
            >
              <ShieldAlert className="w-9 h-9 text-red-400" />
            </motion.div>

            {/* Title & subtitle */}
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">
                Possible Crash Detected
              </h1>
              <p className="text-slate-400 text-sm leading-relaxed">
                It looks like you've been in a collision.
              </p>
            </div>

            {/* Countdown / status */}
            {alertSent ? (
              <div className="w-full space-y-3">
                {simulated ? (
                  <div className="rounded-2xl p-4 text-center space-y-1"
                    style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
                    <div className="flex items-center justify-center gap-2 text-emerald-400 font-semibold text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>[DEV] Simulated Alerts Dispatched</span>
                    </div>
                    <p className="text-slate-500 text-xs">Check System Logs on Dashboard for details.</p>
                  </div>
                ) : (
                  <div className="rounded-2xl p-4 text-center space-y-2"
                    style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
                    <div className="flex items-center justify-center gap-2 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Emergency contacts notified</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Responsiveness call initiated</span>
                    </div>
                  </div>
                )}
              </div>
            ) : alertError ? (
              <div className="w-full rounded-2xl p-4 text-center"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <p className="text-red-400 text-sm">{alertError}</p>
              </div>
            ) : (
              <div className="w-full space-y-4">
                {/* Timer */}
                <div className="text-center space-y-1">
                  <p className="text-slate-400 text-sm">Notifying emergency contacts in</p>
                  <motion.div
                    key={countdown}
                    initial={{ scale: 1.15 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="text-7xl font-black text-white tabular-nums leading-none"
                  >
                    {countdown}
                  </motion.div>
                  {/* Countdown drain bar */}
                  <div className="w-full h-0.5 bg-white/8 rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full bg-red-500/60 transition-all duration-1000 linear"
                      style={{ width: `${(countdown / COUNTDOWN_SECONDS) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Live status lines */}
                <div className="w-full space-y-2">
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                    style={{ background: 'rgba(20,184,166,0.08)' }}>
                    <motion.div
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 1.4, repeat: Infinity }}
                      className="w-1.5 h-1.5 rounded-full bg-teal-400 flex-shrink-0"
                    />
                    <MapPin className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
                    <span className="text-teal-300 text-xs">Acquiring precise GPS location…</span>
                  </div>
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                    style={{ background: 'rgba(100,116,139,0.08)' }}>
                    <motion.div
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 1.8, repeat: Infinity, delay: 0.5 }}
                      className="w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0"
                    />
                    <PhoneCall className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="text-slate-400 text-xs">Preparing to notify your contacts…</span>
                  </div>
                </div>
              </div>
            )}

            {/* ── Premium Safety Dial ── */}
            {!alertSent && (
              <div className="flex flex-col items-center gap-3 mt-2">
                {/* Dial container — SVG ring + button layered */}
                <div
                  className="relative select-none touch-none"
                  style={{ width: 140, height: 140 }}
                  onPointerDown={startHold}
                  onPointerUp={cancelHold}
                  onPointerLeave={cancelHold}
                  onPointerCancel={cancelHold}
                >
                  {/* SVG progress arc — sits on top of button as a ring */}
                  <svg
                    className="absolute inset-0 -rotate-90 pointer-events-none"
                    width="140" height="140"
                  >
                    {/* Track */}
                    <circle
                      cx="70" cy="70" r="66"
                      fill="none"
                      stroke="rgba(16,185,129,0.15)"
                      strokeWidth="4"
                    />
                    {/* Progress arc */}
                    <circle
                      cx="70" cy="70" r="66"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 66}`}
                      strokeDashoffset={`${2 * Math.PI * 66 * (1 - holdProgress)}`}
                      style={{ transition: 'stroke-dashoffset 16ms linear' }}
                    />
                  </svg>

                  {/* The dial button */}
                  <div
                    className="absolute inset-0 rounded-full flex flex-col items-center justify-center gap-1 cursor-pointer"
                    style={{
                      background: '#0f172a',
                      border: `4px solid ${holding ? 'rgba(52,211,153,0.9)' : 'rgba(16,185,129,0.3)'}`,
                      boxShadow: holding
                        ? '0 0 30px rgba(16,185,129,0.4)'
                        : '0 0 30px rgba(16,185,129,0.15)',
                      transform: holding ? 'scale(0.95)' : 'scale(1)',
                      transition: 'border-color 0.15s ease, box-shadow 0.15s ease, transform 0.1s ease',
                    }}
                  >
                    <ShieldCheck
                      style={{
                        width: 28, height: 28,
                        color: holding ? '#34d399' : '#10b981',
                        transition: 'color 0.15s ease',
                      }}
                    />
                    <span style={{
                      fontFamily: 'Montserrat, sans-serif',
                      fontWeight: 700, fontSize: 16, letterSpacing: '0.18em',
                      color: '#ffffff',
                      lineHeight: 1,
                    }}>
                      HALT
                    </span>
                    <span style={{
                      fontFamily: 'Inter, sans-serif',
                      fontWeight: 600, fontSize: 9, letterSpacing: '0.18em',
                      textTransform: 'uppercase',
                      color: holding ? '#34d399' : '#10b981',
                      transition: 'color 0.15s ease',
                    }}>
                      I AM SAFE
                    </span>
                  </div>
                </div>

                <p className="text-slate-500 text-xs text-center">
                  Hold for 1.5 seconds to cancel alert
                </p>
              </div>
            )}

            {/* Post-alert dismiss */}
            {alertSent && (
              <button
                onClick={onDismiss}
                className="w-full py-3 rounded-2xl text-sm font-semibold text-slate-400 hover:text-white transition-colors"
                style={{ border: '1px solid rgba(255,255,255,0.08)' }}
              >
                Dismiss
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
