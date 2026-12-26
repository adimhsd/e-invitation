import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCodeBox({ value, size = 160, label }: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: '#111111', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) return null;

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
      <div
        style={{
          backgroundColor: '#FFFFFF',
          padding: '0.65rem',
          borderRadius: '10px',
          border: '1px solid #dcdcdc',
          display: 'inline-flex',
        }}
      >
        <img
          src={dataUrl}
          alt={label || 'QR Code Undangan'}
          width={size}
          height={size}
          style={{ display: 'block', width: `${size}px`, height: `${size}px` }}
        />
      </div>
      {label && (
        <span className="font-mono-yaru" style={{ fontSize: '0.72rem', opacity: 0.78 }}>
          {label}
        </span>
      )}
    </div>
  );
}
