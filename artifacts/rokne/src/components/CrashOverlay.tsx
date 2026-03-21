import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, PhoneCall, Shield } from 'lucide-react';

interface CrashOverlayProps {
  triggered: boolean;
  userId: string | null;
  lastKnownPosition: { lat: number; lon: number } | null;
  onDismiss: () => void;
}

const COUNTDOWN_SECONDS = 20;
const HOLD_DURATION_MS = 1500;

export function CrashOverlay({
  triggered,
  userId,
  lastKnownPosition,
  onDismiss,
}: CrashOverlayProps) {
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [alertSent, setAlertSent] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const hasSentAlert = useRef(false);

  const sendAlert = useCallback(async () => {
    if (hasSentAlert.current || !userId) return;
    hasSentAlert.current = true;

    try {
      const body: Record<string, unknown> = { userId };
      if (lastKnownPosition) {
        body.lat = lastKnownPosition.lat;
        body.lon = lastKnownPosition.lon;
      }

      const res = await fetch('/api/crash-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setAlertSent(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setAlertError(data?.message || 'Failed to send alert');
      }
    } catch (err) {
      setAlertError('Network error — alert could not be sent');
    }
  }, [userId, lastKnownPosition]);

  useEffect(() => {
    if (!triggered) {
      setCountdown(COUNTDOWN_SECONDS);
      setAlertSent(false);
      setAlertError(null);
      setHoldProgress(0);
      setHolding(false);
      hasSentAlert.current = false;
      if (countdownRef.current) clearInterval(countdownRef.current);
      return;
    }

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          sendAlert();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [triggered, sendAlert]);

  const startHold = useCallback(() => {
    if (alertSent) return;
    setHolding(true);
    holdStartRef.current = Date.now();
    let elapsed = 0;

    holdTimerRef.current = setInterval(() => {
      elapsed = Date.now() - (holdStartRef.current ?? Date.now());
      const progress = Math.min(elapsed / HOLD_DURATION_MS, 1);
      setHoldProgress(progress);

      if (progress >= 1) {
        clearInterval(holdTimerRef.current!);
        if (countdownRef.current) clearInterval(countdownRef.current);
        setHolding(false);
        setHoldProgress(0);
        onDismiss();
      }
    }, 16);
  }, [alertSent, onDismiss]);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    setHolding(false);
    setHoldProgress(0);
    holdStartRef.current = null;
  }, []);

  const circumference = 2 * Math.PI * 46;
  const strokeDashoffset = circumference * (1 - holdProgress);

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
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.92)' }}
        >
          {/* Pulsating orange border */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            animate={{
              boxShadow: [
                'inset 0 0 0 4px rgba(249,115,22,0.4), 0 0 60px rgba(249,115,22,0.15)',
                'inset 0 0 0 6px rgba(249,115,22,0.9), 0 0 120px rgba(249,115,22,0.4)',
                'inset 0 0 0 4px rgba(249,115,22,0.4), 0 0 60px rgba(249,115,22,0.15)',
              ],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />

          {/* Frosted glass card */}
          <div
            className="relative w-full max-w-lg mx-4 rounded-3xl p-8 flex flex-col items-center gap-6"
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '0.5px solid rgba(249,115,22,0.3)',
            }}
          >
            {/* Warning icon */}
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.4)' }}
            >
              <AlertTriangle className="w-10 h-10 text-orange-400" />
            </motion.div>

            {/* Title */}
            <div className="text-center">
              <div className="text-orange-400 text-xs font-bold tracking-[0.3em] uppercase mb-2">
                Kinetic Guardian
              </div>
              <h1 className="text-3xl font-black text-white tracking-tight mb-2">
                Impact Detected
              </h1>

              {alertSent ? (
                <div className="space-y-2">
                  <p className="text-emerald-400 font-semibold text-base">
                    Emergency contacts notified.
                  </p>
                  <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
                    <PhoneCall className="w-4 h-4" />
                    <span>Responsiveness call initiated</span>
                  </div>
                </div>
              ) : alertError ? (
                <p className="text-red-400 text-sm">{alertError}</p>
              ) : (
                <p className="text-slate-300 text-base leading-relaxed">
                  Notifying Emergency Contacts in{' '}
                  <span className="text-orange-400 font-black text-2xl tabular-nums">
                    {countdown}
                  </span>{' '}
                  seconds.
                </p>
              )}
            </div>

            {/* Countdown progress bar */}
            {!alertSent && !alertError && (
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-orange-500"
                  style={{
                    width: `${(countdown / COUNTDOWN_SECONDS) * 100}%`,
                    transition: 'width 1s linear',
                  }}
                />
              </div>
            )}

            {/* HALT button */}
            {!alertSent && (
              <div className="relative flex flex-col items-center gap-3 mt-2">
                <div className="relative">
                  {/* SVG circular progress ring */}
                  <svg
                    className="absolute inset-0 -rotate-90"
                    width="100"
                    height="100"
                    style={{ pointerEvents: 'none' }}
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="46"
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="46"
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      style={{ transition: 'stroke-dashoffset 16ms linear' }}
                    />
                  </svg>

                  {/* Button */}
                  <button
                    onPointerDown={startHold}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onPointerCancel={cancelHold}
                    className="w-[100px] h-[100px] rounded-full font-black text-xs tracking-wider uppercase select-none touch-none transition-transform active:scale-95 cursor-pointer"
                    style={{
                      background: holding
                        ? 'rgba(34,197,94,0.15)'
                        : 'rgba(34,197,94,0.08)',
                      border: '1px solid rgba(34,197,94,0.4)',
                      color: '#22c55e',
                      lineHeight: '1.2',
                    }}
                  >
                    <span className="flex flex-col items-center">
                      <Shield className="w-5 h-5 mb-1" />
                      <span style={{ fontSize: '9px' }}>HALT</span>
                      <span style={{ fontSize: '8px', opacity: 0.7 }}>I AM SAFE</span>
                    </span>
                  </button>
                </div>

                <p className="text-slate-500 text-xs text-center max-w-[180px]">
                  Hold for 1.5 seconds to cancel alert
                </p>
              </div>
            )}

            {/* Sent state: close button */}
            {alertSent && (
              <button
                onClick={onDismiss}
                className="px-6 py-2 rounded-xl text-sm font-semibold text-white/70 hover:text-white border border-white/10 hover:border-white/20 transition-colors"
              >
                Close
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
