import React, { useState } from 'react';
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
import { Button } from '@/components/ui/button';
import {
  ShieldCheck, Car, Heart, Phone, LogOut,
  MapPin, Activity, Bell, Mic, Lock, AlertTriangle, Shield,
  QrCode, Copy, Check, Terminal, ChevronDown, ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function Dashboard() {
  const { userId, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [qrExpanded, setQrExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(false);

  const handleLogout = () => {
    logout();
    setLocation('/register');
  };

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(userId || '');
  const { data: vehicles } = useGetUserVehicles(userId || '');
  const { data: contacts } = useGetEmergencyContacts(userId || '');
  const { data: medical } = useGetMedicalId(userId || '');
  const { data: permissions } = useGetPermissions(userId || '');
  const { data: systemLogs, refetch: refetchLogs } = useQuery({
    queryKey: ['user-logs', userId],
    queryFn: async () => {
      const res = await fetch(`/api/users/${userId}/logs?limit=30`);
      if (!res.ok) throw new Error('Failed to fetch logs');
      return res.json() as Promise<{ id: string; type: string; to: string; message: string; createdAt: string }[]>;
    },
    enabled: logsExpanded && !!userId,
  });

  if (isProfileLoading || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-primary"
        >
          <Shield className="w-16 h-16" />
        </motion.div>
      </div>
    );
  }

  const primaryVehicle = vehicles?.[0];
  const roknePath = primaryVehicle ? `${BASE}/v/${primaryVehicle.rokneId}` : null;
  const domain = typeof window !== 'undefined' ? window.location.origin : '';
  const qrUrl = roknePath ? `${domain}${roknePath}` : null;

  const handleCopyLink = async () => {
    if (!qrUrl) return;
    await navigator.clipboard.writeText(qrUrl);
    setCopied(true);
    toast({ title: 'Link copied', description: 'ROKNE Tag URL copied to clipboard.' });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen pb-24 relative z-10">

      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full opacity-5"
          style={{ background: 'radial-gradient(ellipse, #06B6D4 0%, transparent 70%)' }} />
        <div className="absolute bottom-1/4 right-0 w-[400px] h-[400px] rounded-full opacity-4"
          style={{ background: 'radial-gradient(ellipse, #06B6D4 0%, transparent 70%)' }} />
        <div className="absolute inset-0"
          style={{ backgroundImage: 'linear-gradient(rgba(6,182,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.03) 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
      </div>

      {/* Navbar */}
      <nav className="border-b border-white/5 bg-[#0F172A]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ boxShadow: ['0 0 0px rgba(6,182,212,0)', '0 0 20px rgba(6,182,212,0.4)', '0 0 0px rgba(6,182,212,0)'] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center"
            >
              <ShieldCheck className="w-4 h-4 text-primary" />
            </motion.div>
            <span className="font-black text-lg tracking-widest text-white">ROKNE</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-xs font-mono text-primary/60 hidden sm:block">{profile.id.substring(0, 8)}…</span>
            <div className="hidden sm:flex items-center gap-3 border-r border-white/10 pr-4 mr-0">
              <Link href="/privacy" className="text-xs text-muted-foreground hover:text-white transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="text-xs text-muted-foreground hover:text-white transition-colors">
                Terms
              </Link>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-white">
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 relative z-20 space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Welcome back, {profile.name.split(' ')[0]}</h1>
          <p className="text-muted-foreground text-sm">Safety systems online · Monitoring active.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 space-y-6">

            {/* System Status */}
            <GlassCard className="border-primary/30 shadow-[0_0_60px_rgba(6,182,212,0.08)] relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                <ShieldCheck className="w-56 h-56 text-primary" />
              </div>
              <div className="flex items-start gap-5 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 flex-shrink-0">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 2.5 }}
                    className="w-4 h-4 rounded-full bg-primary shadow-[0_0_20px_rgba(6,182,212,1)]"
                  />
                </div>
                <div>
                  <div className="text-primary text-xs font-bold tracking-[0.3em] uppercase mb-1">System Status</div>
                  <h2 className="text-5xl font-black text-white mb-2 tracking-tight">ACTIVE</h2>
                  <p className="text-slate-400 text-sm max-w-md leading-relaxed">Telemetry, motion, and environmental sensors engaged. Monitoring for critical impact events.</p>
                </div>
              </div>
            </GlassCard>

            {/* Vehicle Node */}
            <GlassCard>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/5 rounded-lg text-white"><Car className="w-5 h-5" /></div>
                  <h3 className="text-lg font-semibold text-white">Vehicle Node</h3>
                </div>
              </div>
              {primaryVehicle ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-black/20 border border-white/5">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Plate Number</div>
                    <div className="text-3xl font-mono text-white tracking-widest font-black">{primaryVehicle.plateNumber}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-3">
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-sm text-muted-foreground">Make / Model</span>
                      <span className="text-sm font-semibold text-white">{primaryVehicle.make} {primaryVehicle.model}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-sm text-muted-foreground">Color / Year</span>
                      <span className="text-sm font-semibold text-white">{primaryVehicle.color} {primaryVehicle.year}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-sm text-muted-foreground">ROKNE-ID</span>
                      <span className="text-[10px] font-mono text-primary truncate max-w-[120px]">{primaryVehicle.rokneId}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 border border-dashed border-white/10 rounded-xl">
                  <Car className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-muted-foreground text-sm">No vehicle assigned.</p>
                </div>
              )}
            </GlassCard>

            {/* ROKNE Tag / QR Code */}
            {primaryVehicle && qrUrl && (
              <GlassCard>
                <button
                  onClick={() => setQrExpanded(!qrExpanded)}
                  className="w-full flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg border border-primary/20">
                      <QrCode className="w-5 h-5 text-primary" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-base font-semibold text-white">ROKNE Tag</h3>
                      <p className="text-xs text-muted-foreground">Printable QR · Bystander access</p>
                    </div>
                  </div>
                  <div className="text-slate-500 group-hover:text-white transition-colors">
                    {qrExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </button>

                <AnimatePresence>
                  {qrExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="pt-6 flex flex-col sm:flex-row gap-6 items-center">
                        <div className="p-4 rounded-2xl bg-white flex-shrink-0 shadow-[0_0_40px_rgba(6,182,212,0.2)]">
                          <QRCodeSVG
                            value={qrUrl}
                            size={160}
                            level="H"
                            includeMargin={false}
                            bgColor="#FFFFFF"
                            fgColor="#0F172A"
                          />
                        </div>
                        <div className="flex-1 space-y-3 w-full">
                          <div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">QR Points To</div>
                            <div className="text-xs font-mono text-primary break-all bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                              {qrUrl}
                            </div>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Scan to open the Zero-App Bystander Portal. Owner identity and phone number are never exposed.
                          </p>
                          <button
                            onClick={handleCopyLink}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                            style={{
                              background: copied ? 'rgba(34,197,94,0.1)' : 'rgba(6,182,212,0.1)',
                              border: copied ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(6,182,212,0.3)',
                              color: copied ? '#22c55e' : '#06B6D4',
                            }}
                          >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copied ? 'Copied!' : 'Copy Link'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </GlassCard>
            )}

            {/* System Logs (Dev Mode) */}
            <GlassCard>
              <button
                onClick={() => { setLogsExpanded(!logsExpanded); if (!logsExpanded) refetchLogs(); }}
                className="w-full flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                    <Terminal className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-base font-semibold text-white">System Logs</h3>
                    <p className="text-xs text-emerald-400/70">Development Mode · Simulated messages</p>
                  </div>
                </div>
                <div className="text-slate-500 group-hover:text-white transition-colors">
                  {logsExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </button>

              <AnimatePresence>
                {logsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 space-y-2 max-h-80 overflow-y-auto">
                      {systemLogs && systemLogs.length > 0 ? (
                        systemLogs.map((log) => (
                          <div key={log.id} className="p-3 rounded-xl bg-black/30 border border-white/5 font-mono text-xs">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${log.type === 'sms' ? 'bg-primary/10 text-primary' : 'bg-emerald-500/10 text-emerald-400'}`}>
                                {log.type}
                              </span>
                              <span className="text-slate-500">{new Date(log.createdAt).toLocaleTimeString()}</span>
                            </div>
                            <div className="text-slate-400 mb-0.5">→ {log.to}</div>
                            <div className="text-white leading-relaxed">{log.message}</div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-slate-500 text-xs">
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
                  <Heart className="w-5 h-5 text-destructive" />
                  <h3 className="font-semibold text-white">Medical ID</h3>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold tracking-wider">
                  <Lock className="w-3 h-3" /> Encrypted
                </div>
              </div>
              {medical ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 rounded-lg bg-black/20 border border-white/5">
                    <span className="text-sm text-muted-foreground">Blood Type</span>
                    <span className="font-black text-destructive text-xl">{medical.bloodType || 'N/A'}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                    <span className="block text-xs text-muted-foreground uppercase tracking-wider mb-1">Critical Info</span>
                    <span className="text-sm font-mono text-emerald-500/70 break-words leading-relaxed">
                      {medical.criticalInfo ? '████████████████████████' : 'No data'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Medical ID not configured.</p>
              )}
            </GlassCard>

            {/* ICE Contacts */}
            <GlassCard>
              <div className="flex items-center gap-2 mb-4">
                <Phone className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-white">ICE Network</h3>
              </div>
              <div className="space-y-2">
                {contacts && contacts.length > 0 ? contacts.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-black/20 border border-white/5">
                    <div>
                      <div className="text-sm font-semibold text-white">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.relation}</div>
                    </div>
                    <div className="text-xs font-mono text-slate-400">{c.phone}</div>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground">No contacts found.</p>
                )}
              </div>
            </GlassCard>

            {/* Sensor Modules */}
            <GlassCard>
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-white">Sensor Modules</h3>
              </div>
              <div className="space-y-2">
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
                    <div key={mod.key} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white/5 transition-colors">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className={`text-sm ${active ? 'text-white' : 'text-muted-foreground'}`}>{mod.label}</span>
                      </div>
                      {active ? (
                        <motion.div
                          animate={{ opacity: [1, 0.4, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                          className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(6,182,212,0.8)]"
                        />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-destructive/70" />
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassCard>

          </div>
        </div>

        <footer className="mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-muted-foreground/40">© 2026 ROKNE Vehicle Privacy & Active Safety</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4">
              Privacy Policy
            </Link>
            <span className="text-muted-foreground/30 text-xs">·</span>
            <Link href="/terms" className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4">
              Terms of Service
            </Link>
          </div>
        </footer>

      </main>
    </div>
  );
}
