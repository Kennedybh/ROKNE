import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, CheckCircle, Clock, MessageSquare } from 'lucide-react';

const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

const GLASS: React.CSSProperties = {
  background: 'rgba(15,23,42,0.88)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '0.5px solid rgba(255,255,255,0.1)',
};

const PRESET_MESSAGES = [
  'You are blocking my car.',
  'Your lights are on.',
  'Your window is open.',
  'Security concern near your vehicle.',
  'Please move your car — urgent.',
];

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

function useCountdown(expiresAt: string | null) {
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    if (!expiresAt) return;
    const update = () => {
      const remaining = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecs(remaining);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return { formatted: `${m}:${s}`, remaining: secs };
}

export function PrivacyChat({ rokneId, role, onClose, initialSession }: PrivacyChatProps) {
  const [session, setSession] = useState<ChatSession | null>(initialSession ?? null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(!initialSession);
  const [sending, setSending] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { formatted: timer, remaining } = useCountdown(session?.expiresAt ?? null);

  const isExpired = session?.status !== 'active' || remaining === 0;
  const isClosed = acknowledged || isExpired;

  const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

  const fetchSession = async () => {
    const res = await fetch(`/api/v/${rokneId}/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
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

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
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

  const sendMessage = async (content: string) => {
    if (!session?.id || !content.trim() || isClosed) return;
    setSending(true);
    try {
      await fetch(`/api/v/${rokneId}/chat/${session.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: role, content }),
      });
      await pollMessages(session.id);
      setInput('');
    } catch {
    } finally {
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
        background: 'rgba(2,6,23,0.92)',
        backdropFilter: 'blur(16px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'flex-end',
        padding: 0,
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 280, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          ...GLASS, borderRadius: '20px 20px 0 0',
          width: '100%', maxWidth: 480,
          display: 'flex', flexDirection: 'column',
          maxHeight: '85vh', overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '0.5px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: 'rgba(34,211,238,0.08)',
              border: '0.5px solid rgba(34,211,238,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MessageSquare size={15} color="#22D3EE" />
            </div>
            <div>
              <p style={{ ...HEADING, fontSize: 13, fontWeight: 700, color: '#F8FAFC', margin: 0 }}>
                Privacy Bridge
              </p>
              <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.4)', margin: 0, letterSpacing: '0.06em' }}>
                Identities protected · {role === 'bystander' ? 'Speaking as: Bystander' : 'Speaking as: Owner'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!isClosed && session?.expiresAt && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: remaining < 60 ? 'rgba(249,115,22,0.1)' : 'rgba(34,211,238,0.07)', border: `0.5px solid ${remaining < 60 ? 'rgba(249,115,22,0.3)' : 'rgba(34,211,238,0.2)'}` }}>
                <Clock size={11} color={remaining < 60 ? '#f97316' : '#22D3EE'} />
                <span style={{ ...BODY, fontSize: 12, fontWeight: 600, color: remaining < 60 ? '#f97316' : '#22D3EE', fontVariantNumeric: 'tabular-nums' }}>
                  {timer}
                </span>
              </div>
            )}
            <button
              onClick={onClose}
              style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <X size={14} color="#C0C0C0" />
            </button>
          </div>
        </div>

        {/* Status banner */}
        <AnimatePresence>
          {isClosed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              style={{ padding: '10px 20px', background: acknowledged ? 'rgba(34,197,94,0.08)' : 'rgba(100,116,139,0.08)', borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}
            >
              <p style={{ ...BODY, fontSize: 12, color: acknowledged ? '#22c55e' : 'rgba(148,163,184,0.6)', margin: 0, textAlign: 'center' }}>
                {acknowledged ? '✓ Issue acknowledged by owner · Chat closed' : 'Chat expired · Session ended'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading */}
        {loading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid rgba(34,211,238,0.2)', borderTopColor: '#22D3EE' }}
            />
          </div>
        ) : (
          <>
            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 200 }}>
              {messages.length === 0 && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '24px 0' }}>
                  <MessageSquare size={28} color="rgba(34,211,238,0.2)" />
                  <p style={{ ...BODY, fontSize: 12, color: 'rgba(192,192,192,0.3)', textAlign: 'center' }}>
                    {role === 'bystander' ? 'Send a quick message to the owner.' : 'Waiting for bystander messages…'}
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                const isMe = msg.sender === role;
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      display: 'flex',
                      justifyContent: isMe ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <div style={{ maxWidth: '75%' }}>
                      <p style={{ ...BODY, fontSize: 10, color: 'rgba(192,192,192,0.35)', marginBottom: 4, textAlign: isMe ? 'right' : 'left', letterSpacing: '0.04em' }}>
                        {isMe ? 'You' : msg.sender === 'owner' ? 'Owner' : 'Bystander'}
                      </p>
                      <div style={{
                        padding: '10px 14px', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                        background: isMe ? 'rgba(34,211,238,0.15)' : 'rgba(255,255,255,0.06)',
                        border: `0.5px solid ${isMe ? 'rgba(34,211,238,0.25)' : 'rgba(255,255,255,0.08)'}`,
                      }}>
                        <p style={{ ...BODY, fontSize: 13, color: isMe ? '#E0FAFF' : '#E2E8F0', margin: 0, lineHeight: 1.5 }}>
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Preset buttons (bystander only) */}
            {role === 'bystander' && !isClosed && (
              <div style={{ padding: '0 16px 8px', display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none' }}>
                {PRESET_MESSAGES.map((msg) => (
                  <button
                    key={msg}
                    onClick={() => sendMessage(msg)}
                    disabled={sending}
                    style={{
                      flexShrink: 0, padding: '7px 12px', borderRadius: 20,
                      background: 'rgba(34,211,238,0.06)',
                      border: '0.5px solid rgba(34,211,238,0.2)',
                      color: '#22D3EE',
                      ...BODY, fontSize: 11, fontWeight: 500, letterSpacing: '0.02em',
                      cursor: sending ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap',
                      opacity: sending ? 0.5 : 1,
                    }}
                  >
                    {msg}
                  </button>
                ))}
              </div>
            )}

            {/* Acknowledge button (owner only) */}
            {role === 'owner' && !isClosed && (
              <div style={{ padding: '0 16px 8px' }}>
                <button
                  onClick={acknowledge}
                  style={{
                    width: '100%', padding: '10px 0', borderRadius: 10,
                    background: 'rgba(34,197,94,0.1)',
                    border: '0.5px solid rgba(34,197,94,0.3)',
                    color: '#22c55e',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                    ...BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.06em',
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle size={14} /> Mark as Resolved & Close Chat
                </button>
              </div>
            )}

            {/* Input area */}
            {!isClosed && (
              <div style={{
                padding: '12px 16px', borderTop: '0.5px solid rgba(255,255,255,0.07)',
                display: 'flex', gap: 10, alignItems: 'flex-end',
                paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
              }}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                  placeholder="Type a message…"
                  style={{
                    flex: 1, padding: '11px 14px', borderRadius: 12,
                    background: 'rgba(255,255,255,0.05)',
                    border: '0.5px solid rgba(255,255,255,0.1)',
                    color: '#F8FAFC',
                    ...BODY, fontSize: 13, outline: 'none',
                  }}
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || sending}
                  style={{
                    width: 42, height: 42, borderRadius: 12, flexShrink: 0,
                    background: input.trim() ? '#22D3EE' : 'rgba(34,211,238,0.1)',
                    border: 'none', cursor: input.trim() ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'background 0.2s ease',
                  }}
                >
                  <Send size={16} color={input.trim() ? '#020617' : 'rgba(34,211,238,0.3)'} />
                </button>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
