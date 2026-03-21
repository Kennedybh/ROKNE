import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Network } from 'lucide-react';

const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

/* ── Confetti piece ────────────────────────────────────────────────────────── */
type Shape = 'square' | 'circle' | 'diamond' | 'line';

interface ConfettiPiece {
  id: number;
  x: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  shape: Shape;
  rotation: number;
}

function generateConfetti(count: number): ConfettiPiece[] {
  const colors = ['#22D3EE', '#C0C0C0', '#7DD3FC', '#E2E8F0', '#06b6d4', '#94A3B8'];
  const shapes: Shape[] = ['square', 'circle', 'diamond', 'line'];
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 2.4,
    duration: 2.8 + Math.random() * 2,
    size: 4 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    shape: shapes[Math.floor(Math.random() * shapes.length)],
    rotation: Math.random() * 360,
  }));
}

const CONFETTI = generateConfetti(48);

function ConfettiPiece({ piece }: { piece: ConfettiPiece }) {
  const shapeStyle = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      position: 'absolute',
      width: piece.size,
      height: piece.size,
      background: piece.color,
      opacity: 0.7,
    };
    switch (piece.shape) {
      case 'circle': return { ...base, borderRadius: '50%' };
      case 'square': return { ...base, borderRadius: 1 };
      case 'diamond': return { ...base, transform: `rotate(45deg)`, borderRadius: 1 };
      case 'line': return { ...base, width: 2, height: piece.size * 2.5, borderRadius: 1 };
      default: return base;
    }
  };

  return (
    <motion.div
      style={{ position: 'absolute', left: `${piece.x}%`, top: -20 }}
      initial={{ y: -20, opacity: 0, rotate: piece.rotation }}
      animate={{
        y: ['0vh', '110vh'],
        opacity: [0, 0.85, 0.85, 0],
        rotate: piece.rotation + (Math.random() > 0.5 ? 360 : -360),
        x: [0, (Math.random() - 0.5) * 80],
      }}
      transition={{
        duration: piece.duration,
        delay: piece.delay,
        ease: 'easeIn',
        repeat: Infinity,
        repeatDelay: Math.random() * 3,
      }}
    >
      <div style={shapeStyle()} />
    </motion.div>
  );
}

/* ── Tier badge helper ────────────────────────────────────────────────────── */
export function getTier(count: number): { name: string; level: number; color: string; emoji: string } | null {
  if (count >= 10) return { name: 'Empire Founder', level: 3, color: '#FFD700', emoji: '👑' };
  if (count >= 5)  return { name: 'Sentinel', level: 2, color: '#C0C0C0', emoji: '⚔️' };
  if (count >= 1)  return { name: 'Guardian', level: 1, color: '#CD7F32', emoji: '🛡' };
  return null;
}

