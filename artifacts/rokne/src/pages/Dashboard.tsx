import React from 'react';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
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
  MapPin, Activity, Bell, Mic, Lock, AlertTriangle, Shield
} from 'lucide-react';
import { motion } from 'framer-motion';

export function Dashboard() {
  const { userId, logout } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    logout();
    setLocation('/register');
  };

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(userId || '', { query: { enabled: !!userId } });
  const { data: vehicles } = useGetUserVehicles(userId || '', { query: { enabled: !!userId } });
  const { data: contacts } = useGetEmergencyContacts(userId || '', { query: { enabled: !!userId } });
  const { data: medical } = useGetMedicalId(userId || '', { query: { enabled: !!userId } });
  const { data: permissions } = useGetPermissions(userId || '', { query: { enabled: !!userId } });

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

  return (
    <div className="min-h-screen pb-24 relative z-10">
      
      {/* Background Image Image from Requirements */}
      <img 
        src={`${import.meta.env.BASE_URL}images/bg-abstract.png`} 
        alt="Background" 
        className="fixed inset-0 w-full h-full object-cover opacity-20 pointer-events-none mix-blend-screen"
      />

      {/* Navbar */}
      <nav className="border-b border-white/5 bg-background/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-primary" />
            <span className="font-bold text-lg tracking-widest text-white">ROKNE</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-300 hidden sm:inline-block">ID: {profile.id.substring(0,8)}...</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-white">
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 relative z-20">
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {profile.name.split(' ')[0]}</h1>
          <p className="text-muted-foreground">Your active safety systems are currently online and monitoring.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT COLUMN: Shield & Vehicle */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Main Shield Status */}
            <GlassCard className="border-primary/30 shadow-[0_0_50px_rgba(6,182,212,0.1)] relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity duration-700 pointer-events-none">
                <ShieldCheck className="w-48 h-48 text-primary" />
              </div>
              
              <div className="flex items-start gap-5 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/30">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 3 }}
                  >
                    <div className="w-4 h-4 rounded-full bg-primary shadow-[0_0_15px_rgba(6,182,212,1)]" />
                  </motion.div>
                </div>
                <div>
                  <div className="text-primary text-sm font-bold tracking-widest uppercase mb-1">System Status</div>
                  <h2 className="text-4xl font-black text-white mb-2 tracking-tight">ACTIVE</h2>
                  <p className="text-slate-400 text-sm max-w-md">Telemetry, motion, and environmental sensors are engaged. Monitoring for critical impact events.</p>
                </div>
              </div>
            </GlassCard>

            {/* Vehicle Profile */}
            <GlassCard>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/5 rounded-lg text-white"><Car className="w-5 h-5" /></div>
                  <h3 className="text-lg font-semibold text-white">Vehicle Node</h3>
                </div>
              </div>
              
              {primaryVehicle ? (
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="p-4 rounded-xl bg-black/20 border border-white/5">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Plate Number</div>
                    <div className="text-2xl font-mono text-white tracking-wider">{primaryVehicle.plateNumber}</div>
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
                      <span className="text-xs font-mono text-primary truncate max-w-[120px]">{primaryVehicle.rokneId}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 border border-dashed border-white/10 rounded-xl">
                  <Car className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-muted-foreground">No vehicle assigned.</p>
                </div>
              )}
            </GlassCard>

          </div>

          {/* RIGHT COLUMN: Modules */}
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
                    <span className="font-bold text-destructive text-lg">{medical.bloodType || 'N/A'}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                    <span className="block text-xs text-muted-foreground uppercase tracking-wider mb-1">Critical Info</span>
                    <span className="text-sm font-mono text-emerald-500/70 block break-words leading-relaxed">
                      {/* Fake Encrypted representation */}
                      {medical.criticalInfo ? "*************************\n********" : "No data"}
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
              <div className="space-y-3">
                {contacts && contacts.length > 0 ? contacts.map((c, i) => (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-black/20 border border-white/5">
                    <div>
                      <div className="text-sm font-semibold text-white">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.relation}</div>
                    </div>
                    <div className="text-sm font-mono text-slate-300">{c.phone}</div>
                  </div>
                )) : (
                   <p className="text-sm text-muted-foreground">No contacts found.</p>
                )}
              </div>
            </GlassCard>

            {/* Permissions */}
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
                    <div key={mod.key} className="flex items-center justify-between p-2 rounded hover:bg-white/5 transition-colors">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className={`text-sm ${active ? 'text-white' : 'text-muted-foreground'}`}>{mod.label}</span>
                      </div>
                      <div className="flex items-center">
                        {active ? (
                          <span className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-destructive/70" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>

          </div>
        </div>
      </main>
    </div>
  );
}
