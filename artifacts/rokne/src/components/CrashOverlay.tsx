import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, PhoneCall, Shield, CheckCircle2 } from 'lucide-react';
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
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const vibIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { positionRef.current = lastKnownPosition; }, [lastKnownPosition]);
  useEffect(() => { userIdRef.current = userId; }, [userId]);
  useEffect(() => { crashSecretRef.current = crashSecret; }, [crashSecret]);

  /* ─────────────────────────────────────────────────────────────────────
     ALARM: start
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

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.connect(gain);
        gain.connect(ctx.destination);

        const t0 = ctx.currentTime;
        const STEP = 0.3;           // 300 ms per tone
        const ATTACK = 0.018;       // 18 ms attack
        const HOLD_FRAC = 0.68;     // hold at peak for 68% of the step
        const RELEASE_FRAC = 0.88;  // begin release at 88%
        const PEAK_GAIN = 0.42;
        const STEPS = Math.ceil(26 / STEP); // cover the full countdown + buffer

        for (let i = 0; i < STEPS; i++) {
          const t = t0 + i * STEP;
          /* Alternate between 880 Hz and 1100 Hz for the "ROKNE Pulse" */
          const freq = i % 2 === 0 ? 880 : 1100;

          osc.frequency.setValueAtTime(freq, t);

          /* Envelope: sharp attack → hold → fast release */
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(PEAK_GAIN, t + ATTACK);
          gain.gain.setValueAtTime(PEAK_GAIN, t + STEP * HOLD_FRAC);
          gain.gain.linearRampToValueAtTime(0.001, t + STEP * RELEASE_FRAC);
        }

        osc.start(t0);
        osc.stop(t0 + 26);
        oscillatorRef.current = osc;
      }).catch(() => {});
    } catch (e) {
      console.warn('[ROKNE] Audio alarm init failed:', e);
    }

    /* ─── Haptic vibration — 300 ms on / 150 ms off, repeat for 22 s ─── */
    if ('vibrate' in navigator) {
      /* Initial burst to get the user's attention */
      const pattern: number[] = [];
      for (let i = 0; i < 36; i++) pattern.push(400, 200);
      navigator.vibrate(pattern);

      /* Fallback repeating call every 8 s in case the browser truncates long patterns */
      vibIntervalRef.current = setInterval(() => {
        if ('vibrate' in navigator) navigator.vibrate([400, 200, 400, 200, 400, 200, 400, 200]);
      }, 8000);
    }
  }, []);

  /* ─────────────────────────────────────────────────────────────────────
     ALARM: stop — call this on dismiss OR successful cancel-hold
  ───────────────────────────────────────────────────────────────────── */
  const stopAlarm = useCallback(() => {
    /* Stop oscillator */
    if (oscillatorRef.current) {
      try { oscillatorRef.current.stop(); } catch {}
      oscillatorRef.current = null;
    }
    /* Close audio context */
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch {}
      audioCtxRef.current = null;
    }
    /* Stop vibration */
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

  const circumference = 2 * Math.PI * 46;

  return (
    <AnimatePresence>
      {triggered && (
        <motion.div
          key="crash-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.93)' }}
        >
          <motion.div
            className="absolute inset-0 pointer-events-none"
            animate={{
              boxShadow: [
                'inset 0 0 0 3px rgba(249,115,22,0.3), 0 0 60px rgba(249,115,22,0.1)',
                'inset 0 0 0 6px rgba(249,115,22,0.9), 0 0 140px rgba(249,115,22,0.4)',
                'inset 0 0 0 3px rgba(249,115,22,0.3), 0 0 60px rgba(249,115,22,0.1)',
              ],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div
            className="relative w-full max-w-lg mx-4 rounded-3xl p-8 flex flex-col items-center gap-6"
            style={{
              background: 'rgba(10,18,34,0.9)',
              backdropFilter: 'blur(30px)',
              WebkitBackdropFilter: 'blur(30px)',
              border: '0.5px solid rgba(249,115,22,0.25)',
              boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
            }}
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.35)' }}
            >
              <AlertTriangle className="w-10 h-10 text-orange-400" />
            </motion.div>

            <div className="text-center">
              <div className="text-orange-400 text-xs font-black tracking-[0.4em] uppercase mb-2">
                Kinetic Guardian
              </div>
              <h1 className="text-4xl font-black text-white tracking-tight mb-3">Impact Detected</h1>

              {alertSent ? (
                <div className="space-y-2">
                  {simulated ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>[DEV] Simulated Alerts Dispatched</span>
                      </div>
                      <p className="text-slate-400 text-xs">Check System Logs on Dashboard for details.</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-emerald-400 font-semibold">Emergency contacts notified.</p>
                      <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
                        <PhoneCall className="w-4 h-4" />
                        <span>Responsiveness call initiated</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : alertError ? (
                <p className="text-red-400 text-sm px-4">{alertError}</p>
              ) : (
                <p className="text-slate-300 text-base leading-relaxed">
                  Notifying Emergency Contacts in{' '}
                  <motion.span
                    key={countdown}
                    initial={{ scale: 1.3, color: '#f97316' }}
                    animate={{ scale: 1, color: '#f97316' }}
                    className="font-black text-2xl tabular-nums inline-block"
                  >
                    {countdown}
                  </motion.span>{' '}
                  seconds
                </p>
              )}
            </div>

            {!alertSent && !alertError && (
              <div className="w-full h-1 bg-white/8 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-1000 linear"
                  style={{ width: `${(countdown / COUNTDOWN_SECONDS) * 100}%` }}
                />
              </div>
            )}

            {!alertSent && (
              <div className="flex flex-col items-center gap-3">
                <div className="relative w-[100px] h-[100px]">
                  <svg className="absolute inset-0 -rotate-90" width="100" height="100" style={{ pointerEvents: 'none' }}>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
                    <circle
                      cx="50" cy="50" r="46" fill="none" stroke="#22c55e" strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - holdProgress)}
                      style={{ transition: 'stroke-dashoffset 16ms linear' }}
                    />
                  </svg>
                  <button
                    onPointerDown={startHold}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onPointerCancel={cancelHold}
                    className="absolute inset-0 rounded-full font-black uppercase select-none touch-none cursor-pointer flex flex-col items-center justify-center gap-1 transition-all"
                    style={{
                      background: holding ? 'rgba(34,197,94,0.18)' : 'rgba(34,197,94,0.08)',
                      border: '1px solid rgba(34,197,94,0.4)',
                      color: '#22c55e',
                    }}
                  >
                    <Shield className="w-5 h-5" />
                    <span style={{ fontSize: '9px', letterSpacing: '0.1em' }}>HALT</span>
                    <span style={{ fontSize: '7.5px', opacity: 0.6, letterSpacing: '0.05em' }}>I AM SAFE</span>
                  </button>
                </div>
                <p className="text-slate-600 text-xs text-center max-w-[180px]">Hold 1.5 seconds to cancel</p>
              </div>
            )}

            {alertSent && (
              <button
                onClick={onDismiss}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white/60 hover:text-white border border-white/10 hover:border-white/20 transition-colors"
              >
                Dismiss
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
