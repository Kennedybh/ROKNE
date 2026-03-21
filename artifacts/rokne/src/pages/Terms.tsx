import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, Battery, Ban, FileText, ArrowLeft, CheckCircle } from 'lucide-react';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';

const sections = [
  {
    icon: AlertTriangle,
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/20',
    title: 'Safety Disclaimer',
    content: [
      'ROKNE\'s Kinetic Guardian system uses advanced kinetic sensors, GPS telemetry, and accelerometer data to detect high-impact events consistent with a vehicular collision. However, ROKNE is a secondary safety tool and is not a replacement for professional emergency services, factory-installed vehicle safety systems, or emergency response infrastructure.',
      'Always call 911 (or your local emergency number) in any life-threatening situation. ROKNE is designed to complement — not substitute — immediate emergency response. Detection accuracy depends on device placement, sensor availability, battery level, and network connectivity. ROKNE makes no guarantee of detection in all crash scenarios.',
    ],
  },
  {
    icon: Battery,
    color: 'text-cyan-400',
    bg: 'bg-cyan-400/10',
    border: 'border-cyan-400/20',
    title: 'User Responsibility',
    content: [
      'For ROKNE to function correctly, your device must maintain sufficient battery charge and an active cellular or Wi-Fi data connection during vehicle operation. ROKNE accepts no liability for failed alert delivery resulting from a depleted battery, loss of connectivity, airplane mode, or any other user- or carrier-controlled condition that prevents communication.',
      'You are solely responsible for ensuring your Emergency Contacts are current, reachable, and informed of their role. ROKNE will attempt to notify listed contacts in the event of a detected impact, but cannot guarantee successful delivery if contact information is invalid, phone numbers are unreachable, or carriers block messages.',
    ],
  },
  {
    icon: Ban,
    color: 'text-rose-400',
    bg: 'bg-rose-400/10',
    border: 'border-rose-400/20',
    title: 'Abuse Policy',
    content: [
      'The ROKNE Bystander "Ping" system is designed exclusively for good-faith, non-emergency communication with vehicle owners — for example, notifying a driver of a parking situation or verifying a parked vehicle\'s status.',
      'Any use of the Ping system to harass, intimidate, threaten, stalk, or send unsolicited repeated messages to a vehicle owner is strictly prohibited. Violations will result in an immediate, permanent ban of the offending account or device with no appeal. ROKNE reserves the right to report egregious abuse to law enforcement.',
    ],
  },
  {
    icon: FileText,
    color: 'text-slate-400',
    bg: 'bg-slate-400/10',
    border: 'border-slate-400/20',
    title: 'Governing Terms',
    content: [
      'By registering an account and using the ROKNE platform, you agree to these Terms of Service in their entirety. ROKNE reserves the right to modify these terms at any time. Continued use of the platform after changes constitutes acceptance of the revised terms.',
      'These terms are governed by the laws of the jurisdiction in which ROKNE operates. For questions, disputes, or account issues, contact legal@rokne.com. These terms were last updated in March 2026.',
    ],
  },
];

export function Terms() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen pb-24 relative z-10">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full opacity-5"
          style={{ background: 'radial-gradient(ellipse, #06B6D4 0%, transparent 70%)' }} />
        <div className="absolute bottom-1/4 right-0 w-[400px] h-[400px] rounded-full opacity-4"
          style={{ background: 'radial-gradient(ellipse, #06B6D4 0%, transparent 70%)' }} />
        <div className="absolute inset-0"
          style={{ backgroundImage: 'linear-gradient(rgba(6,182,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.03) 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
      </div>

      <nav className="border-b border-white/5 bg-[#0F172A]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(-1 as never)} className="text-muted-foreground hover:text-white">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Shield className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="font-black tracking-widest text-white text-sm">ROKNE</span>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-10 space-y-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-primary" />
            <span className="text-primary text-xs font-bold tracking-[0.3em] uppercase">Legal</span>
          </div>
          <h1 className="text-4xl font-black text-white mb-3 tracking-tight">Terms of Service</h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Effective Date: January 1, 2025 · Last Updated: March 2026
          </p>
          <p className="text-slate-400 text-sm leading-relaxed mt-2">
            Please read these terms carefully before using the ROKNE platform. By creating an account, you acknowledge and agree to these terms.
          </p>
        </motion.div>

        {sections.map((section, i) => {
          const Icon = section.icon;
          return (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <GlassCard>
                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-2 rounded-lg ${section.bg} border ${section.border}`}>
                    <Icon className={`w-5 h-5 ${section.color}`} />
                  </div>
                  <h2 className="text-lg font-bold text-white">{section.title}</h2>
                </div>
                <div className="space-y-3">
                  {section.content.map((para, j) => (
                    <p key={j} className="text-slate-400 text-sm leading-relaxed">{para}</p>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          );
        })}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          <div className="text-center py-8 border-t border-white/5">
            <p className="text-xs text-muted-foreground">
              Legal enquiries? Contact{' '}
              <span className="text-primary">legal@rokne.com</span>
            </p>
            <div className="flex justify-center gap-4 mt-4">
              <button onClick={() => setLocation('/privacy')} className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4">
                Privacy Policy
              </button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
