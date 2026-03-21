import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Lock, Send, CheckCircle, Clock, Loader2 } from 'lucide-react';

/* ── Types ─────────────────────────────────────────────────────────── */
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

interface VehicleInfo {
  plateNumber?: string;
  make?: string;
  model?: string;
  color?: string;
}

/* ── Owner quick-reply chips ────────────────────────────────────────── */
const OWNER_QUICK_REPLIES = [
  "Thanks, I'm on my way!",
  "Give me 5 minutes.",
  "I'll be right there.",
  "Is the car safe?",
];

/* ── Countdown hook ─────────────────────────────────────────────────── */
function useCountdown(expiresAt: string | null) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setSecs(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return { formatted: `${m}:${s}`, remaining: secs };
}

/* ── Component ──────────────────────────────────────────────────────── */
export function SecureChat() {
  const params = useParams<{ rokneId: string; sessionId: string }>();
  const rokneId   = params.rokneId   ?? '';
  const sessionId = params.sessionId ?? '';
  const [, navigate] = useLocation();

  /* Detect role from URL search param (default: bystander for public, owner from app) */
  const urlParams = new URLSearchParams(window.location.search);
  const role = (urlParams.get('role') as 'owner' | 'bystander') ?? 'bystander';

  const [session, setSession]     = useState<ChatSession | null>(null);
  const [messages, setMessages]   = useState<Message[]>([]);
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({});
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(true);
  const [sending, setSending]     = useState(false);
  const [ended, setEnded]         = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef     = useRef<HTMLInputElement>(null);

  const { formatted: timer, remaining } = useCountdown(session?.expiresAt ?? null);

  const isExpired = session ? (session.status !== 'active' || remaining === 0) : false;
  const isClosed  = ended || isExpired;

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  /* ── Fetch or join session ── */
  useEffect(() => {
    const load = async () => {
      try {
        /* Try to fetch existing session if sessionId is not 'new' */
        if (sessionId && sessionId !== 'new') {
          const res = await fetch(`/api/v/${rokneId}/chat/${sessionId}`);
          if (res.ok) {
            const data = await res.json();
            setSession(data.session);
            setMessages(data.messages ?? []);
          }
        } else {
          /* Create a new session */
          const res = await fetch(`/api/v/${rokneId}/chat`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
          });
          if (res.ok) {
            const data = await res.json();
            setSession(data.session);
            setMessages(data.messages ?? []);
          }
        }

        /* Fetch vehicle info for the context banner */
        const vRes = await fetch(`/api/v/${rokneId}`);
        if (vRes.ok) {
          const vData = await vRes.json();
          setVehicleInfo({
            plateNumber: vData.plateNumber,
            make: vData.make,
            model: vData.model,
            color: vData.color,
          });
        }
      } catch { /* silent */ } finally {
        setLoading(false);
      }
    };
    load();
  }, [rokneId, sessionId]);

  /* ── Polling ── */
  const pollMessages = async () => {
    if (!session?.id) return;
    try {
      const res = await fetch(`/api/v/${rokneId}/chat/${session.id}`);
      if (!res.ok) return;
      const data = await res.json();
      setSession(data.session);
      setMessages(data.messages ?? []);
      if (data.session.status !== 'active') stopPolling();
    } catch { /* silent */ }
  };

  useEffect(() => {
    if (!session?.id || isClosed) { stopPolling(); return; }
    pollRef.current = setInterval(pollMessages, 3000);
    return stopPolling;
  }, [session?.id, isClosed]);

  /* ── Auto-scroll ── */
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  /* ── Send ── */
  const sendMessage = async (content: string) => {
    const text = content.trim();
    if (!session?.id || !text || isClosed || sending) return;
    setSending(true);
    try {
      await fetch(`/api/v/${rokneId}/chat/${session.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: role, content: text }),
      });
      setInput('');
      await pollMessages();
    } catch { /* silent */ } finally {
      setSending(false);
    }
  };

  /* ── End chat ── */
  const endChat = async () => {
    if (session?.id) {
      try {
        await fetch(`/api/v/${rokneId}/chat/${session.id}/acknowledge`, { method: 'POST' });
      } catch { /* silent */ }
    }
    setEnded(true);
    stopPolling();
  };

  /* ── Group messages by sender cluster ── */
  function buildClusters(msgs: Message[]) {
    const clusters: { sender: 'owner' | 'bystander'; items: Message[] }[] = [];
    for (const msg of msgs) {
      const last = clusters[clusters.length - 1];
      if (last && last.sender === msg.sender) {
        last.items.push(msg);
      } else {
        clusters.push({ sender: msg.sender, items: [msg] });
      }
    }
    return clusters;
  }

  const clusters = buildClusters(messages);

  /* ── Context banner label ── */
  const vehicleLabel = [vehicleInfo.color, vehicleInfo.make, vehicleInfo.model].filter(Boolean).join(' ');
  const contextLine  = vehicleLabel && vehicleInfo.plateNumber
    ? `${vehicleLabel} (${vehicleInfo.plateNumber})`
    : vehicleInfo.plateNumber ?? 'Vehicle';

  /* ────────────────────────────────────────────── */

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={28} color="#4F46E5" className="animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', flexDirection: 'column' }}>

      {/* ── Top nav bar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 60,
        background: 'rgba(248,250,252,0.96)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid #E2E8F0',
        padding: '0 16px', height: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      }}>

        {/* Left: back */}
        <button
          onClick={() => navigate(-1 as any)}
          style={{ width: 38, height: 38, borderRadius: 12, border: '1px solid #E2E8F0', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
        >
          <ArrowLeft size={18} color="#0F172A" />
        </button>

        {/* Center: title + subtitle */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, color: '#0F172A', letterSpacing: '0.01em' }}>
            Secure Connection
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Lock size={9} color="#059669" />
            <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 10, color: '#059669', letterSpacing: '0.03em' }}>
              Phone numbers are hidden
            </span>
          </div>
        </div>

        {/* Right: end chat / timer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {!isClosed && session?.expiresAt && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 20, background: remaining < 60 ? 'rgba(249,115,22,0.08)' : 'rgba(16,185,129,0.07)', border: `1px solid ${remaining < 60 ? 'rgba(249,115,22,0.25)' : 'rgba(16,185,129,0.2)'}` }}>
              <Clock size={10} color={remaining < 60 ? '#f97316' : '#059669'} />
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: remaining < 60 ? '#f97316' : '#059669', fontVariantNumeric: 'tabular-nums' }}>{timer}</span>
            </div>
          )}
          {!isClosed ? (
            <button
              onClick={endChat}
              style={{ padding: '6px 12px', borderRadius: 999, border: '1px solid #FECACA', background: 'none', color: '#EF4444', fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 12, cursor: 'pointer', transition: 'background 0.15s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#FEF2F2'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
            >
              End Chat
            </button>
          ) : (
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94A3B8', padding: '6px 12px' }}>
              {ended ? 'Ended' : 'Expired'}
            </span>
          )}
        </div>
      </nav>

      {/* ── Context banner (sticky below nav) ── */}
      <div style={{
        position: 'sticky', top: 60, zIndex: 55,
        background: '#EEF2FF', borderBottom: '1px solid #C7D2FE',
        padding: '10px 16px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 13, color: '#3730A3' }}>
          Regarding: <strong>{contextLine}</strong>
        </span>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#818CF8' }}>
          {role === 'owner' ? 'Vehicle Owner' : 'Bystander'}
        </span>
      </div>

      {/* ── Messages area ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>

        {/* Empty state */}
        {clusters.length === 0 && !loading && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 80, minHeight: 200 }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={20} color="#4F46E5" />
            </div>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94A3B8', textAlign: 'center', maxWidth: 220, lineHeight: 1.6 }}>
              {role === 'bystander'
                ? 'Type a message below to start the conversation.'
                : 'Waiting for the bystander to send a message.'}
            </p>
          </div>
        )}

        {/* Message clusters */}
        {clusters.map((cluster, ci) => {
          const isOwner     = cluster.sender === 'owner';
          const isMe        = cluster.sender === role;
          const senderLabel = isOwner ? 'Vehicle Owner' : 'Bystander';

          return (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 4 }}>

              {/* Anonymity label */}
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#94A3B8', marginLeft: isMe ? 0 : 4, marginRight: isMe ? 4 : 0 }}>
                {isMe ? 'You' : senderLabel}
              </span>

              {/* Bubble(s) */}
              {cluster.items.map((msg, mi) => {
                const isFirst = mi === 0;
                const isLast  = mi === cluster.items.length - 1;

                let borderRadius: string;
                if (isMe) {
                  borderRadius = isFirst && isLast ? '20px 20px 4px 20px'
                    : isFirst   ? '20px 20px 20px 20px'
                    : isLast    ? '20px 20px 4px 20px'
                    : '20px 20px 20px 20px';
                } else {
                  borderRadius = isFirst && isLast ? '20px 20px 20px 4px'
                    : isFirst   ? '20px 20px 20px 20px'
                    : isLast    ? '20px 20px 20px 4px'
                    : '20px 20px 20px 20px';
                }

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      maxWidth: '76%',
                      padding: '11px 15px',
                      borderRadius,
                      background: isMe ? '#4F46E5' : '#FFFFFF',
                      color: isMe ? '#FFFFFF' : '#0F172A',
                      boxShadow: isMe ? '0 4px 14px rgba(79,70,229,0.22)' : '0 1px 4px rgba(0,0,0,0.07)',
                      border: isMe ? 'none' : '1px solid #F1F5F9',
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 14,
                      lineHeight: 1.55,
                    }}
                  >
                    {msg.content}
                  </motion.div>
                );
              })}

              {/* Timestamp on last message */}
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#CBD5E1', marginLeft: isMe ? 0 : 4, marginRight: isMe ? 4 : 0 }}>
                {new Date(cluster.items[cluster.items.length - 1].createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          );
        })}

        {/* Ended / expired banner */}
        <AnimatePresence>
          {isClosed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 0', marginTop: 4 }}
            >
              <CheckCircle size={13} color={ended ? '#10b981' : '#94A3B8'} />
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: ended ? '#10b981' : '#94A3B8' }}>
                {ended ? 'Chat ended · connection closed' : 'This session has expired'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scroll anchor */}
        <div ref={scrollEndRef} style={{ height: 16 }} />
      </div>

      {/* ── Quick replies + input area (fixed bottom) ── */}
      {!isClosed && (
        <div style={{
          position: 'sticky', bottom: 0, zIndex: 60,
          background: '#FFFFFF', borderTop: '1px solid #E2E8F0',
          paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
        }}>

          {/* Quick reply chips — owner only */}
          {role === 'owner' && (
            <div style={{ padding: '10px 16px 0', overflowX: 'auto', display: 'flex', gap: 8, WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}>
              {OWNER_QUICK_REPLIES.map((reply) => (
                <button
                  key={reply}
                  onClick={() => sendMessage(reply)}
                  disabled={sending}
                  style={{
                    flexShrink: 0, padding: '6px 14px',
                    borderRadius: 999, border: '1px solid #C7D2FE',
                    background: '#FFFFFF', color: '#4338CA',
                    fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 13,
                    cursor: sending ? 'not-allowed' : 'pointer',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                    whiteSpace: 'nowrap',
                    transition: 'background 0.15s',
                    opacity: sending ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => { if (!sending) (e.currentTarget as HTMLButtonElement).style.background = '#EEF2FF'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#FFFFFF'; }}
                >
                  {reply}
                </button>
              ))}
            </div>
          )}

          {/* Input row */}
          <div style={{ padding: '10px 16px 0', display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
              placeholder="Type a secure message…"
              style={{
                flex: 1, height: 48,
                background: '#F1F5F9', border: 'none', outline: 'none',
                borderRadius: 999, padding: '0 20px',
                fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#0F172A',
              }}
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || sending}
              style={{
                width: 48, height: 48, borderRadius: '50%', border: 'none', flexShrink: 0,
                background: input.trim() ? '#4F46E5' : '#E2E8F0',
                cursor: input.trim() ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 0.18s',
                boxShadow: input.trim() ? '0 4px 14px rgba(79,70,229,0.3)' : 'none',
              }}
            >
              {sending
                ? <Loader2 size={18} color="#FFFFFF" className="animate-spin" />
                : <Send size={18} color={input.trim() ? '#FFFFFF' : '#94A3B8'} />}
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}
