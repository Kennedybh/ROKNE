import React, { useState, useEffect } from 'react';
import { useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone, MessageSquare, AlertTriangle, Car, Heart,
  ShieldCheck, Zap, Lightbulb, DoorOpen, Wind, ArrowLeft
} from 'lucide-react';
import { useGetBystanderInfo, useBystanderPing, useBystanderEmergency } from '@workspace/api-client-react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function PulseButton({
  children,
  onClick,
  color = 'primary',
  disabled = false,
  size = 'md',
}: {
  children: React.ReactNode;
  onClick: () => void;
  color?: 'primary' | 'orange' | 'red' | 'green';
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const colorMap = {
    primary: { bg: 'rgba(6,182,212,0.12)', border: 'rgba(6,182,212,0.4)', glow: 'rgba(6,182,212,0.3)', text: '#06B6D4' },
    orange: { bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.4)', glow: 'rgba(249,115,22,0.3)', text: '#f97316' },
    red: { bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.5)', glow: 'rgba(239,68,68,0.35)', text: '#ef4444' },
    green: { bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.4)', glow: 'rgba(34,197,94,0.3)', text: '#22c55e' },
  };

  const sizeClass = { sm: 'py-2.5 px-4 text-xs', md: 'py-3 px-5 text-sm', lg: 'py-4 px-6 text-base' }[size];
  const c = colorMap[color];

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      animate={{
        boxShadow: disabled
          ? 'none'
          : [`0 0 0px ${c.glow}`, `0 0 20px ${c.glow}`, `0 0 0px ${c.glow}`],
      }}
      transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
      onClick={onClick}
      disabled={disabled}
      className={`w-full ${sizeClass} rounded-xl font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        color: c.text,
        backdropFilter: 'blur(8px)',
      }}
    >
      {children}
    </motion.button>
  );
}

function GlassSection({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-2xl p-5 ${className}`}
      style={{
        background: 'rgba(15,23,42,0.7)',
        backdropFilter: 'blur(20px)',
        border: '0.5px solid rgba(255,255,255,0.08)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

type PingEventType = 'message' | 'blocked_exit' | 'lights_on' | 'window_open';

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
        bloodType: data.bloodType,
        allergies: data.allergies,
        criticalInfo: data.criticalInfo,
        ownerName: data.ownerName,
        iceContacts: data.iceContacts,
        simulated: data.simulated,
      });
      setView('emergency');
    } catch {
      setStatusSent('Emergency alert failed. Please call 112/911 directly.');
      setTimeout(() => setStatusSent(null), 5000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
          className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (isError || !info) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center px-6 text-center">
        <AlertTriangle className="w-12 h-12 text-orange-400 mb-4" />
        <h1 className="text-xl font-bold text-white mb-2">Vehicle Not Found</h1>
        <p className="text-slate-400 text-sm">This ROKNE tag is invalid or has been deactivated.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F172A] relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full opacity-10"
          style={{ background: 'radial-gradient(ellipse, #06B6D4 0%, transparent 70%)' }} />
        <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full opacity-5"
          style={{ background: 'radial-gradient(circle, #f97316 0%, transparent 70%)' }} />
      </div>

      {/* Toast */}
      <AnimatePresence>
        {statusSent && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-medium text-white text-center"
            style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid rgba(6,182,212,0.4)', backdropFilter: 'blur(20px)' }}
          >
            {statusSent}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-md mx-auto px-4 py-6 relative z-10">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="text-primary text-xs font-bold tracking-[0.2em] uppercase">ROKNE Secure Vehicle Connection</span>
          </div>

          <GlassSection>
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.3)' }}>
                <Car className="w-7 h-7 text-primary" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-primary/60 uppercase tracking-widest mb-0.5">Plate Number</div>
                <div className="text-2xl font-mono font-black text-white tracking-widest">{info.plateNumber}</div>
                <div className="text-sm text-slate-400 mt-0.5">
                  {info.color} {info.year} {info.make} {info.model}
                </div>
              </div>
            </div>
          </GlassSection>
        </div>

        <AnimatePresence mode="wait">
          {view === 'main' && (
            <motion.div key="main" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>

              {/* Secure Contact */}
              <GlassSection className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Secure Contact</span>
                  <span className="ml-auto text-[10px] text-slate-500 uppercase tracking-wider">Numbers hidden</span>
                </div>
                <PulseButton onClick={() => setView('contact')} color="primary">
                  <div className="flex items-center justify-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Send Message or Start Masked Call
                  </div>
                </PulseButton>
              </GlassSection>

              {/* Vehicle Status */}
              <GlassSection className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Vehicle Status</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'blocked_exit' as PingEventType, icon: DoorOpen, label: 'Blocked Exit', color: 'orange' as const },
                    { id: 'lights_on' as PingEventType, icon: Lightbulb, label: 'Lights On', color: 'primary' as const },
                    { id: 'window_open' as PingEventType, icon: Wind, label: 'Window Open', color: 'green' as const },
                  ].map(({ id, icon: Icon, label, color }) => (
                    <PulseButton key={id} onClick={() => handlePing(id)} color={color} size="sm" disabled={isPinging}>
                      <div className="flex flex-col items-center gap-1.5">
                        <Icon className="w-5 h-5" />
                        <span className="text-[10px] leading-tight text-center">{label}</span>
                      </div>
                    </PulseButton>
                  ))}
                </div>
              </GlassSection>

              {/* Emergency Scan */}
              <GlassSection>
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="font-semibold text-red-400 text-sm">Emergency Scan</span>
                </div>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                  Witnessed an accident? This reveals the owner's Medical ID and alerts all ICE contacts immediately.
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  animate={{ boxShadow: ['0 0 0px rgba(239,68,68,0)', '0 0 30px rgba(239,68,68,0.4)', '0 0 0px rgba(239,68,68,0)'] }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                  onClick={handleEmergency}
                  disabled={isEmergency}
                  className="w-full py-4 rounded-xl font-black text-sm tracking-wider uppercase cursor-pointer disabled:opacity-40"
                  style={{
                    background: 'rgba(239,68,68,0.15)',
                    border: '1px solid rgba(239,68,68,0.5)',
                    color: '#ef4444',
                  }}
                >
                  {isEmergency ? 'Alerting…' : '⚠ EMERGENCY SCAN — ACCIDENT WITNESSED'}
                </motion.button>
              </GlassSection>
            </motion.div>
          )}

          {view === 'contact' && (
            <motion.div key="contact" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <button
                onClick={() => setView('main')}
                className="flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>

              <GlassSection className="space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Secure Message</span>
                </div>
                <p className="text-xs text-slate-400">Your identity is protected. The owner will receive a masked notification.</p>

                <div>
                  <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1.5">Your Message</label>
                  <textarea
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Hi, I noticed something about your vehicle..."
                    className="w-full min-h-[100px] rounded-xl bg-black/30 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 resize-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1.5">Your Phone (optional, for callback)</label>
                  <input
                    type="tel"
                    value={bystanderPhone}
                    onChange={(e) => setBystanderPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className="w-full h-11 rounded-xl bg-black/30 border border-white/10 px-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50"
                  />
                </div>

                <PulseButton
                  onClick={() => { if (msgText.trim()) { handlePing('message', msgText); setView('main'); setMsgText(''); } }}
                  disabled={!msgText.trim() || isPinging}
                  color="primary"
                >
                  <div className="flex items-center justify-center gap-2">
                    <Phone className="w-4 h-4" />
                    Send Secure Message
                  </div>
                </PulseButton>
              </GlassSection>
            </motion.div>
          )}

          {view === 'emergency' && emergencyData && (
            <motion.div key="emergency" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <div className="mb-4 flex items-center gap-2">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)' }}
                >
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </motion.div>
                <div>
                  <div className="text-red-400 text-xs font-bold uppercase tracking-wider">Emergency Mode Active</div>
                  <div className="text-white text-sm font-semibold">{emergencyData.ownerName}'s Medical ID</div>
                </div>
              </div>

              {emergencyData.simulated && (
                <div className="mb-3 px-3 py-2 rounded-lg text-xs text-primary border border-primary/20 bg-primary/5">
                  [DEV MODE] ICE contacts alerted (simulated). Check System Logs.
                </div>
              )}

              <GlassSection className="mb-4 space-y-4" style={{ borderColor: 'rgba(239,68,68,0.3)' } as React.CSSProperties}>
                <div className="flex items-center gap-2 mb-2">
                  <Heart className="w-4 h-4 text-red-400" />
                  <span className="font-semibold text-white text-sm">Medical Information</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
                    <div className="text-[10px] text-red-400/60 uppercase tracking-widest mb-1">Blood Type</div>
                    <div className="text-2xl font-black text-red-400">{emergencyData.bloodType || 'N/A'}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Allergies</div>
                    <div className="text-sm font-semibold text-white">{emergencyData.allergies || 'None listed'}</div>
                  </div>
                </div>

                {emergencyData.criticalInfo && (
                  <div className="p-3 rounded-xl bg-black/20 border border-white/5">
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Critical Info</div>
                    <div className="text-sm text-white leading-relaxed">{emergencyData.criticalInfo}</div>
                  </div>
                )}
              </GlassSection>

              <GlassSection className="mb-4">
                <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-3">ICE Contacts (Alerted)</div>
                <div className="space-y-2">
                  {emergencyData.iceContacts?.map((c, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5">
                      <div>
                        <div className="text-sm font-semibold text-white">{c.name}</div>
                        <div className="text-xs text-slate-400">{c.relation}</div>
                      </div>
                      <a
                        href={`tel:${c.phone}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-green-400"
                        style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}
                      >
                        <Phone className="w-3 h-3" /> Call
                      </a>
                    </div>
                  ))}
                </div>
              </GlassSection>

              <PulseButton onClick={() => { window.location.href = 'tel:112'; }} color="red" size="lg">
                <div className="flex items-center justify-center gap-2">
                  <Phone className="w-5 h-5" />
                  Call Emergency Services (112 / 911)
                </div>
              </PulseButton>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 text-center text-[10px] text-slate-600 tracking-wider">
          ROKNE SECURE VEHICLE SYSTEM · PRIVACY PROTECTED
        </div>
      </div>
    </div>
  );
}
