import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';

const INDIGO = '#4F46E5';
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BG = '#F8FAFC';

/* ─── Illustrations ───────────────────────────────────────────────────────── */

function SlideOneIllustration() {
  return (
    <svg width="220" height="220" viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Outer glow */}
      <circle cx="110" cy="110" r="106" fill="rgba(79,70,229,0.04)" />
      <circle cx="110" cy="110" r="88" fill="rgba(79,70,229,0.07)" />

      {/* Shield body */}
      <path
        d="M110 24 L170 48 L170 112 C170 146 143 172 110 184 C77 172 50 146 50 112 L50 48 Z"
        fill="white"
        stroke="rgba(79,70,229,0.2)"
        strokeWidth="1.5"
      />
      {/* Shield inner fill */}
      <path
        d="M110 36 L162 57 L162 112 C162 140 139 163 110 173 C81 163 58 140 58 112 L58 57 Z"
        fill="rgba(79,70,229,0.06)"
      />

      {/* QR modules — outer frame */}
      <rect x="80" y="85" width="22" height="22" rx="4" fill={INDIGO} />
      <rect x="84" y="89" width="14" height="14" rx="2" fill="white" />
      <rect x="88" y="93" width="6" height="6" rx="1" fill={INDIGO} />

      <rect x="118" y="85" width="22" height="22" rx="4" fill={INDIGO} />
      <rect x="122" y="89" width="14" height="14" rx="2" fill="white" />
      <rect x="126" y="93" width="6" height="6" rx="1" fill={INDIGO} />

      <rect x="80" y="113" width="22" height="22" rx="4" fill={INDIGO} />
      <rect x="84" y="117" width="14" height="14" rx="2" fill="white" />
      <rect x="88" y="121" width="6" height="6" rx="1" fill={INDIGO} />

      {/* QR data modules */}
      <rect x="106" y="85" width="8" height="6" rx="1.5" fill={INDIGO} opacity="0.7" />
      <rect x="106" y="95" width="6" height="8" rx="1.5" fill={INDIGO} opacity="0.5" />
      <rect x="106" y="107" width="8" height="5" rx="1.5" fill={INDIGO} opacity="0.7" />
      <rect x="118" y="107" width="5" height="5" rx="1.5" fill={INDIGO} opacity="0.5" />
      <rect x="127" y="107" width="5" height="5" rx="1.5" fill={INDIGO} opacity="0.7" />
      <rect x="118" y="116" width="5" height="6" rx="1.5" fill={INDIGO} opacity="0.5" />
      <rect x="127" y="113" width="13" height="5" rx="1.5" fill={INDIGO} opacity="0.6" />
      <rect x="127" y="122" width="8" height="5" rx="1.5" fill={INDIGO} opacity="0.7" />

      {/* Shield shine */}
      <path d="M72 60 L76 58 L76 100 Q76 90 72 85 Z" fill="rgba(255,255,255,0.5)" />
    </svg>
  );
}

function SlideTwoIllustration() {
  return (
    <svg width="220" height="220" viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Outer rings — pulse waves */}
      <circle cx="110" cy="120" r="96" stroke="rgba(79,70,229,0.06)" strokeWidth="1.5" />
      <circle cx="110" cy="120" r="76" stroke="rgba(79,70,229,0.1)" strokeWidth="1.5" />
      <circle cx="110" cy="120" r="56" stroke="rgba(79,70,229,0.15)" strokeWidth="1.5" />

      {/* Pulse animation dots */}
      <circle cx="110" cy="120" r="44" fill="rgba(79,70,229,0.07)" />

      {/* Car body */}
      <rect x="62" y="108" width="96" height="34" rx="10" fill="white" stroke="rgba(79,70,229,0.2)" strokeWidth="1.5" />

      {/* Cabin */}
      <path
        d="M80 108 L84 86 Q86 80 92 80 L128 80 Q134 80 136 86 L140 108 Z"
        fill="white"
        stroke="rgba(79,70,229,0.2)"
        strokeWidth="1.5"
      />
      {/* Windscreen */}
      <path d="M88 108 L91 90 Q92 86 96 86 L124 86 Q128 86 129 90 L132 108 Z" fill="rgba(79,70,229,0.08)" />

      {/* Wheels */}
      <circle cx="85" cy="142" r="14" fill="#E2E8F0" />
      <circle cx="85" cy="142" r="8" fill="white" stroke="rgba(79,70,229,0.2)" strokeWidth="1.5" />
      <circle cx="85" cy="142" r="3" fill={INDIGO} />

      <circle cx="135" cy="142" r="14" fill="#E2E8F0" />
      <circle cx="135" cy="142" r="8" fill="white" stroke="rgba(79,70,229,0.2)" strokeWidth="1.5" />
      <circle cx="135" cy="142" r="3" fill={INDIGO} />

      {/* Headlights */}
      <rect x="63" y="114" width="12" height="8" rx="4" fill="rgba(252,211,77,0.7)" />
      <rect x="145" y="114" width="12" height="8" rx="4" fill="rgba(239,68,68,0.5)" />

      {/* Impact indicator */}
      <circle cx="110" cy="120" r="6" fill={INDIGO} />
      <circle cx="110" cy="120" r="3" fill="white" />

      {/* Exclamation badge */}
      <circle cx="162" cy="76" r="14" fill={INDIGO} />
      <text x="162" y="81" textAnchor="middle" fontSize="16" fontWeight="bold" fill="white">!</text>
    </svg>
  );
}

