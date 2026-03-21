import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, CheckCircle, Clock, MessageSquare } from 'lucide-react';

const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.96)',
  backdropFilter: 'blur(24px)',
  WebkitBackdropFilter: 'blur(24px)',
  border: '0.5px solid rgba(255,255,255,0.09)',
};

/* ── Quick-action templates ────────────────────────────────────────────── */
type QuickAction = {
  emoji: string;
  label: string;
  message: string;
  priority: 'critical' | 'warning' | 'info';
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    emoji: '🚨',
    label: 'Emergency: Accident',
    message: '🚨 EMERGENCY: Accident witnessed near your vehicle. Please respond immediately.',
    priority: 'critical',
  },
  {
    emoji: '🅿️',
    label: 'Blocking my exit',
    message: '🅿️ Your vehicle is blocking my exit. Could you please move it?',
    priority: 'warning',
  },
  {
    emoji: '💡',
    label: 'Lights are on',
    message: '💡 Your vehicle lights are still on. This may drain your battery.',
    priority: 'info',
  },
  {
    emoji: '🐕',
    label: 'Safety concern',
    message: '🐕 Safety concern: a pet or child may be inside your locked vehicle.',
    priority: 'critical',
  },
];

const PRIORITY_STYLE: Record<QuickAction['priority'], { bg: string; border: string; text: string; glow?: string }> = {
  critical: { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', text: '#f87171', glow: '0 0 10px rgba(239,68,68,0.15)' },
  warning:  { bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.25)', text: '#fb923c' },
  info:     { bg: 'rgba(34,211,238,0.07)', border: 'rgba(34,211,238,0.2)', text: '#22D3EE' },
};

/* ── Types ──────────────────────────────────────────────────────────────── */
interface Message {
  id: string;
  sender: 'owner' | 'bystander';
  content: string;
  createdAt: string;
}

interface ChatSession {
  id: string;
  rokneId: string;
  status: 'active' | 'expired' | 'acknowledged';
  expiresAt: string;
}

interface PrivacyChatProps {
  rokneId: string;
  role: 'owner' | 'bystander';
  onClose: () => void;
  initialSession?: ChatSession;
}

/* ── Countdown hook ──────────────────────────────────────────────────────── */
function useCountdown(expiresAt: string | null) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    const update = () => setSecs(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return { formatted: `${m}:${s}`, remaining: secs };
}

/* ── Component ───────────────────────────────────────────────────────────── */
export function PrivacyChat({ rokneId, role, onClose, initialSession }: PrivacyChatProps) {
  const [session, setSession] = useState<ChatSession | null>(initialSession ?? null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(!initialSession);
  const [sending, setSending] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [lastSentAction, setLastSentAction] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { formatted: timer, remaining } = useCountdown(session?.expiresAt ?? null);

  const isExpired = session?.status !== 'active' || remaining === 0;
  const isClosed = acknowledged || isExpired;

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const fetchSession = async () => {
    const res = await fetch(`/api/v/${rokneId}/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    });
    if (!res.ok) throw new Error('Failed to create session');
    const data = await res.json();
    setSession(data.session);
    setMessages(data.messages ?? []);
  };

  const pollMessages = async (sessionId: string) => {
    const res = await fetch(`/api/v/${rokneId}/chat/${sessionId}`);
    if (!res.ok) return;
    const data = await res.json();
    setSession(data.session);
    setMessages(data.messages ?? []);
    if (data.session.status !== 'active') stopPolling();
  };

  useEffect(() => {
    if (!initialSession) {
      fetchSession().catch(() => {}).finally(() => setLoading(false));
    } else {
      setLoading(false);
      pollMessages(initialSession.id).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!session?.id || isClosed) { stopPolling(); return; }
    pollRef.current = setInterval(() => pollMessages(session.id), 3000);
    return stopPolling;
  }, [session?.id, isClosed]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (content: string, actionLabel?: string) => {
    if (!session?.id || !content.trim() || isClosed) return;
    setSending(true);
    if (actionLabel) setLastSentAction(actionLabel);
    try {
      await fetch(`/api/v/${rokneId}/chat/${session.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: role, content }),
      });
      await pollMessages(session.id);
      setInput('');
      setTimeout(() => setLastSentAction(null), 3000);
    } catch {} finally {
      setSending(false);
    }
  };

  const acknowledge = async () => {
    if (!session?.id) return;
    await fetch(`/api/v/${rokneId}/chat/${session.id}/acknowledge`, { method: 'POST' });
    setAcknowledged(true);
    stopPolling();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 250,
        background: 'rgba(2,6,23,0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          ...GLASS, borderRadius: '22px 22px 0 0',
          width: '100%', maxWidth: 480,
          display: 'flex', flexDirection: 'column',
          maxHeight: '88vh', overflow: 'hidden',
        }}
      >
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.1)' }} />
        </div>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 20px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 11, background: 'rgba(34,211,238,0.08)', border: '0.5px solid rgba(34,211,238,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MessageSquare size={16} color="#22D3EE" />
            </div>
            <div>
              <p style={{ ...HEADING, fontSize: 14, fontWeight: 700, color: '#F8FAFC', margin: 0 }}>Privacy Bridge</p>
              <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.4)', margin: 0 }}>
                {role === 'bystander' ? 'Bystander → Owner' : 'Owner → Bystander'} · Identities hidden
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!isClosed && session?.expiresAt && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: remaining < 60 ? 'rgba(249,115,22,0.1)' : 'rgba(34,211,238,0.07)', border: `0.5px solid ${remaining < 60 ? 'rgba(249,115,22,0.35)' : 'rgba(34,211,238,0.2)'}` }}>
                <Clock size={11} color={remaining < 60 ? '#f97316' : '#22D3EE'} />
                <span style={{ ...BODY, fontSize: 12, fontWeight: 600, color: remaining < 60 ? '#f97316' : '#22D3EE', fontVariantNumeric: 'tabular-nums' }}>{timer}</span>
              </div>
            )}
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <X size={14} color="#94A3B8" />
            </button>
          </div>
        </div>

        {/* Status banner */}
        <AnimatePresence>
          {isClosed && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} style={{ padding: '10px 20px', background: acknowledged ? 'rgba(34,197,94,0.08)' : 'rgba(100,116,139,0.06)', borderTop: '0.5px solid rgba(255,255,255,0.05)' }}>
              <p style={{ ...BODY, fontSize: 12, color: acknowledged ? '#22c55e' : 'rgba(148,163,184,0.5)', margin: 0, textAlign: 'center' }}>
                {acknowledged ? '✓ Issue acknowledged — chat closed' : 'This session has expired'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading spinner */}
        {loading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48 }}>
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid rgba(34,211,238,0.15)', borderTopColor: '#22D3EE' }} />
          </div>
        ) : (
          <>
            {/* ── Messages ── */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 140 }}>
              {messages.length === 0 && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '20px 0' }}>
                  <MessageSquare size={30} color="rgba(34,211,238,0.15)" />
                  <p style={{ ...BODY, fontSize: 12, color: 'rgba(192,192,192,0.25)', textAlign: 'center', maxWidth: 200, lineHeight: 1.6 }}>
                    {role === 'bystander' ? 'Tap a quick action or type a message below.' : 'Waiting for the bystander to start the conversation.'}
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                const isMe = msg.sender === role;
                return (
                  <motion.div key={msg.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '78%' }}>
                      <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.3)', marginBottom: 4, textAlign: isMe ? 'right' : 'left' }}>
                        {isMe ? 'You' : msg.sender === 'owner' ? 'Owner' : 'Bystander'}
                      </p>
                      <div style={{
                        padding: '10px 14px', lineHeight: 1.5,
                        borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: isMe ? 'rgba(34,211,238,0.13)' : 'rgba(255,255,255,0.05)',
                        border: `0.5px solid ${isMe ? 'rgba(34,211,238,0.22)' : 'rgba(255,255,255,0.07)'}`,
                      }}>
                        <p style={{ ...BODY, fontSize: 13, color: isMe ? '#E0FAFF' : '#E2E8F0', margin: 0, lineHeight: 1.55 }}>
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* ── Quick actions (bystander only) ── */}
            {role === 'bystander' && !isClosed && (
              <div style={{ borderTop: '0.5px solid rgba(255,255,255,0.06)', padding: '12px 16px 8px' }}>
                <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.3)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 10 }}>
                  Quick Actions
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {QUICK_ACTIONS.map((action) => {
                    const s = PRIORITY_STYLE[action.priority];
                    const justSent = lastSentAction === action.label;
                    return (
                      <motion.button
                        key={action.label}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => sendMessage(action.message, action.label)}
                        disabled={sending}
                        style={{
                          padding: '10px 12px', borderRadius: 12,
                          background: justSent ? 'rgba(34,197,94,0.1)' : s.bg,
                          border: `0.5px solid ${justSent ? 'rgba(34,197,94,0.35)' : s.border}`,
                          boxShadow: s.glow && !justSent ? s.glow : undefined,
                          display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4,
                          cursor: sending ? 'not-allowed' : 'pointer',
                          opacity: sending ? 0.6 : 1,
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ fontSize: 18, lineHeight: 1 }}>{justSent ? '✓' : action.emoji}</span>
                        <span style={{ ...BODY, fontSize: 11, fontWeight: 600, color: justSent ? '#22c55e' : s.text, lineHeight: 1.3, letterSpacing: '0.02em' }}>
                          {justSent ? 'Sent!' : action.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Acknowledge (owner only) ── */}
            {role === 'owner' && !isClosed && (
              <div style={{ padding: '8px 16px 4px' }}>
                <button
                  onClick={acknowledge}
                  style={{
                    width: '100%', padding: '11px 0', borderRadius: 12,
                    background: 'rgba(34,197,94,0.08)',
                    border: '0.5px solid rgba(34,197,94,0.25)',
                    color: '#22c55e',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                    ...BODY, fontSize: 13, fontWeight: 600, letterSpacing: '0.04em',
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle size={15} /> Mark as Resolved & Close Chat
                </button>
              </div>
            )}

            {/* ── Text input ── */}
            {!isClosed && (
              <div style={{
                padding: '10px 16px',
                borderTop: '0.5px solid rgba(255,255,255,0.06)',
                display: 'flex', gap: 10, alignItems: 'center',
                paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
              }}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                  placeholder="Type a message…"
                  style={{
                    flex: 1, padding: '11px 14px', borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '0.5px solid rgba(255,255,255,0.09)',
                    color: '#F8FAFC', ...BODY, fontSize: 14, outline: 'none',
                  }}
                />
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || sending}
                  style={{
                    width: 42, height: 42, borderRadius: 12, flexShrink: 0, border: 'none',
                    background: input.trim() ? '#22D3EE' : 'rgba(34,211,238,0.08)',
                    cursor: input.trim() ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'background 0.18s ease',
                  }}
                >
                  <Send size={16} color={input.trim() ? '#020617' : 'rgba(34,211,238,0.25)'} />
                </motion.button>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
