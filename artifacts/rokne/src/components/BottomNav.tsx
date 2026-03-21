import React from 'react';
import { useLocation } from 'wouter';
import { LayoutDashboard, Car, Siren, Settings } from 'lucide-react';

interface NavTab {
  label: string;
  icon: React.ElementType;
  path: string;
  isSOS?: boolean;
}

const TABS: NavTab[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Vehicles', icon: Car, path: '/register-vehicle' },
  { label: 'SOS', icon: Siren, path: '/sos', isSOS: true },
  { label: 'Settings', icon: Settings, path: '/settings' },
];

interface BottomNavProps {
  onSOSPress?: () => void;
}

export function BottomNav({ onSOSPress }: BottomNavProps) {
  const [location, navigate] = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location === '/';
    return location.startsWith(path);
  };

  const handleTab = (tab: NavTab) => {
    if (tab.isSOS) {
      onSOSPress?.();
      return;
    }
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
        background: 'rgba(2,6,23,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '0.5px solid rgba(255,255,255,0.07)',
        display: 'flex',
        height: 64,
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {TABS.map((tab) => {
        const active = !tab.isSOS && isActive(tab.path);
        const Icon = tab.icon;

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
                gap: 4,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 16px rgba(239,68,68,0.4)',
                  marginBottom: 2,
                }}
              >
                <Icon size={18} color="#FFFFFF" />
              </div>
              <span
                style={{
                  fontFamily: 'Montserrat, sans-serif',
                  fontWeight: 700,
                  fontSize: 9,
                  letterSpacing: '0.12em',
                  color: '#ef4444',
                  textTransform: 'uppercase',
                  position: 'absolute',
                  bottom: 6,
                }}
              >
                SOS
              </span>
            </button>
          );
        }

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
            }}
          >
            {active && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  width: 32,
                  height: 2,
                  background: '#22D3EE',
                  borderRadius: '0 0 2px 2px',
                }}
              />
            )}
            <Icon
              size={20}
              color={active ? '#22D3EE' : '#C0C0C0'}
              style={{ transition: 'color 0.15s ease' }}
            />
            <span
              style={{
                fontFamily: 'Inter, sans-serif',
                fontWeight: active ? 600 : 400,
                fontSize: 10,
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