function SlideThreeIllustration() {
  return (
    <svg width="220" height="220" viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Background circles */}
      <circle cx="110" cy="110" r="106" fill="rgba(79,70,229,0.04)" />
      <circle cx="110" cy="110" r="82" fill="rgba(79,70,229,0.07)" />

      {/* Camera frame — corner brackets */}
      {/* Top-left */}
      <path d="M62 80 L62 62 L80 62" stroke={INDIGO} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* Top-right */}
      <path d="M158 80 L158 62 L140 62" stroke={INDIGO} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* Bottom-left */}
      <path d="M62 140 L62 158 L80 158" stroke={INDIGO} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* Bottom-right */}
      <path d="M158 140 L158 158 L140 158" stroke={INDIGO} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

      {/* Scan line */}
      <line x1="66" y1="110" x2="154" y2="110" stroke="rgba(79,70,229,0.35)" strokeWidth="2" strokeDasharray="6 4" />

      {/* QR code in center */}
      <rect x="88" y="88" width="44" height="44" rx="6" fill="white" stroke="rgba(79,70,229,0.15)" strokeWidth="1" />

      <rect x="92" y="92" width="10" height="10" rx="2" fill={INDIGO} />
      <rect x="93" y="93" width="8" height="8" rx="1.5" fill="white" />
      <rect x="95" y="95" width="4" height="4" rx="0.5" fill={INDIGO} />

      <rect x="118" y="92" width="10" height="10" rx="2" fill={INDIGO} />
      <rect x="119" y="93" width="8" height="8" rx="1.5" fill="white" />
      <rect x="121" y="95" width="4" height="4" rx="0.5" fill={INDIGO} />

      <rect x="92" y="118" width="10" height="10" rx="2" fill={INDIGO} />
      <rect x="93" y="119" width="8" height="8" rx="1.5" fill="white" />
      <rect x="95" y="121" width="4" height="4" rx="0.5" fill={INDIGO} />

      <rect x="106" y="92" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.7" />
      <rect x="114" y="92" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.5" />
      <rect x="106" y="100" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.6" />
      <rect x="114" y="100" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.7" />
      <rect x="106" y="108" width="12" height="4" rx="0.5" fill={INDIGO} opacity="0.5" />
      <rect x="106" y="118" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.7" />
      <rect x="114" y="118" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.5" />
      <rect x="106" y="126" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.6" />
      <rect x="114" y="126" width="4" height="4" rx="0.5" fill={INDIGO} opacity="0.7" />

      {/* Scan glow */}
      <rect x="68" y="106" width="84" height="8" rx="4" fill="rgba(79,70,229,0.08)" />

      {/* Checkmark badge */}
      <circle cx="158" cy="68" r="14" fill="#22C55E" />
      <path d="M151 68 L155 72 L165 62" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ─── Slide data ──────────────────────────────────────────────────────────── */
const SLIDES = [
  {
    Illustration: SlideOneIllustration,
    title: 'Your Privacy, Protected.',
    subtitle: 'Receive alerts about your parked car without ever exposing your real phone number or name to strangers.',
    bg: 'rgba(79,70,229,0.03)',
  },
  {
    Illustration: SlideTwoIllustration,
    title: 'Smart Crash Alerts.',
    subtitle: 'Using advanced device sensors, ROKNE detects high-impact events and automatically shares your location with your emergency contacts.',
    bg: 'rgba(79,70,229,0.03)',
  },
  {
    Illustration: SlideThreeIllustration,
    title: 'Look Out for Others.',
    subtitle: 'Use the built-in scanner to securely notify other ROKNE owners if their lights are on, or if they are blocking your exit.',
    bg: 'rgba(79,70,229,0.03)',
  },
];

