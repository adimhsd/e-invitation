import type { OrnamentKey } from '../types/invitation';

interface OrnamentProps {
  type: OrnamentKey;
  color: string;
  accent: string;
}

export function OrnamentDivider({ type, color, accent }: OrnamentProps) {
  if (type === 'none') {
    return (
      <div
        style={{
          width: '48px',
          height: '2px',
          margin: '0.9rem auto',
          backgroundColor: color,
          opacity: 0.45,
          borderRadius: '999px',
        }}
      />
    );
  }

  if (type === 'floral') {
    return (
      <svg viewBox="0 0 220 34" width="170" height="26" style={{ margin: '0.65rem auto', display: 'block' }} aria-hidden="true">
        <path d="M10 17 H82" stroke={accent} strokeWidth="1.2" opacity="0.55" />
        <path d="M138 17 H210" stroke={accent} strokeWidth="1.2" opacity="0.55" />
        <path d="M92 17 C98 7, 108 11, 110 17 C108 23, 98 27, 92 17 Z" fill={accent} opacity="0.65" />
        <path d="M128 17 C122 7, 112 11, 110 17 C112 23, 122 27, 128 17 Z" fill={accent} opacity="0.65" />
        <circle cx="110" cy="17" r="5" fill={color} />
        <circle cx="110" cy="17" r="2" fill="#fff" opacity="0.8" />
        <circle cx="76" cy="17" r="2.2" fill={color} opacity="0.7" />
        <circle cx="144" cy="17" r="2.2" fill={color} opacity="0.7" />
      </svg>
    );
  }

  if (type === 'islamic-arch') {
    return (
      <svg viewBox="0 0 220 36" width="180" height="30" style={{ margin: '0.65rem auto', display: 'block' }} aria-hidden="true">
        <path d="M15 18 H88" stroke={accent} strokeWidth="1.2" opacity="0.65" />
        <path d="M132 18 H205" stroke={accent} strokeWidth="1.2" opacity="0.65" />
        <g transform="translate(110 18)">
          <rect x="-8" y="-8" width="16" height="16" fill="none" stroke={accent} strokeWidth="1.6" />
          <rect x="-8" y="-8" width="16" height="16" transform="rotate(45)" fill="none" stroke={color} strokeWidth="1.6" />
          <circle r="3" fill={accent} />
        </g>
      </svg>
    );
  }

  if (type === 'geometric-gold') {
    return (
      <svg viewBox="0 0 220 26" width="175" height="22" style={{ margin: '0.65rem auto', display: 'block' }} aria-hidden="true">
        <line x1="8" y1="13" x2="88" y2="13" stroke={color} strokeWidth="1" opacity="0.6" />
        <line x1="132" y1="13" x2="212" y2="13" stroke={color} strokeWidth="1" opacity="0.6" />
        <polygon points="110,3 122,13 110,23 98,13" fill="none" stroke={color} strokeWidth="1.5" />
        <polygon points="110,7 116,13 110,19 104,13" fill={color} opacity="0.7" />
      </svg>
    );
  }

  if (type === 'batik-frame') {
    return (
      <svg viewBox="0 0 220 32" width="180" height="26" style={{ margin: '0.65rem auto', display: 'block' }} aria-hidden="true">
        <path d="M10 16 Q35 6 60 16 T110 16 T160 16 T210 16" fill="none" stroke={color} strokeWidth="1.5" opacity="0.7" />
        <circle cx="110" cy="16" r="4.5" fill={color} />
        <circle cx="60" cy="16" r="2.8" fill={accent} />
        <circle cx="160" cy="16" r="2.8" fill={accent} />
      </svg>
    );
  }

  // confetti
  return (
    <svg viewBox="0 0 220 26" width="170" height="22" style={{ margin: '0.65rem auto', display: 'block' }} aria-hidden="true">
      <circle cx="52" cy="12" r="3" fill={color} />
      <rect x="74" y="8" width="6" height="6" rx="1" transform="rotate(20 77 11)" fill={accent} />
      <circle cx="110" cy="13" r="4.5" fill={color} />
      <polygon points="140,7 146,17 134,17" fill={accent} />
      <circle cx="168" cy="11" r="3" fill={color} />
    </svg>
  );
}

export function OrnamentCorner({ type, color, accent, position }: OrnamentProps & { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  if (type === 'none' || type === 'confetti') return null;

  const transformMap = {
    tl: '',
    tr: 'scale(-1, 1)',
    bl: 'scale(1, -1)',
    br: 'scale(-1, -1)',
  };
  const posStyle: React.CSSProperties = {
    position: 'absolute',
    width: '64px',
    height: '64px',
    pointerEvents: 'none',
    opacity: 0.65,
    transform: transformMap[position],
    top: position.startsWith('t') ? '10px' : undefined,
    bottom: position.startsWith('b') ? '10px' : undefined,
    left: position.endsWith('l') ? '10px' : undefined,
    right: position.endsWith('r') ? '10px' : undefined,
  };

  if (type === 'floral') {
    return (
      <svg viewBox="0 0 80 80" style={posStyle} aria-hidden="true">
        <path d="M8 70 Q12 18 70 8" fill="none" stroke={accent} strokeWidth="1.6" />
        <path d="M18 32 C10 22, 16 12, 26 18 C22 26, 22 30, 18 32 Z" fill={color} opacity="0.7" />
        <path d="M36 18 C32 8, 44 4, 48 14 C42 18, 40 20, 36 18 Z" fill={accent} opacity="0.65" />
        <circle cx="24" cy="24" r="5" fill={color} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" style={posStyle} aria-hidden="true">
      <path d="M6 50 V6 H50" fill="none" stroke={color} strokeWidth="2" />
      <path d="M14 38 V14 H38" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.8" />
      <rect x="6" y="6" width="10" height="10" fill={color} opacity="0.4" />
    </svg>
  );
}
