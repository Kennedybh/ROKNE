import { useState, useEffect, useRef, useCallback } from 'react';

export interface KineticGuardianState {
  triggered: boolean;
  lastKnownPosition: { lat: number; lon: number } | null;
  currentSpeedKmh: number;
  currentGforce: number;
  resetTrigger: () => void;
  triggerManually: () => void;
}

const SPEED_THRESHOLD_KMH = 25;
const GFORCE_THRESHOLD = 18;
const G = 9.81;

export function useKineticGuardian(enabled: boolean): KineticGuardianState {
  const [triggered, setTriggered] = useState(false);
  const [lastKnownPosition, setLastKnownPosition] = useState<{ lat: number; lon: number } | null>(null);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [currentGforce, setCurrentGforce] = useState(0);

  const speedRef = useRef(0);
  const triggeredRef = useRef(false);

  const resetTrigger = useCallback(() => {
    setTriggered(false);
    triggeredRef.current = false;
  }, []);

  const triggerManually = useCallback(() => {
    triggeredRef.current = true;
    setTriggered(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let watchId: number | null = null;

    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const speedMs = position.coords.speed ?? 0;
          const speedKmh = speedMs * 3.6;
          speedRef.current = speedKmh;
          setCurrentSpeedKmh(Math.round(speedKmh));
          setLastKnownPosition({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          });
        },
        (err) => {
          console.warn('[KineticGuardian] Geolocation error:', err.message);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 1000,
          timeout: 10000,
        }
      );
    }

    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      if (triggeredRef.current) return;

      const accel = event.accelerationIncludingGravity;
      if (!accel) return;

      const x = accel.x ?? 0;
      const y = accel.y ?? 0;
      const z = accel.z ?? 0;

      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const gforce = magnitude / G;

      setCurrentGforce(parseFloat(gforce.toFixed(1)));

      if (speedRef.current >= SPEED_THRESHOLD_KMH && gforce >= GFORCE_THRESHOLD) {
        triggeredRef.current = true;
        setTriggered(true);
      }
    };

    window.addEventListener('devicemotion', handleDeviceMotion);

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
      window.removeEventListener('devicemotion', handleDeviceMotion);
    };
  }, [enabled]);

  return {
    triggered,
    lastKnownPosition,
    currentSpeedKmh,
    currentGforce,
    resetTrigger,
    triggerManually,
  };
}
