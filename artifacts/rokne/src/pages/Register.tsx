import { motion } from 'framer-motion';
import { useAuth } from '@/store/auth-context';
import { Link } from 'wouter';
import { Car, Users, MapPin, Shield } from 'lucide-react';

const ONBOARDING_STEPS = [
  {
    icon: Car,
    step: '01',
    title: 'Register Vehicle',
    desc: 'Add your plate number to generate your first Secure QR Tag.',
  },
  {
    icon: Users,
    step: '02',
    title: 'Emergency Contacts',
    desc: 'Set your 3 ICE contacts for the Kinetic Guardian module.',
  },
  {
    icon: MapPin,
    step: '03',
    title: 'Enable Sensors',
    desc: "Grant 'Always' location permissions for crash detection.",
  },
];

export function Register() {
  const { login, isLoading } = useAuth();

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: '#020617' }}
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
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: 'rgba(34,211,238,0.07)',
              border: '1px solid rgba(34,211,238,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}
          >
            <Shield size={28} color="#22D3EE" strokeWidth={1.5} />
          </div>
          <h1
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 800,
              fontSize: 32,
              letterSpacing: '0.12em',
              color: '#E2E8F0',
              marginBottom: 6,
              textAlign: 'center',
            }}
          >
            ROKNE
          </h1>
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontWeight: 400,
              fontSize: 12,
              letterSpacing: '0.18em',
              color: '#94A3B8',
              textTransform: 'uppercase',
              textAlign: 'center',
            }}
          >
            Vehicle Privacy &amp; Kinetic Safety
          </p>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          style={{
            background: 'rgba(15,23,42,0.7)',
            backdropFilter: 'blur(15px)',
            WebkitBackdropFilter: 'blur(15px)',
            border: '0.5px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: '32px 32px 28px',
            marginBottom: 24,
          }}
        >
          <h2
            style={{
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: '0.04em',
              color: '#F8FAFC',
              marginBottom: 8,
            }}
          >
            Identity Core
          </h2>
          <p
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 13,
              color: 'rgba(148,163,184,0.7)',
              marginBottom: 28,
              lineHeight: 1.6,
            }}
          >
            Secure your vehicle profile with your account to activate the Privacy Shield and Kinetic Guardian.
          </p>

          <button
            onClick={login}
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '16px 0',
              borderRadius: 10,
              border: 'none',
              cursor: isLoading ? 'default' : 'pointer',
              background: '#22D3EE',
              color: '#020617',
              fontFamily: 'Montserrat, sans-serif',
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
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
              fontSize: 11,
              color: 'rgba(100,116,139,0.7)',
              textAlign: 'center',
              marginTop: 14,
            }}
          >
            Secure authentication via your account &middot; No password required
          </p>
        </motion.div>

        {/* Onboarding steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {ONBOARDING_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.08, duration: 0.3 }}
                style={{
                  background: 'rgba(15,23,42,0.5)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  border: '0.5px solid rgba(255,255,255,0.07)',
                  borderRadius: 12,
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'rgba(34,211,238,0.06)',
                    border: '0.5px solid rgba(34,211,238,0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={16} color="#22D3EE" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                    <span
                      style={{
                        fontFamily: 'Montserrat, sans-serif',
                        fontSize: 9,
                        fontWeight: 700,
                        color: 'rgba(34,211,238,0.5)',
                        letterSpacing: '0.12em',
                      }}
                    >
                      STEP {step.step}
                    </span>
                    <span
                      style={{
                        fontFamily: 'Montserrat, sans-serif',
                        fontWeight: 700,
                        fontSize: 13,
                        color: '#CBD5E1',
                      }}
                    >
                      {step.title}
                    </span>
                  </div>
                  <p
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: 12,
                      color: '#64748B',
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
            gap: 20,
            marginTop: 28,
          }}
        >
          <Link
            href="/privacy"
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 11,
              color: 'rgba(100,116,139,0.6)',
              textDecoration: 'none',
              letterSpacing: '0.05em',
            }}
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 11,
              color: 'rgba(100,116,139,0.6)',
              textDecoration: 'none',
              letterSpacing: '0.05em',
            }}
          >
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
