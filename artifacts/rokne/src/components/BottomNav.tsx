import React from 'react';
import { useLocation } from 'wouter';
import { LayoutDashboard, Car, ScanLine, Siren, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

interface NavTab {
  label: string;
  icon: React.ElementType;
  path: string;
  isScan?: boolean;
  isSOS?: boolean;
}

const TABS: NavTab[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Vehicles', icon: Car, path: '/vehicles' },
  { label: 'Scan', icon: ScanLine, path: '/scan', isScan: true },
  { label: 'SOS', icon: Siren, path: '/sos', isSOS: true },
  { label: 'Settings', icon: Settings, path: '/settings' },
];

interface BottomNavProps {
  onScanPress?: () => void;
  onSOSPress?: () => void;
}

export function BottomNav({ onScanPress, onSOSPress }: BottomNavProps) {
  const [location, navigate] = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location === '/';
    return location.startsWith(path);
  };

  const handleTab = (tab: NavTab) => {
    if (tab.isScan) { onScanPress?.(); return; }
    if (tab.isSOS) { onSOSPress?.(); return; }
    navigate(tab.path);
  };

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: 'rgba(2,6,23,0.96)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop: '0.5px solid rgba(255,255,255,0.07)',
        display: 'flex',
        alignItems: 'stretch',
        height: 68,
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;

        /* ── Center Scan button ── */
        if (tab.isScan) {
          return (
            <button
              key={tab.label}
              onClick={() => handleTab(tab)}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 0,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              <motion.div
                whileTap={{ scale: 0.88 }}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, rgba(34,211,238,0.25), rgba(34,211,238,0.08))',
                  border: '1.5px solid rgba(34,211,238,0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 20px rgba(34,211,238,0.2)',
                  marginBottom: 1,
                }}
              >
                <Icon size={20} color="#22D3EE" />
              </motion.div>
              <span
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 700,
                  fontSize: 9,
                  letterSpacing: '0.1em',
                  color: '#22D3EE',
                  textTransform: 'uppercase',
                  position: 'absolute',
                  bottom: 5,
                }}
              >
                Scan
              </span>
            </button>
          );
        }

        /* ── SOS button ── */
        if (tab.isSOS) {
          return (
            <button
              key={tab.label}
              onClick={() => handleTab(tab)}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 0,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              <motion.div
                whileTap={{ scale: 0.88 }}
                animate={{ boxShadow: ['0 0 8px rgba(239,68,68,0.25)', '0 0 16px rgba(239,68,68,0.45)', '0 0 8px rgba(239,68,68,0.25)'] }}
                transition={{ repeat: Infinity, duration: 2.4 }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 1,
                }}
              >
                <Icon size={18} color="#FFFFFF" />
              </motion.div>
              <span
                style={{
                  fontFamily: 'Montserrat, sans-serif',
                  fontWeight: 800,
                  fontSize: 9,
                  letterSpacing: '0.12em',
                  color: '#ef4444',
                  textTransform: 'uppercase',
                  position: 'absolute',
                  bottom: 5,
                }}
              >
                SOS
              </span>
            </button>
          );
        }

        /* ── Regular tab ── */
        const active = isActive(tab.path);
        return (
          <button
            key={tab.label}
            onClick={() => handleTab(tab)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              transition: 'opacity 0.15s ease',
              position: 'relative',
            }}
          >
            {active && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  width: 28,
                  height: 2,
                  background: '#22D3EE',
                  borderRadius: '0 0 2px 2px',
                }}
              />
            )}
            <Icon
              size={19}
              color={active ? '#22D3EE' : '#C0C0C0'}
              style={{ transition: 'color 0.15s ease' }}
            />
            <span
              style={{
                fontFamily: 'Inter, sans-serif',
                fontWeight: active ? 600 : 400,
                fontSize: 9,
                color: active ? '#22D3EE' : '#C0C0C0',
                letterSpacing: '0.04em',
                transition: 'color 0.15s ease',
              }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
