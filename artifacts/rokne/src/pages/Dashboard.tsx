import React, { useState, useEffect } from 'react';
import { useAuth } from '@/store/auth-context';
import { useLocation, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import {
  useGetUserProfile,
  useGetUserVehicles,
  useGetEmergencyContacts,
  useGetMedicalId,
  useGetPermissions,
  PermissionStatus
} from '@workspace/api-client-react';
import { GlassCard } from '@/components/ui/glass-card';
import {
  ShieldCheck, Car, Heart, Phone, LogOut, Plus,
  MapPin, Activity, Bell, Mic, Lock, AlertTriangle, Shield,
  QrCode, Copy, Check, Terminal, ChevronDown, ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const HEADING = { fontFamily: 'Montserrat, sans-serif' };
const BODY = { fontFamily: 'Inter, sans-serif' };

export function Dashboard() {
  const { userId, crashSecret, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [qrExpanded, setQrExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(false);

  const handleLogout = () => { logout(); setLocation('/register'); };

  /* Welcome toast on first dashboard visit (fallback if register flow missed it) */
  useEffect(() => {
    const key = `rokne_welcomed_${userId}`;
    if (!userId || localStorage.getItem(key)) return;
    localStorage.setItem(key, 'true');
    setTimeout(() => {
      toast({
        title: '🔐  Privacy Shield Active',
        description: 'Welcome to ROKNE. Your vehicle privacy and crash protection system is online.',
        duration: 6500,
      });
    }, 1500);
  }, [userId]);

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(userId || '');
  const { data: vehicles } = useGetUserVehicles(userId || '');
  const { data: contacts } = useGetEmergencyContacts(userId || '');
  const { data: medical } = useGetMedicalId(userId || '');
  const { data: permissions } = useGetPermissions(userId || '');
  const { data: systemLogs, refetch: refetchLogs } = useQuery({
    queryKey: ['user-logs', userId],
    queryFn: async () => {
      const res = await fetch(`/api/users/${userId}/logs?limit=30`, {
        headers: crashSecret ? { 'X-Crash-Secret': crashSecret } : {},
      });
      if (!res.ok) throw new Error('Failed to fetch logs');
      return res.json() as Promise<{ id: string; type: string; to: string; message: string; createdAt: string }[]>;
    },
    enabled: logsExpanded && !!userId && !!crashSecret,
  });

  if (isProfileLoading || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#020617' }}>
        <motion.div
          animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-[#C0C0C0]"
        >
          <Shield className="w-16 h-16" />
        </motion.div>
      </div>
    );
  }

  const primaryVehicle = vehicles?.[0];
  const domain = typeof window !== 'undefined' ? window.location.origin : '';
  const roknePath = primaryVehicle ? `${BASE}/v/${primaryVehicle.rokneId}` : null;
  const qrUrl = roknePath ? `${domain}${roknePath}` : null;

  const handleCopyLink = async () => {
    if (!qrUrl) return;
    await navigator.clipboard.writeText(qrUrl);
    setCopied(true);
    toast({ title: 'Link copied', description: 'ROKNE Tag URL copied to clipboard.' });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen pb-24 relative" style={{ background: '#020617' }}>

      {/* Navbar */}
      <nav
        className="sticky top-0 z-50 border-b"
        style={{
          background: 'rgba(15,23,42,0.8)',
          backdropFilter: 'blur(15px)',
          borderBottomColor: 'rgba(255,255,255,0.06)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(192,192,192,0.08)', border: '0.5px solid rgba(192,192,192,0.2)' }}>
              <ShieldCheck className="w-4 h-4 text-[#C0C0C0]" />
            </div>
            <span className="font-black text-sm tracking-[0.2em] text-[#F8FAFC] uppercase" style={HEADING}>ROKNE</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="text-[10px] font-mono text-[#C0C0C0]/40 hidden sm:block tracking-widest">{profile.id.substring(0, 8)}…</span>
            <div className="hidden sm:flex items-center gap-3 border-r pr-4" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
              <Link href="/privacy" className="text-xs text-[#C0C0C0]/50 hover:text-[#C0C0C0] transition-colors" style={BODY}>Privacy</Link>
              <Link href="/terms" className="text-xs text-[#C0C0C0]/50 hover:text-[#C0C0C0] transition-colors" style={BODY}>Terms</Link>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs text-[#C0C0C0]/50 hover:text-[#C0C0C0] transition-colors"
              style={BODY}
            >
              <LogOut className="w-3.5 h-3.5" />
              Disconnect
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 relative space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-[#F8FAFC] tracking-[0.08em] uppercase mb-1" style={HEADING}>
            Welcome, {profile.name.split(' ')[0]}
          </h1>
          <p className="text-[#C0C0C0]/50 text-xs tracking-wider" style={BODY}>Safety systems online · Monitoring active</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 space-y-6">

            {/* System Status */}
            <GlassCard>
              <div className="flex items-start gap-5">
                {/* Cyan status dot — the only cyan usage */}
                <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(192,192,192,0.06)', border: '0.5px solid rgba(192,192,192,0.15)' }}>
                  <motion.div
                    animate={{ opacity: [1, 0.4, 1] }}
                    transition={{ repeat: Infinity, duration: 2.5 }}
                    className="dot-cyan"
                  />
                </div>
                <div>
                  <div className="text-[10px] font-black text-[#C0C0C0]/50 tracking-[0.35em] uppercase mb-1.5" style={HEADING}>
                    System Status
                  </div>
                  <h2 className="text-4xl font-black text-[#F8FAFC] mb-2 tracking-[0.1em] uppercase" style={HEADING}>ACTIVE</h2>
                  <p className="text-[#C0C0C0]/60 text-sm max-w-md leading-relaxed" style={BODY}>
                    Telemetry, motion, and environmental sensors engaged. Monitoring for critical impact events.
                  </p>
                </div>
              </div>
            </GlassCard>

            {/* Vehicle Node */}
            <GlassCard>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg" style={{ background: 'rgba(192,192,192,0.06)', border: '0.5px solid rgba(192,192,192,0.12)' }}>
                  <Car className="w-4 h-4 text-[#C0C0C0]" />
                </div>
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-[0.15em] uppercase" style={HEADING}>Vehicle Node</h3>
              </div>
              {primaryVehicle ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.06)' }}>
                    <div className="text-[10px] font-semibold text-[#C0C0C0]/50 uppercase tracking-wider mb-1" style={BODY}>Plate Number</div>
                    <div className="text-3xl font-mono text-[#F8FAFC] tracking-widest font-black">{primaryVehicle.plateNumber}</div>
                  </div>
                  <div className="p-4 rounded-xl space-y-3" style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.06)' }}>
                    <div className="flex justify-between pb-2" style={{ borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}>
                      <span className="text-xs text-[#C0C0C0]/50" style={BODY}>Make / Model</span>
                      <span className="text-xs font-semibold text-[#F8FAFC]" style={BODY}>{primaryVehicle.make} {primaryVehicle.model}</span>
                    </div>
                    <div className="flex justify-between pb-2" style={{ borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}>
                      <span className="text-xs text-[#C0C0C0]/50" style={BODY}>Color / Year</span>
                      <span className="text-xs font-semibold text-[#F8FAFC]" style={BODY}>{primaryVehicle.color} {primaryVehicle.year}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-[#C0C0C0]/50" style={BODY}>ROKNE-ID</span>
                      <span className="text-[10px] font-mono text-[#C0C0C0]/70 truncate max-w-[120px]">{primaryVehicle.rokneId}</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* ── Action Card: No Vehicles ── */
                <button
                  onClick={() => setLocation('/register-vehicle')}
                  className="w-full text-left"
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                >
                  <div className="p-6 rounded-xl flex items-center gap-5 transition-all group hover:border-[rgba(34,211,238,0.25)]"
                    style={{ background: 'rgba(34,211,238,0.03)', border: '1px dashed rgba(34,211,238,0.2)' }}>
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(34,211,238,0.06)', border: '0.5px solid rgba(34,211,238,0.15)' }}>
                      <Car className="w-6 h-6 text-[#22D3EE]/60" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-black text-sm text-[#F8FAFC] tracking-wider uppercase mb-1 group-hover:text-[#22D3EE] transition-colors" style={HEADING}>
                        No Vehicles Protected
                      </h4>
                      <p className="text-xs text-[#C0C0C0]/50 leading-relaxed" style={BODY}>
                        Register your vehicle to generate a secure ROKNE QR Tag for your windscreen.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg flex-shrink-0 text-[11px] font-bold tracking-wider uppercase"
                      style={{ background: '#22D3EE', color: '#020617', fontFamily: 'Montserrat, sans-serif' }}>
                      <Plus className="w-3 h-3" /> Register
                    </div>
                  </div>
                </button>
              )}
            </GlassCard>

            {/* ROKNE Tag / QR Code */}
            {primaryVehicle && qrUrl && (
              <GlassCard>
                <button onClick={() => setQrExpanded(!qrExpanded)} className="w-full flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg" style={{ background: 'rgba(192,192,192,0.06)', border: '0.5px solid rgba(192,192,192,0.12)' }}>
                      <QrCode className="w-4 h-4 text-[#C0C0C0]" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-sm font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>ROKNE Tag</h3>
                      <p className="text-[11px] text-[#C0C0C0]/40" style={BODY}>Printable QR · Bystander access</p>
                    </div>
                  </div>
                  <div className="text-[#C0C0C0]/30 group-hover:text-[#C0C0C0] transition-colors">
                    {qrExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>
                <AnimatePresence>
                  {qrExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-6 flex flex-col sm:flex-row gap-6 items-center">
                        <div className="p-4 rounded-xl bg-white flex-shrink-0">
                          <QRCodeSVG value={qrUrl} size={160} level="H" includeMargin={false} bgColor="#FFFFFF" fgColor="#0F172A" />
                        </div>
                        <div className="flex-1 space-y-3 w-full">
                          <div>
                            <div className="text-[10px] text-[#C0C0C0]/40 uppercase tracking-wider mb-1" style={BODY}>QR Points To</div>
                            <div className="text-[11px] font-mono text-[#C0C0C0]/70 break-all px-3 py-2 rounded-lg"
                              style={{ background: 'rgba(192,192,192,0.05)', border: '0.5px solid rgba(192,192,192,0.12)' }}>
                              {qrUrl}
                            </div>
                          </div>
                          <p className="text-xs text-[#C0C0C0]/40 leading-relaxed" style={BODY}>
                            Scan to open the Zero-App Bystander Portal. Owner identity and phone number are never exposed.
                          </p>
                          <button
                            onClick={handleCopyLink}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all"
                            style={{
                              background: copied ? 'rgba(34,197,94,0.1)' : 'rgba(192,192,192,0.08)',
                              border: copied ? '0.5px solid rgba(34,197,94,0.3)' : '0.5px solid rgba(192,192,192,0.2)',
                              color: copied ? '#22c55e' : '#C0C0C0',
                              fontFamily: 'Inter, sans-serif',
                            }}
                          >
                            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {copied ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </GlassCard>
            )}

            {/* System Logs */}
            <GlassCard>
              <button
                onClick={() => { setLogsExpanded(!logsExpanded); if (!logsExpanded) refetchLogs(); }}
                className="w-full flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ background: 'rgba(52,211,153,0.06)', border: '0.5px solid rgba(52,211,153,0.15)' }}>
                    <Terminal className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-sm font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>System Logs</h3>
                    <p className="text-[11px] text-emerald-400/50" style={BODY}>Development Mode · Simulated messages</p>
                  </div>
                </div>
                <div className="text-[#C0C0C0]/30 group-hover:text-[#C0C0C0] transition-colors">
                  {logsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>
              <AnimatePresence>
                {logsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 space-y-2 max-h-80 overflow-y-auto">
                      {systemLogs && systemLogs.length > 0 ? systemLogs.map((log) => (
                        <div key={log.id} className="p-3 rounded-lg font-mono text-xs"
                          style={{ background: 'rgba(0,0,0,0.25)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${log.type === 'sms' ? 'bg-white/5 text-[#C0C0C0]' : 'bg-emerald-500/10 text-emerald-400'}`}>
                              {log.type}
                            </span>
                            <span className="text-[#C0C0C0]/30">{new Date(log.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <div className="text-[#C0C0C0]/40 mb-0.5">→ {log.to}</div>
                          <div className="text-[#F8FAFC] leading-relaxed">{log.message}</div>
                        </div>
                      )) : (
                        <div className="text-center py-6 text-[#C0C0C0]/30 text-xs" style={BODY}>
                          No logs yet. Trigger a crash alert or bystander ping.
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </GlassCard>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">

            {/* Medical ID */}
            <GlassCard>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-400" />
                  <h3 className="text-sm font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>Medical ID</h3>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider text-emerald-400"
                  style={{ background: 'rgba(52,211,153,0.06)', border: '0.5px solid rgba(52,211,153,0.15)' }}>
                  <Lock className="w-2.5 h-2.5" /> Encrypted
                </div>
              </div>
              {medical ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-lg"
                    style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <span className="text-xs text-[#C0C0C0]/50" style={BODY}>Blood Type</span>
                    <span className="font-black text-rose-400 text-xl">{medical.bloodType || 'N/A'}</span>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <span className="block text-[10px] text-[#C0C0C0]/40 uppercase tracking-wider mb-1" style={BODY}>Critical Info</span>
                    <span className="text-xs font-mono text-emerald-500/50 break-words leading-relaxed">
                      {medical.criticalInfo ? '████████████████████████' : 'No data'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#C0C0C0]/40" style={BODY}>Medical ID not configured.</p>
              )}
            </GlassCard>

            {/* ICE Contacts */}
            <GlassCard>
              <div className="flex items-center gap-2 mb-4">
                <Phone className="w-4 h-4 text-[#C0C0C0]" />
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>ICE Network</h3>
              </div>
              <div className="space-y-2">
                {contacts && contacts.length > 0 ? contacts.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-lg"
                    style={{ background: 'rgba(0,0,0,0.2)', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <div>
                      <div className="text-sm font-semibold text-[#F8FAFC]" style={BODY}>{c.name}</div>
                      <div className="text-xs text-[#C0C0C0]/40" style={BODY}>{c.relation}</div>
                    </div>
                    <div className="text-[10px] font-mono text-[#C0C0C0]/50">{c.phone}</div>
                  </div>
                )) : (
                  /* ── Warning Card: No ICE Contacts ── */
                  <button
                    onClick={() => setLocation('/emergency-contacts')}
                    className="w-full text-left"
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                  >
                    <div className="p-4 rounded-xl flex items-center gap-4"
                      style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.2)' }}>
                      <AlertTriangle className="w-5 h-5 flex-shrink-0" style={{ color: '#f87171' }} />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-[#f87171] tracking-wider uppercase mb-0.5" style={HEADING}>
                          Kinetic Guardian Inactive
                        </p>
                        <p className="text-[11px] text-[#C0C0C0]/50" style={BODY}>
                          No ICE contacts. Tap to add emergency contacts.
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg flex-shrink-0"
                        style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', fontFamily: 'Montserrat, sans-serif', border: '1px solid rgba(239,68,68,0.2)' }}>
                        Add
                      </span>
                    </div>
                  </button>
                )}
              </div>
            </GlassCard>

            {/* Sensor Modules */}
            <GlassCard>
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4 text-[#C0C0C0]" />
                <h3 className="text-sm font-black text-[#F8FAFC] tracking-[0.12em] uppercase" style={HEADING}>Sensor Modules</h3>
              </div>
              <div className="space-y-1">
                {[
                  { key: 'location', label: 'Location Tracking', icon: MapPin },
                  { key: 'motion', label: 'Motion & G-Force', icon: Activity },
                  { key: 'notifications', label: 'Alert Network', icon: Bell },
                  { key: 'microphone', label: 'Acoustic Impact', icon: Mic },
                ].map(mod => {
                  const status = permissions?.[mod.key as keyof typeof permissions];
                  const active = status === PermissionStatus.granted;
                  const Icon = mod.icon;
                  return (
                    <div key={mod.key} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white/[0.03] transition-colors">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${active ? 'text-[#C0C0C0]' : 'text-[#C0C0C0]/25'}`} />
                        <span className={`text-xs ${active ? 'text-[#F8FAFC]' : 'text-[#C0C0C0]/35'}`} style={BODY}>{mod.label}</span>
                      </div>
                      {active ? (
                        <motion.div
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ repeat: Infinity, duration: 2.5 }}
                          className="dot-cyan"
                          style={{ width: 6, height: 6 }}
                        />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500/50" />
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassCard>

          </div>
        </div>

        <footer className="mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3"
          style={{ borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
          <p className="text-[10px] text-[#C0C0C0]/20 tracking-widest uppercase" style={BODY}>© 2026 ROKNE Vehicle Privacy & Active Safety</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="text-xs text-[#C0C0C0]/30 hover:text-[#C0C0C0] transition-colors" style={BODY}>Privacy Policy</Link>
            <span className="text-[#C0C0C0]/15 text-xs">·</span>
            <Link href="/terms" className="text-xs text-[#C0C0C0]/30 hover:text-[#C0C0C0] transition-colors" style={BODY}>Terms of Service</Link>
          </div>
        </footer>

      </main>
    </div>
  );
}
