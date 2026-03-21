import React, { useState } from 'react';
import { useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone, MessageSquare, AlertTriangle, Car, Heart,
  ShieldCheck, Zap, Lightbulb, DoorOpen, Wind, ArrowLeft
} from 'lucide-react';
import { useGetBystanderInfo, useBystanderPing, useBystanderEmergency } from '@workspace/api-client-react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const HEADING = { fontFamily: 'Montserrat, sans-serif' };
const BODY = { fontFamily: 'Inter, sans-serif' };

function GlassPanel({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-2xl p-5 ${className}`}
      style={{
        background: 'rgba(15,23,42,0.65)',
        backdropFilter: 'blur(15px)',
        WebkitBackdropFilter: 'blur(15px)',
        border: '0.5px solid rgba(255,255,255,0.1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

type ActionColor = 'platinum' | 'orange' | 'red' | 'green';
type PingEventType = 'message' | 'blocked_exit' | 'lights_on' | 'window_open';

function ActionButton({
  children, onClick, color = 'platinum', disabled = false, size = 'md',
}: {
  children: React.ReactNode; onClick: () => void;
  color?: ActionColor; disabled?: boolean; size?: 'sm' | 'md' | 'lg';
}) {
  const colorMap: Record<ActionColor, { bg: string; border: string; text: string }> = {
    platinum: { bg: 'rgba(192,192,192,0.08)', border: 'rgba(192,192,192,0.2)', text: '#C0C0C0' },
    orange:   { bg: 'rgba(249,115,22,0.1)',   border: 'rgba(249,115,22,0.3)',   text: '#f97316' },
    red:      { bg: 'rgba(239,68,68,0.12)',    border: 'rgba(239,68,68,0.4)',    text: '#ef4444' },
    green:    { bg: 'rgba(34,197,94,0.1)',     border: 'rgba(34,197,94,0.3)',    text: '#22c55e' },
  };
  const sizeClass = { sm: 'py-3 px-3 text-[11px]', md: 'py-3.5 px-5 text-xs', lg: 'py-5 px-6 text-sm' }[size];
  const c = colorMap[color];

  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      onClick={onClick}
      disabled={disabled}
      className={`w-full ${sizeClass} rounded-xl font-bold transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed tracking-wider uppercase`}
      style={{
        background: c.bg,
        border: `0.5px solid ${c.border}`,
        color: c.text,
        backdropFilter: 'blur(8px)',
        ...HEADING,
      }}
    >
      {children}
    </motion.button>
  );
}

export function BystanderPortal() {
  const params = useParams<{ rokneId: string }>();
  const rokneId = params.rokneId ?? '';

  const [view, setView] = useState<'main' | 'contact' | 'emergency'>('main');
  const [msgText, setMsgText] = useState('');
  const [bystanderPhone, setBystanderPhone] = useState('');
  const [statusSent, setStatusSent] = useState<string | null>(null);
  const [emergencyData, setEmergencyData] = useState<{
    bloodType?: string | null;
    allergies?: string | null;
    criticalInfo?: string | null;
    ownerName?: string;
    iceContacts?: { name: string; relation: string; phone: string }[];
    simulated?: boolean;
  } | null>(null);

  const { data: info, isLoading, isError } = useGetBystanderInfo(rokneId);
  const { mutateAsync: ping, isPending: isPinging } = useBystanderPing();
  const { mutateAsync: emergency, isPending: isEmergency } = useBystanderEmergency();

  const handlePing = async (eventType: PingEventType, message?: string) => {
    try {
      const result = await ping({ rokneId, data: { eventType, message, bystanderPhone: bystanderPhone || undefined } });
      setStatusSent(result.message);
      setTimeout(() => setStatusSent(null), 4000);
    } catch {
      setStatusSent('Failed to send. Please try again.');
      setTimeout(() => setStatusSent(null), 3000);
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
      setStatusSent('Emergency alert failed. Please call 112/911 directly.');
      setTimeout(() => setStatusSent(null), 5000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#020617' }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
          className="w-10 h-10 rounded-full border-2 border-t-transparent"
          style={{ borderColor: 'rgba(192,192,192,0.4)', borderTopColor: 'transparent' }}
        />
      </div>
    );
  }

  if (isError || !info) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center" style={{ background: '#020617' }}>
        <AlertTriangle className="w-10 h-10 text-orange-400 mb-4" />
        <h1 className="text-lg font-black text-[#F8FAFC] mb-2 tracking-[0.1em] uppercase" style={HEADING}>Vehicle Not Found</h1>
        <p className="text-[#C0C0C0]/50 text-sm" style={BODY}>This ROKNE tag is invalid or has been deactivated.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: '#020617' }}>

      {/* Toast */}
      <AnimatePresence>
        {statusSent && (
          <motion.div
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-4 right-4 z-50 px-4 py-3 rounded-xl text-xs font-semibold text-[#F8FAFC] text-center tracking-wider"
            style={{ background: 'rgba(192,192,192,0.08)', border: '0.5px solid rgba(192,192,192,0.2)', backdropFilter: 'blur(20px)' }}
          >
            {statusSent}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-md mx-auto px-4 py-8 relative z-10">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-5">
            <ShieldCheck className="w-4 h-4 text-[#C0C0C0]/50" />
            <span className="text-[10px] font-black text-[#C0C0C0]/40 tracking-[0.25em] uppercase" style={HEADING}>
              ROKNE Secure Vehicle Connection
            </span>
          </div>

          <GlassPanel>
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(192,192,192,0.06)', border: '0.5px solid rgba(192,192,192,0.15)' }}>
                <Car className="w-6 h-6 text-[#C0C0C0]" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-[#C0C0C0]/40 uppercase tracking-widest mb-0.5" style={HEADING}>Plate Number</div>
                <div className="text-2xl font-mono font-black text-[#F8FAFC] tracking-widest">{info.plateNumber}</div>
                <div className="text-xs text-[#C0C0C0]/50 mt-0.5" style={BODY}>
                  {info.color} {info.year} {info.make} {info.model}
                </div>
              </div>
            </div>
          </GlassPanel>
        </div>

        <AnimatePresence mode="wait">
          {view === 'main' && (
            <motion.div key="main" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>

              {/* Secure Contact */}
              <GlassPanel className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-4 h-4 text-[#C0C0C0]/60" />
                  <span className="text-xs font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>Secure Contact</span>
                  <span className="ml-auto text-[10px] text-[#C0C0C0]/30 uppercase tracking-wider" style={BODY}>Numbers hidden</span>
                </div>
                <ActionButton onClick={() => setView('contact')} color="platinum">
                  <div className="flex items-center justify-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Send Message or Masked Call
                  </div>
                </ActionButton>
              </GlassPanel>

              {/* Vehicle Status */}
              <GlassPanel className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="w-4 h-4 text-[#C0C0C0]/60" />
                  <span className="text-xs font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>Report Issue</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'blocked_exit' as PingEventType, icon: DoorOpen, label: 'Blocked Exit', color: 'orange' as ActionColor },
                    { id: 'lights_on' as PingEventType, icon: Lightbulb, label: 'Lights On', color: 'platinum' as ActionColor },
                    { id: 'window_open' as PingEventType, icon: Wind, label: 'Window Open', color: 'green' as ActionColor },
                  ].map(({ id, icon: Icon, label, color }) => (
                    <ActionButton key={id} onClick={() => handlePing(id)} color={color} size="sm" disabled={isPinging}>
                      <div className="flex flex-col items-center gap-1.5">
                        <Icon className="w-5 h-5" />
                        <span className="text-[10px] leading-tight text-center">{label}</span>
                      </div>
                    </ActionButton>
                  ))}
                </div>
              </GlassPanel>

              {/* Emergency Response */}
              <GlassPanel style={{ borderColor: 'rgba(239,68,68,0.2)' }}>
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-xs font-black text-red-400 tracking-[0.12em] uppercase" style={HEADING}>Emergency Response</span>
                </div>
                <p className="text-xs text-[#C0C0C0]/45 mb-4 leading-relaxed" style={BODY}>
                  Witnessed an accident? This reveals the owner's Medical ID and alerts all ICE contacts immediately.
                </p>
                <ActionButton onClick={handleEmergency} color="red" size="lg" disabled={isEmergency}>
                  <div className="flex items-center justify-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    {isEmergency ? 'Alerting ICE Contacts…' : 'Emergency Scan — Accident Witnessed'}
                  </div>
                </ActionButton>
              </GlassPanel>
            </motion.div>
          )}

          {view === 'contact' && (
            <motion.div key="contact" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <button
                onClick={() => setView('main')}
                className="flex items-center gap-2 text-xs text-[#C0C0C0]/40 hover:text-[#C0C0C0] mb-5 transition-colors"
                style={BODY}
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>

              <GlassPanel className="space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#C0C0C0]/60" />
                  <span className="text-xs font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>Secure Message</span>
                </div>
                <p className="text-xs text-[#C0C0C0]/40 leading-relaxed" style={BODY}>
                  Your identity is protected. The owner will receive a masked notification.
                </p>

                <div>
                  <label className="text-[10px] text-[#C0C0C0]/40 uppercase tracking-wider block mb-1.5" style={BODY}>Your Message</label>
                  <textarea
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Hi, I noticed something about your vehicle..."
                    className="w-full min-h-[100px] rounded-xl px-4 py-3 text-xs text-[#F8FAFC] placeholder:text-[#C0C0C0]/25 focus:outline-none resize-none"
                    style={{
                      background: 'rgba(0,0,0,0.25)', border: '0.5px solid rgba(255,255,255,0.08)',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#C0C0C0]/40 uppercase tracking-wider block mb-1.5" style={BODY}>
                    Your Phone (optional, for callback)
                  </label>
                  <input
                    type="tel"
                    value={bystanderPhone}
                    onChange={(e) => setBystanderPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className="w-full h-11 rounded-xl px-4 text-xs text-[#F8FAFC] placeholder:text-[#C0C0C0]/25 focus:outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.25)', border: '0.5px solid rgba(255,255,255,0.08)',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  />
                </div>

                <ActionButton
                  onClick={() => { if (msgText.trim()) { handlePing('message', msgText); setView('main'); setMsgText(''); } }}
                  disabled={!msgText.trim() || isPinging}
                  color="platinum"
                >
                  <div className="flex items-center justify-center gap-2">
                    <Phone className="w-4 h-4" />
                    Send Secure Message
                  </div>
                </ActionButton>
              </GlassPanel>
            </motion.div>
          )}

          {view === 'emergency' && emergencyData && (
            <motion.div key="emergency" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <div className="mb-5 flex items-center gap-3">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(239,68,68,0.15)', border: '0.5px solid rgba(239,68,68,0.35)' }}
                >
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </motion.div>
                <div>
                  <div className="text-red-400 text-[10px] font-black uppercase tracking-[0.2em]" style={HEADING}>Emergency Mode Active</div>
                  <div className="text-[#F8FAFC] text-sm font-semibold" style={BODY}>{emergencyData.ownerName}'s Medical ID</div>
                </div>
              </div>

              {emergencyData.simulated && (
                <div className="mb-3 px-3 py-2 rounded-lg text-[11px] text-[#C0C0C0]/60"
                  style={{ border: '0.5px solid rgba(192,192,192,0.1)', background: 'rgba(192,192,192,0.04)' }}>
                  [DEV MODE] ICE contacts alerted (simulated). Check System Logs.
                </div>
              )}

              <GlassPanel className="mb-4 space-y-4" style={{ borderColor: 'rgba(239,68,68,0.2)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <Heart className="w-4 h-4 text-red-400" />
                  <span className="text-xs font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>Medical Information</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl text-center"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '0.5px solid rgba(239,68,68,0.2)' }}>
                    <div className="text-[10px] text-red-400/50 uppercase tracking-widest mb-1" style={BODY}>Blood Type</div>
                    <div className="text-2xl font-black text-red-400">{emergencyData.bloodType || 'N/A'}</div>
                  </div>
                  <div className="p-3 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.06)' }}>
                    <div className="text-[10px] text-[#C0C0C0]/40 uppercase tracking-widest mb-1" style={BODY}>Allergies</div>
                    <div className="text-xs font-semibold text-[#F8FAFC]" style={BODY}>{emergencyData.allergies || 'None listed'}</div>
                  </div>
                </div>
                {emergencyData.criticalInfo && (
                  <div className="p-3 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.06)' }}>
                    <div className="text-[10px] text-[#C0C0C0]/40 uppercase tracking-widest mb-1" style={BODY}>Critical Info</div>
                    <div className="text-xs text-[#F8FAFC] leading-relaxed" style={BODY}>{emergencyData.criticalInfo}</div>
                  </div>
                )}
              </GlassPanel>

              <GlassPanel className="mb-4">
                <div className="text-[10px] text-[#C0C0C0]/35 uppercase tracking-widest mb-3" style={BODY}>ICE Contacts (Alerted)</div>
                <div className="space-y-2">
                  {emergencyData.iceContacts?.map((c, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl"
                      style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                      <div>
                        <div className="text-sm font-semibold text-[#F8FAFC]" style={BODY}>{c.name}</div>
                        <div className="text-xs text-[#C0C0C0]/40" style={BODY}>{c.relation}</div>
                      </div>
                      <a
                        href={`tel:${c.phone}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-green-400"
                        style={{ background: 'rgba(34,197,94,0.08)', border: '0.5px solid rgba(34,197,94,0.2)', fontFamily: 'Montserrat, sans-serif' }}
                      >
                        <Phone className="w-3 h-3" /> Call
                      </a>
                    </div>
                  ))}
                </div>
              </GlassPanel>

              <ActionButton onClick={() => { window.location.href = 'tel:112'; }} color="red" size="lg">
                <div className="flex items-center justify-center gap-2">
                  <Phone className="w-5 h-5" />
                  Call Emergency Services (112 / 911)
                </div>
              </ActionButton>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-10 text-center text-[10px] text-[#C0C0C0]/20 tracking-[0.25em] uppercase" style={BODY}>
          ROKNE Secure Vehicle System · Privacy Protected
        </div>
      </div>
    </div>
  );
}
