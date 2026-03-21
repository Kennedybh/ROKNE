import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { useLocation } from 'wouter';
import {
  useRegisterUser,
  useUpsertEmergencyContacts,
  useAddVehicle,
  useUpsertMedicalId,
  useUpdatePermissions,
  PermissionStatus
} from '@workspace/api-client-react';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import {
  Shield, User, Phone, Car, Heart, Activity,
  MapPin, Bell, Mic, CheckCircle2, ChevronRight, Lock
} from 'lucide-react';

const TOTAL_STEPS = 5;

export function Register() {
  const { setUserId, setCrashSecret } = useAuth();
  const [, navigate] = useLocation();
  const [step, setStep] = useState(1);
  const [localUserId, setLocalUserId] = useState<string>('');
  const [localCrashSecret, setLocalCrashSecret] = useState<string>('');

  const { mutateAsync: registerUser, isPending: isRegistering } = useRegisterUser();
  const { mutateAsync: upsertContacts, isPending: isUpsertingContacts } = useUpsertEmergencyContacts();
  const { mutateAsync: addVehicle, isPending: isAddingVehicle } = useAddVehicle();
  const { mutateAsync: upsertMedical, isPending: isUpsertingMedical } = useUpsertMedicalId();
  const { mutateAsync: updatePermissions, isPending: isUpdatingPermissions } = useUpdatePermissions();

  const [profile, setProfile] = useState({ name: '', email: '', phone: '' });
  const [contacts, setContacts] = useState([
    { name: '', relation: '', phone: '' },
    { name: '', relation: '', phone: '' },
    { name: '', relation: '', phone: '' }
  ]);
  const [vehicle, setVehicle] = useState({ plateNumber: '', make: '', model: '', color: '', year: '' });
  const [medical, setMedical] = useState({ bloodType: '', allergies: '', criticalInfo: '' });
  const [permissions, setPermissions] = useState<{
    location: PermissionStatus;
    motion: PermissionStatus;
    notifications: PermissionStatus;
    microphone: PermissionStatus;
  }>({
    location: PermissionStatus.not_requested,
    motion: PermissionStatus.not_requested,
    notifications: PermissionStatus.not_requested,
    microphone: PermissionStatus.not_requested,
  });

  const handleNext = async () => {
    try {
      if (step === 1) {
        const res = await registerUser({ data: profile });
        setLocalUserId(res.id);
        const secret = (res as { id: string; crashSecret?: string }).crashSecret;
        if (secret) setLocalCrashSecret(secret);
        setStep(2);
      } else if (step === 2) {
        const validContacts = contacts.filter(c => c.name && c.phone);
        await upsertContacts({ userId: localUserId, data: { contacts: validContacts } });
        setStep(3);
      } else if (step === 3) {
        await addVehicle({
          userId: localUserId,
          data: { ...vehicle, year: vehicle.year ? parseInt(vehicle.year) : undefined }
        });
        setStep(4);
      } else if (step === 4) {
        await upsertMedical({ userId: localUserId, data: medical });
        setStep(5);
      } else if (step === 5) {
        await updatePermissions({ userId: localUserId, data: permissions });
        setUserId(localUserId);
        if (localCrashSecret) setCrashSecret(localCrashSecret);
        navigate('/');
      }
    } catch (error) {
      console.error('Step failed:', error);
    }
  };

  const isPending = isRegistering || isUpsertingContacts || isAddingVehicle || isUpsertingMedical || isUpdatingPermissions;

  const togglePermission = (key: keyof typeof permissions) => {
    setPermissions(prev => ({
      ...prev,
      [key]: prev[key] === PermissionStatus.granted ? PermissionStatus.not_requested : PermissionStatus.granted
    }));
  };

  return (
    <div className="min-h-screen flex flex-col items-center pt-16 pb-24 px-4 sm:px-6 relative z-10">

      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full opacity-5"
          style={{ background: 'radial-gradient(ellipse, #06B6D4 0%, transparent 70%)' }} />
        <div className="absolute inset-0"
          style={{ backgroundImage: 'linear-gradient(rgba(6,182,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.03) 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
      </div>

      <div className="mb-10 text-center flex flex-col items-center relative z-20">
        <motion.div
          animate={{ boxShadow: ['0 0 0px rgba(6,182,212,0)', '0 0 40px rgba(6,182,212,0.3)', '0 0 0px rgba(6,182,212,0)'] }}
          transition={{ repeat: Infinity, duration: 3 }}
          className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 border border-primary/20"
        >
          <Shield className="w-8 h-8 text-primary" />
        </motion.div>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">ROKNE Initialization</h1>
        <p className="text-muted-foreground text-sm max-w-md">Secure your vehicle profile and active safety modules.</p>

        <div className="flex items-center gap-2 mt-8">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <motion.div
              key={i}
              animate={{
                width: i + 1 <= step ? 32 : 16,
                backgroundColor: i + 1 <= step ? '#06B6D4' : 'rgba(255,255,255,0.1)',
              }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="h-2 rounded-full"
            />
          ))}
        </div>
      </div>

      <div className="w-full max-w-lg relative z-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <GlassCard>

              {/* STEP 1: USER PROFILE */}
              {step === 1 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-6">
                    <User className="text-primary w-5 h-5" />
                    <h2 className="text-xl font-semibold text-white">Identity Core</h2>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Full Name</label>
                      <Input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} placeholder="John Doe" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Secure Email</label>
                      <Input type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} placeholder="john@example.com" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Phone (Encrypted)</label>
                      <PhoneInput
                        value={profile.phone}
                        onChange={(e164) => setProfile({ ...profile, phone: e164 })}
                        placeholder="555 000 0000"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1.5">Stored in E.164 format · Encrypted at rest</p>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: ICE CONTACTS */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-6">
                    <Phone className="text-primary w-5 h-5" />
                    <h2 className="text-xl font-semibold text-white">ICE Network</h2>
                  </div>
                  <p className="text-xs text-muted-foreground mb-4">Add up to 3 In-Case-of-Emergency contacts. These will be securely stored.</p>
                  <div className="space-y-6">
                    {contacts.map((contact, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-white/5 bg-black/10 space-y-3">
                        <div className="text-xs text-primary font-semibold tracking-wider uppercase">Priority {idx + 1}</div>
                        <div className="grid grid-cols-2 gap-3">
                          <Input placeholder="Name" value={contact.name} onChange={e => {
                            const newC = [...contacts]; newC[idx].name = e.target.value; setContacts(newC);
                          }} />
                          <Input placeholder="Relation" value={contact.relation} onChange={e => {
                            const newC = [...contacts]; newC[idx].relation = e.target.value; setContacts(newC);
                          }} />
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground uppercase tracking-wider block mb-1.5">Phone</label>
                          <PhoneInput
                            value={contact.phone}
                            onChange={(e164) => {
                              const newC = [...contacts]; newC[idx].phone = e164; setContacts(newC);
                            }}
                            placeholder="555 000 0000"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: VEHICLE */}
              {step === 3 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-6">
                    <Car className="text-primary w-5 h-5" />
                    <h2 className="text-xl font-semibold text-white">Vehicle Node</h2>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">License Plate</label>
                      <Input className="font-mono uppercase text-lg tracking-widest" value={vehicle.plateNumber} onChange={e => setVehicle({ ...vehicle, plateNumber: e.target.value })} placeholder="XYZ-1234" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Make</label>
                        <Input value={vehicle.make} onChange={e => setVehicle({ ...vehicle, make: e.target.value })} placeholder="Tesla" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Model</label>
                        <Input value={vehicle.model} onChange={e => setVehicle({ ...vehicle, model: e.target.value })} placeholder="Model 3" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Color</label>
                        <Input value={vehicle.color} onChange={e => setVehicle({ ...vehicle, color: e.target.value })} placeholder="Midnight Silver" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Year</label>
                        <Input type="number" value={vehicle.year} onChange={e => setVehicle({ ...vehicle, year: e.target.value })} placeholder="2024" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: MEDICAL */}
              {step === 4 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
                    <div className="flex items-center gap-3">
                      <Heart className="text-primary w-5 h-5" />
                      <h2 className="text-xl font-semibold text-white">Medical ID</h2>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] uppercase font-bold tracking-wider">
                      <Lock className="w-3 h-3" /> Encrypted
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Blood Type</label>
                        <select
                          className="flex h-12 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50"
                          value={medical.bloodType}
                          onChange={e => setMedical({ ...medical, bloodType: e.target.value })}
                        >
                          <option value="" className="bg-slate-900">Select...</option>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bt => (
                            <option key={bt} value={bt} className="bg-slate-900">{bt}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Allergies</label>
                        <Input value={medical.allergies} onChange={e => setMedical({ ...medical, allergies: e.target.value })} placeholder="Penicillin, Peanuts..." />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">Critical Medical Information</label>
                      <textarea
                        className="flex min-h-[120px] w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-foreground focus-visible:outline-none focus-visible:border-primary/50 resize-none"
                        value={medical.criticalInfo}
                        onChange={e => setMedical({ ...medical, criticalInfo: e.target.value })}
                        placeholder="Critical conditions, required medications, pacemaker presence. Encrypted at rest."
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: PERMISSIONS */}
              {step === 5 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-6">
                    <Activity className="text-primary w-5 h-5" />
                    <h2 className="text-xl font-semibold text-white">System Access</h2>
                  </div>
                  <div className="space-y-3">
                    {[
                      { key: 'location' as const, icon: MapPin, title: 'Location (Always)', desc: 'Required for velocity tracking & crash detection', req: true },
                      { key: 'motion' as const, icon: Activity, title: 'Motion & Fitness', desc: 'Required for accelerometer G-force monitoring', req: true },
                      { key: 'notifications' as const, icon: Bell, title: 'Notifications', desc: 'Required for real-time safety alerts', req: true },
                      { key: 'microphone' as const, icon: Mic, title: 'Microphone', desc: 'Optional. Detects high-decibel impact sounds', req: false },
                    ].map(p => {
                      const Icon = p.icon;
                      const isGranted = permissions[p.key] === PermissionStatus.granted;
                      return (
                        <motion.div
                          key={p.key}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => togglePermission(p.key)}
                          className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between
                            ${isGranted ? 'bg-primary/5 border-primary/40' : 'bg-black/20 border-white/5 hover:border-white/20'}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${isGranted ? 'bg-primary/20 text-primary' : 'bg-white/5 text-muted-foreground hover:text-white'}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`font-semibold text-sm ${isGranted ? 'text-white' : 'text-slate-200'}`}>{p.title}</span>
                                {p.req && <span className="text-[10px] uppercase tracking-wider font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded">Required</span>}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{p.desc}</p>
                            </div>
                          </div>
                          <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all
                            ${isGranted ? 'bg-primary border-primary text-primary-foreground' : 'border-white/20 bg-transparent'}`}>
                            {isGranted && <CheckCircle2 className="w-4 h-4" />}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-white/5 flex justify-end">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={handleNext}
                    isLoading={isPending}
                    className="w-full sm:w-auto min-w-[160px]"
                  >
                    {step === 5 ? 'Initialize ROKNE' : 'Continue'}
                    {step !== 5 && <ChevronRight className="ml-2 w-4 h-4" />}
                  </Button>
                </motion.div>
              </div>
            </GlassCard>
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="relative z-20 mt-auto pt-8 text-center">
        <div className="flex justify-center gap-6">
          <button
            onClick={() => navigate('/privacy')}
            className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4"
          >
            Privacy Policy
          </button>
          <span className="text-muted-foreground/30 text-xs">·</span>
          <button
            onClick={() => navigate('/terms')}
            className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4"
          >
            Terms of Service
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground/40 mt-3">© 2026 ROKNE. All rights reserved.</p>
      </footer>
    </div>
  );
}
