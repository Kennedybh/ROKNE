import React from 'react';
import { useLocation } from 'wouter';
import { LayoutDashboard, Car, ScanLine, Siren, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

const INDIGO = '#4F46E5';
const INACTIVE = '#94A3B8';

interface NavTab {
  label: string;
  icon: React.ElementType;
  path: string;
  isScan?: boolean;
  isSOS?: boolean;
}

const TABS: NavTab[] = [
  { label: 'Home', icon: LayoutDashboard, path: '/' },
  { label: 'Garage', icon: Car, path: '/vehicles' },
  { label: 'Scan', icon: ScanLine, path: '/scan', isScan: true },
  { label: 'SOS', icon: Siren, path: '/sos', isSOS: true },
  { label: 'Profile', icon: Settings, path: '/settings' },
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
        background: 'rgba(255,255,255,0.97)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid #E2E8F0',
        display: 'flex',
        alignItems: 'stretch',
        height: 68,
        paddingBottom: 'env(safe-area-inset-bottom)',
        boxShadow: '0 -4px 16px rgba(0,0,0,0.06)',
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
                  background: 'rgba(79,70,229,0.1)',
                  border: `1.5px solid rgba(79,70,229,0.4)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 16px rgba(79,70,229,0.18)',
                  marginBottom: 1,
                }}
              >
                <Icon size={20} color={INDIGO} />
              </motion.div>
              <span
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  fontSize: 10,
                  color: INDIGO,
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
                animate={{ boxShadow: ['0 0 6px rgba(239,68,68,0.2)', '0 0 14px rgba(239,68,68,0.38)', '0 0 6px rgba(239,68,68,0.2)'] }}
                transition={{ repeat: Infinity, duration: 2.4 }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: '#EF4444',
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
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 700,
                  fontSize: 10,
                  color: '#EF4444',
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
                  width: 24,
                  height: 3,
                  background: INDIGO,
                  borderRadius: '0 0 3px 3px',
                }}
              />
            )}
            <Icon
              size={20}
              color={active ? INDIGO : INACTIVE}
              style={{ transition: 'color 0.15s ease' }}
            />
            <span
              style={{
                fontFamily: 'Inter, sans-serif',
                fontWeight: active ? 600 : 400,
                fontSize: 10,
                color: active ? INDIGO : INACTIVE,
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
