import React from 'react';
import { useLocation } from 'wouter';
import { Home, Car, ScanLine, ShieldAlert, CircleUser } from 'lucide-react';
import { motion } from 'framer-motion';

const INDIGO = '#4F46E5';
const INACTIVE = '#94A3B8';
const SOS_RED = '#EF4444';

interface NavTab {
  label: string;
  icon: React.ElementType;
  path: string;
  isScan?: boolean;
  isSOS?: boolean;
}

const TABS: NavTab[] = [
  { label: 'Home',          icon: Home,        path: '/' },
  { label: 'Garage',        icon: Car,         path: '/vehicles' },
  { label: 'Scan',          icon: ScanLine,    path: '/scan',  isScan: true },
  { label: 'SOS',           icon: ShieldAlert, path: '/sos',   isSOS: true },
  { label: 'Identity Core', icon: CircleUser,  path: '/settings' },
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
    if (tab.isSOS)  { onSOSPress?.();  return; }
    navigate(tab.path);
  };

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 24,
        left: 16,
        right: 16,
        zIndex: 100,
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: 24,
        border: '1px solid rgba(226,232,240,0.8)',
        boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
        display: 'flex',
        alignItems: 'center',
        height: 64,
        paddingLeft: 4,
        paddingRight: 4,
        paddingBottom: 0,
      }}
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab.path);

        /* ─── SOS ─────────────────────────────────────────── */
        if (tab.isSOS) {
          return (
            <motion.button
              key={tab.label}
              onClick={() => handleTab(tab)}
              whileTap={{ scale: 0.88 }}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <Icon
                size={22}
                strokeWidth={2}
                color={SOS_RED}
                style={{ flexShrink: 0 }}
              />
              <span
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  fontSize: 10,
                  lineHeight: 1,
                  color: SOS_RED,
                  textAlign: 'center',
                }}
              >
                SOS
              </span>
            </motion.button>
          );
        }

        /* ─── Scan ─────────────────────────────────────────── */
        if (tab.isScan) {
          return (
            <motion.button
              key={tab.label}
              onClick={() => handleTab(tab)}
              whileTap={{ scale: 0.88 }}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <Icon
                size={22}
                strokeWidth={2}
                color={INDIGO}
                style={{ flexShrink: 0 }}
              />
              <span
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 600,
                  fontSize: 10,
                  lineHeight: 1,
                  color: INDIGO,
                  textAlign: 'center',
                }}
              >
                Scan
              </span>
            </motion.button>
          );
        }

        /* ─── Regular tab ──────────────────────────────────── */
        return (
          <motion.button
            key={tab.label}
            onClick={() => handleTab(tab)}
            whileTap={{ scale: 0.9 }}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <Icon
              size={22}
              strokeWidth={2}
              color={active ? INDIGO : INACTIVE}
              style={{ transition: 'color 0.18s ease', flexShrink: 0 }}
            />
            <span
              style={{
                fontFamily: 'Inter, sans-serif',
                fontWeight: active ? 600 : 400,
                fontSize: 10,
                lineHeight: 1.2,
                color: active ? INDIGO : INACTIVE,
                textAlign: 'center',
                transition: 'color 0.18s ease',
                maxWidth: 60,
                wordBreak: 'break-word',
              }}
            >
              {tab.label}
            </span>
          </motion.button>
        );
      })}
    </nav>
  );
}