/* ─── Welcome page ────────────────────────────────────────────────────────── */
export function Welcome() {
  const { userId } = useAuth();
  const [, setLocation] = useLocation();
  const [current, setCurrent] = useState(0);
  const [animDir, setAnimDir] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef(0);

  const markSeen = () => {
    if (userId) localStorage.setItem(`rokne_welcomed_${userId}`, 'true');
  };

  const finish = () => {
    markSeen();
    if (userId) {
      fetch(`/api/users/${userId}/welcome`, { method: 'POST' }).catch(() => {});
    }
    setLocation('/');
  };

  const goTo = (index: number) => {
    if (index === current) return;
    setAnimDir(index > current ? 1 : -1);
    setCurrent(index);
  };

  const next = () => {
    if (current < SLIDES.length - 1) {
      goTo(current + 1);
    } else {
      finish();
    }
  };

  /* ── Drag-to-swipe ── */
  const handleDragStart = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    dragStartX.current = clientX;
  };

  const handleDragEnd = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = 'changedTouches' in e
      ? e.changedTouches[0].clientX
      : (e as React.MouseEvent).clientX;
    const delta = dragStartX.current - clientX;
    const threshold = 60;
    if (delta > threshold && current < SLIDES.length - 1) {
      goTo(current + 1);
    } else if (delta < -threshold && current > 0) {
      goTo(current - 1);
    }
  };

  const slide = SLIDES[current];
  const Illustration = slide.Illustration;
  const isLast = current === SLIDES.length - 1;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const variants: any = {
    enter: (dir: number) => ({
      x: dir >= 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: '0%',
      opacity: 1,
      transition: { type: 'spring', stiffness: 340, damping: 34 },
    },
    exit: (dir: number) => ({
      x: dir >= 0 ? '-100%' : '100%',
      opacity: 0,
      transition: { type: 'spring', stiffness: 340, damping: 34 },
    }),
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: BG,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Top bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 24px 0',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'rgba(79,70,229,0.08)',
              border: '1px solid rgba(79,70,229,0.18)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1 L13 3.5 L13 7.5 C13 10.5 10.3 12.8 7 14 C3.7 12.8 1 10.5 1 7.5 L1 3.5 Z" fill={INDIGO} opacity="0.7" />
            </svg>
          </div>
          <span
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 800,
              fontSize: 14,
              letterSpacing: '0.14em',
              color: TEXT,
            }}
          >
            ROKNE
          </span>
        </div>
        <button
          onClick={finish}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'Inter, sans-serif',
            fontSize: 14,
            fontWeight: 500,
            color: '#94A3B8',
            padding: '4px 8px',
          }}
        >
          Skip
        </button>
      </div>

      {/* Slide area — fills remaining space */}
      <div
        ref={containerRef}
        style={{ flex: 1, position: 'relative', overflow: 'hidden', cursor: 'grab' }}
        onTouchStart={handleDragStart}
        onTouchEnd={handleDragEnd}
        onMouseDown={handleDragStart}
        onMouseUp={handleDragEnd}
      >
        <AnimatePresence custom={animDir} mode="wait">
          <motion.div
            key={current}
            custom={animDir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '32px 40px 24px',
              textAlign: 'center',
            }}
          >
            {/* Illustration bubble */}
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.05, type: 'spring', stiffness: 280, damping: 26 }}
              style={{
                width: 240,
                height: 240,
                borderRadius: '50%',
                background: slide.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 44,
                position: 'relative',
              }}
            >
              {/* Decorative outer ring */}
              <div
                style={{
                  position: 'absolute',
                  inset: -8,
                  borderRadius: '50%',
                  border: '1.5px dashed rgba(79,70,229,0.12)',
                  pointerEvents: 'none',
                }}
              />
              <Illustration />
            </motion.div>

            {/* Text */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.12, type: 'spring', stiffness: 260, damping: 28 }}
            >
              <h1
                style={{
                  fontFamily: 'Montserrat, sans-serif',
                  fontWeight: 800,
                  fontSize: 26,
                  color: TEXT,
                  marginBottom: 16,
                  lineHeight: 1.2,
                }}
              >
                {slide.title}
              </h1>
              <p
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: 16,
                  color: MUTED,
                  lineHeight: 1.7,
                  maxWidth: 320,
                  margin: '0 auto',
                }}
              >
                {slide.subtitle}
              </p>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom controls */}
      <div
        style={{
          flexShrink: 0,
          padding: '0 28px 48px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
        }}
      >
        {/* Pagination dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              style={{
                padding: 0,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <motion.div
                animate={{
                  width: i === current ? 24 : 8,
                  background: i === current ? INDIGO : '#CBD5E1',
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                style={{
                  height: 8,
                  borderRadius: 4,
                }}
              />
            </button>
          ))}
        </div>

        {/* CTA button */}
        <motion.button
          layout
          whileTap={{ scale: 0.97 }}
          onClick={next}
          style={{
            width: '100%',
            maxWidth: 360,
            padding: '18px 0',
            borderRadius: 50,
            border: 'none',
            cursor: 'pointer',
            background: INDIGO,
            color: '#FFFFFF',
            fontFamily: 'Montserrat, sans-serif',
            fontWeight: 700,
            fontSize: 16,
            letterSpacing: '0.06em',
            boxShadow: '0 8px 24px rgba(79,70,229,0.28)',
            transition: 'box-shadow 0.2s ease',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 32px rgba(79,70,229,0.38)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(79,70,229,0.28)'; }}
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={isLast ? 'start' : 'next'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              style={{ display: 'block' }}
            >
              {isLast ? 'Get Started' : 'Next'}
            </motion.span>
          </AnimatePresence>
        </motion.button>

        {/* Slide counter hint */}
        <p
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: 12,
            color: '#CBD5E1',
            margin: 0,
          }}
        >
          {current + 1} of {SLIDES.length}
        </p>
      </div>
    </div>
  );
}
