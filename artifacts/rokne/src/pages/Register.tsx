import { motion } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { Link } from 'wouter';
import { Car, Users, MapPin, CheckCircle } from 'lucide-react';

const INDIGO = '#4F46E5';
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const BG = '#F8FAFC';

const ONBOARDING_STEPS = [
  {
    icon: Car,
    step: '01',
    title: 'Register Your Vehicle',
    desc: 'Add your plate number to create your personal ROKNE safety tag.',
  },
  {
    icon: Users,
    step: '02',
    title: 'Set Emergency Contacts',
    desc: 'Add up to 3 people who will be notified if a crash is detected.',
  },
  {
    icon: MapPin,
    step: '03',
    title: 'Enable Safety Sensors',
    desc: 'Allow location access so crash detection works in the background.',
  },
];

export function Register() {
  const { login, isLoading } = useAuth();

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: BG }}
    >
      <div className="w-full max-w-[420px]">
        {/* Brand mark */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center mb-10"
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'rgba(79,70,229,0.08)',
              border: `1.5px solid rgba(79,70,229,0.25)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}
          >
            <CheckCircle size={30} color={INDIGO} strokeWidth={1.8} />
          </div>
          <h1
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 800,
              fontSize: 32,
              letterSpacing: '0.1em',
              color: TEXT,
              marginBottom: 6,
              textAlign: 'center',
            }}
          >
            ROKNE
          </h1>
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontWeight: 500,
              fontSize: 13,
              color: MUTED,
              textAlign: 'center',
            }}
          >
            Vehicle Safety &amp; Privacy
          </p>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          style={{
            background: '#FFFFFF',
            border: `1px solid ${BORDER}`,
            borderRadius: 20,
            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
            padding: '32px 28px 28px',
            marginBottom: 20,
          }}
        >
          <h2
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 700,
              fontSize: 20,
              color: TEXT,
              marginBottom: 6,
            }}
          >
            Your Profile
          </h2>
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 14,
              color: MUTED,
              marginBottom: 28,
              lineHeight: 1.6,
            }}
          >
            Protect your vehicle and enable emergency safety features by signing in to your account.
          </p>

          <button
            onClick={login}
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '16px 0',
              borderRadius: 14,
              border: 'none',
              cursor: isLoading ? 'default' : 'pointer',
              background: INDIGO,
              color: '#FFFFFF',
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: '0.06em',
              opacity: isLoading ? 0.6 : 1,
              transition: 'opacity 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!isLoading) (e.currentTarget as HTMLButtonElement).style.opacity = '0.88';
            }}
            onMouseLeave={(e) => {
              if (!isLoading) (e.currentTarget as HTMLButtonElement).style.opacity = '1';
            }}
          >
            {isLoading ? 'Checking session…' : 'Log In to ROKNE'}
          </button>

          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              color: '#94A3B8',
              textAlign: 'center',
              marginTop: 14,
            }}
          >
            Secure sign-in via your account &middot; No password required
          </p>
        </motion.div>

        {/* Onboarding steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ONBOARDING_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.08, duration: 0.3 }}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 16,
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    background: 'rgba(79,70,229,0.06)',
                    border: '1px solid rgba(79,70,229,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={17} color={INDIGO} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                    <span
                      style={{
                        fontFamily: 'Montserrat, sans-serif',
                        fontSize: 10,
                        fontWeight: 700,
                        color: `rgba(79,70,229,0.6)`,
                        letterSpacing: '0.1em',
                      }}
                    >
                      STEP {step.step}
                    </span>
                    <span
                      style={{
                        fontFamily: 'Inter, sans-serif',
                        fontWeight: 600,
                        fontSize: 13,
                        color: TEXT,
                      }}
                    >
                      {step.title}
                    </span>
                  </div>
                  <p
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 12,
                      color: MUTED,
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 24,
            marginTop: 28,
          }}
        >
          <Link
            href="/privacy"
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              color: '#94A3B8',
              textDecoration: 'none',
            }}
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              color: '#94A3B8',
              textDecoration: 'none',
            }}
          >
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
