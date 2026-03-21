import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, ScanLine, Camera } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerProps {
  onScan: (rokneId: string) => void;
  onClose: () => void;
}

const HEADING: React.CSSProperties = { fontFamily: 'Montserrat, sans-serif' };
const BODY: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

export function QRScanner({ onScan, onClose }: QRScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    const id = 'qr-scanner-container';
    const scanner = new Html5Qrcode(id);
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (scanned) return;
          setScanned(true);
          const match = decodedText.match(/\/v\/([0-9a-f-]{36})/i);
          const rokneId = match ? match[1] : /^[0-9a-f-]{36}$/i.test(decodedText) ? decodedText : null;
          if (rokneId) {
            scanner.stop().catch(() => {});
            onScan(rokneId);
          } else {
            setError('Not a ROKNE tag. Please scan a valid QR code.');
            setTimeout(() => { setError(null); setScanned(false); }, 3000);
          }
        },
        undefined
      )
      .then(() => setScanning(true))
      .catch((err) => {
        console.error(err);
        setError('Camera access denied. Please allow camera permissions and try again.');
      });

    return () => {
      scanner.stop().catch(() => {}).finally(() => scanner.clear());
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(2,6,23,0.97)',
        backdropFilter: 'blur(20px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      {/* Header */}
      <div style={{ width: '100%', maxWidth: 380, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <p style={{ ...HEADING, fontSize: 18, fontWeight: 800, color: '#F8FAFC', letterSpacing: '0.1em', margin: 0 }}>
            SCAN ROKNE TAG
          </p>
          <p style={{ ...BODY, fontSize: 12, color: 'rgba(192,192,192,0.45)', margin: '3px 0 0', letterSpacing: '0.04em' }}>
            Point camera at any ROKNE QR code
          </p>
        </div>
        <button
          onClick={onClose}
          style={{
            width: 38, height: 38, borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
            border: '0.5px solid rgba(255,255,255,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} color="#C0C0C0" />
        </button>
      </div>

      {/* Scanner viewport */}
      <div style={{
        width: '100%', maxWidth: 340,
        position: 'relative',
        borderRadius: 20, overflow: 'hidden',
        border: '1px solid rgba(34,211,238,0.2)',
      }}>
        <div id="qr-scanner-container" style={{ width: '100%' }} />

        {/* Corner brackets overlay */}
        {scanning && !error && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {/* Top-left */}
            <div style={{ position: 'absolute', top: 20, left: 20, width: 28, height: 28, borderTop: '2px solid #22D3EE', borderLeft: '2px solid #22D3EE', borderRadius: '4px 0 0 0' }} />
            {/* Top-right */}
            <div style={{ position: 'absolute', top: 20, right: 20, width: 28, height: 28, borderTop: '2px solid #22D3EE', borderRight: '2px solid #22D3EE', borderRadius: '0 4px 0 0' }} />
            {/* Bottom-left */}
            <div style={{ position: 'absolute', bottom: 20, left: 20, width: 28, height: 28, borderBottom: '2px solid #22D3EE', borderLeft: '2px solid #22D3EE', borderRadius: '0 0 0 4px' }} />
            {/* Bottom-right */}
            <div style={{ position: 'absolute', bottom: 20, right: 20, width: 28, height: 28, borderBottom: '2px solid #22D3EE', borderRight: '2px solid #22D3EE', borderRadius: '0 0 4px 0' }} />

            {/* Scan line animation */}
            <motion.div
              animate={{ top: ['22%', '78%', '22%'] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              style={{ position: 'absolute', left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg, transparent, #22D3EE, transparent)' }}
            />
          </div>
        )}

        {/* Error overlay */}
        {error && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(2,6,23,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 20, textAlign: 'center',
          }}>
            <p style={{ ...BODY, fontSize: 13, color: '#f87171', lineHeight: 1.6 }}>{error}</p>
          </div>
        )}

        {/* Loading overlay */}
        {!scanning && !error && (
          <div style={{
            position: 'absolute', inset: 0, minHeight: 280,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: 12,
          }}>
            <Camera size={32} color="rgba(34,211,238,0.4)" />
            <p style={{ ...BODY, fontSize: 12, color: 'rgba(192,192,192,0.4)' }}>Starting camera…</p>
          </div>
        )}
      </div>

      <p style={{ ...BODY, fontSize: 11, color: 'rgba(192,192,192,0.3)', marginTop: 20, textAlign: 'center', letterSpacing: '0.06em' }}>
        Camera never records or stores video
      </p>
    </motion.div>
  );
}
