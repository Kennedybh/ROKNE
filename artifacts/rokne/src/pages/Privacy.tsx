import React from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Shield, MapPin, Lock, EyeOff, ArrowLeft, Heart } from 'lucide-react';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';

const sections = [
  {
    icon: MapPin,
    color: 'text-cyan-400',
    bg: 'bg-cyan-400/10',
    border: 'border-cyan-400/20',
    title: 'Data Minimization',
    content: [
      'ROKNE only accesses your device\'s GPS data when Guardian Mode is active and your vehicle is detected to be in motion. The moment your journey ends or Guardian Mode is deactivated, GPS access is suspended.',
      'We do not maintain persistent location history. Coordinates are transiently used to enhance emergency alert accuracy and are not stored on our servers beyond the immediate alert event.',
    ],
  },
  {
    icon: Lock,
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
    border: 'border-emerald-400/20',
    title: 'Encryption & Medical Data',
    content: [
      'Your Emergency Contacts and Medical ID are encrypted at rest using industry-standard encryption. This data is stored in an encrypted format and is only surfaced to first responders or bystanders via your ROKNE Tag during an active emergency scan.',
      'ROKNE will never sell, license, or share your medical data, emergency contacts, or any personally identifiable information with third parties, advertisers, or data brokers — under any circumstances.',
    ],
  },
  {
    icon: EyeOff,
    color: 'text-violet-400',
    bg: 'bg-violet-400/10',
    border: 'border-violet-400/20',
    title: 'Zero Advertising Tracking',
    content: [
      'ROKNE does not track users for advertising purposes. We do not use tracking pixels, behavioral analytics, or third-party advertising SDKs. Your usage patterns within the app are not profiled, sold, or used to target you with advertisements.',
      'Any anonymized, aggregated metrics collected for product improvement are stripped of all personally identifiable information and are never shared with external parties.',
    ],
  },
  {
    icon: Heart,
    color: 'text-rose-400',
    bg: 'bg-rose-400/10',
    border: 'border-rose-400/20',
    title: 'Your Rights',
    content: [
      'You have the right to request deletion of all data associated with your ROKNE account at any time. Upon deletion, all encrypted personal data, emergency contacts, and medical records are permanently purged from our systems.',
      'You may also request a copy of your stored data in a portable format. Contact us at privacy@rokne.com for all data rights requests.',
    ],
  },
];

export function Privacy() {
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
            <Lock className="w-5 h-5 text-primary" />
            <span className="text-primary text-xs font-bold tracking-[0.3em] uppercase">Legal</span>
          </div>
          <h1 className="text-4xl font-black text-white mb-3 tracking-tight">Privacy Policy</h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Effective Date: January 1, 2025 · Last Updated: March 2026
          </p>
          <p className="text-slate-400 text-sm leading-relaxed mt-2">
            ROKNE is built on a foundational principle: your safety data belongs to you. This policy explains exactly what we collect, why, and how we protect it.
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
              Questions about this policy? Contact{' '}
              <span className="text-primary">privacy@rokne.com</span>
            </p>
            <div className="flex justify-center gap-4 mt-4">
              <button onClick={() => setLocation('/terms')} className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4">
                Terms of Service
              </button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