export function FounderBadge({ count, compact = false }: { count: number; compact?: boolean }) {
  const tier = getTier(count);
  if (!tier) return null;

  if (compact) {
    return (
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12,
        background: `${tier.color}18`,
        border: `0.5px solid ${tier.color}44`,
      }}>
        <span style={{ fontSize: 10 }}>{tier.emoji}</span>
        <span style={{ ...HEADING, fontSize: 9, fontWeight: 800, color: tier.color, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Lv{tier.level}
        </span>
      </div>
    );
  }

  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '5px 12px', borderRadius: 20,
      background: `${tier.color}12`,
      border: `0.5px solid ${tier.color}40`,
    }}>
      <span style={{ fontSize: 14 }}>{tier.emoji}</span>
      <div>
        <p style={{ ...HEADING, fontSize: 10, fontWeight: 800, color: tier.color, letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
          {tier.name}
        </p>
        <p style={{ ...BODY, fontSize: 9, color: `${tier.color}80`, margin: 0, letterSpacing: '0.06em' }}>
          Level {tier.level} · {count} node{count !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
}

/* ── Main overlay ────────────────────────────────────────────────────────── */
interface NetworkExpandedOverlayProps {
  friendName: string;
  referralCount: number;
  onClose: () => void;
}

export function NetworkExpandedOverlay({ friendName, referralCount, onClose }: NetworkExpandedOverlayProps) {
  const tier = getTier(referralCount);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(2,6,23,0.97)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        padding: '0 32px',
      }}
    >
      {/* ── Confetti layer ── */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        {CONFETTI.map((p) => <ConfettiPiece key={p.id} piece={p} />)}
      </div>

      {/* ── Ambient radial glow ── */}
      <div style={{
        position: 'absolute', top: '30%', left: '50%', transform: 'translateX(-50%)',
        width: 400, height: 400,
        background: 'radial-gradient(ellipse at center, rgba(34,211,238,0.12) 0%, transparent 65%)',
        pointerEvents: 'none',
      }} />

      {/* ── Close button ── */}
      <button
        onClick={onClose}
        style={{
          position: 'absolute', top: 20, right: 20,
          width: 36, height: 36, borderRadius: '50%',
          background: 'rgba(255,255,255,0.05)',
          border: '0.5px solid rgba(255,255,255,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <X size={16} color="#94A3B8" />
      </button>

      {/* ── Central node icon ── */}
      <motion.div
        animate={{
          boxShadow: [
            '0 0 20px rgba(34,211,238,0.2)',
            '0 0 50px rgba(34,211,238,0.5)',
            '0 0 20px rgba(34,211,238,0.2)',
          ],
        }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          width: 90, height: 90, borderRadius: '50%',
          background: 'rgba(34,211,238,0.08)',
          border: '1.5px solid rgba(34,211,238,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 32, position: 'relative', zIndex: 1,
        }}
      >
        {/* Inner pulse ring */}
        <motion.div
          animate={{ scale: [1, 1.6], opacity: [0.35, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
          style={{
            position: 'absolute', inset: -8,
            borderRadius: '50%',
            border: '1px solid rgba(34,211,238,0.4)',
          }}
        />
        <motion.div
          animate={{ scale: [1, 2.1], opacity: [0.2, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeOut', delay: 0.5 }}
          style={{
            position: 'absolute', inset: -8,
            borderRadius: '50%',
            border: '0.5px solid rgba(34,211,238,0.25)',
          }}
        />
        <Network size={36} color="#22D3EE" />
      </motion.div>

      {/* ── Text content ── */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, type: 'spring', stiffness: 160 }}
        style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}
      >
        <p style={{ ...HEADING, fontSize: 10, fontWeight: 700, letterSpacing: '0.26em', color: '#22D3EE', textTransform: 'uppercase', margin: '0 0 12px' }}>
          Network Expanded
        </p>
        <p style={{ ...HEADING, fontSize: 26, fontWeight: 800, color: '#E2E8F0', letterSpacing: '0.02em', margin: '0 0 14px', lineHeight: 1.15 }}>
          NETWORK
          <br />
          EXPANDED
        </p>
        <p style={{ ...BODY, fontSize: 16, color: '#64748B', lineHeight: 1.65, margin: '0 0 28px', maxWidth: 300 }}>
          <span style={{ color: '#94A3B8', fontWeight: 600 }}>{friendName}</span>
          {' '}is now protected. Your ROKNE safety circle is growing.
        </p>

        {/* Tier badge if unlocked */}
        {tier && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
            style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}
          >
            <FounderBadge count={referralCount} />
          </motion.div>
        )}

        {/* Stat pill */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '8px 18px', borderRadius: 24,
          background: 'rgba(34,211,238,0.06)',
          border: '0.5px solid rgba(34,211,238,0.18)',
          marginBottom: 36,
        }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#22D3EE' }} />
          <span style={{ ...BODY, fontSize: 13, color: '#94A3B8', fontWeight: 500 }}>
            {referralCount} node{referralCount !== 1 ? 's' : ''} in your circle
          </span>
        </div>

        {/* CTA */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            style={{
              padding: '14px 40px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg, #22D3EE, #06b6d4)',
              color: '#020617',
              ...HEADING, fontSize: 13, fontWeight: 800, letterSpacing: '0.12em',
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(34,211,238,0.2)',
            }}
          >
            VIEW DASHBOARD
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
