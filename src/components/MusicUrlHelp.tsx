import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Music, Play, Square } from 'lucide-react';

interface MusicUrlHelpProps {
  url?: string;
}

const UNSUPPORTED_HOST_LABELS: { pattern: RegExp; label: string }[] = [
  { pattern: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i, label: 'YouTube' },
  { pattern: /(^|\.)spotify\.com$/i, label: 'Spotify' },
  { pattern: /(^|\.)music\.apple\.com$/i, label: 'Apple Music' },
  { pattern: /(^|\.)soundcloud\.com$/i, label: 'SoundCloud' },
  { pattern: /(^|\.)tiktok\.com$/i, label: 'TikTok' },
  { pattern: /(^|\.)instagram\.com$/i, label: 'Instagram' },
  { pattern: /(^|\.)drive\.google\.com$/i, label: 'Google Drive' },
];

function getUnsupportedPlatform(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    for (const item of UNSUPPORTED_HOST_LABELS) {
      if (item.pattern.test(host)) return item.label;
    }
    return null;
  } catch {
    return null;
  }
}

function isValidHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function MusicUrlHelp({ url }: MusicUrlHelpProps) {
  const trimmed = (url || '').trim();
  const unsupportedPlatform = trimmed ? getUnsupportedPlatform(trimmed) : null;
  const canTest = Boolean(trimmed && !unsupportedPlatform && isValidHttpsUrl(trimmed));

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  useEffect(() => {
    setTesting(false);
    setTestError(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [trimmed]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handleToggleTest = async () => {
    const el = audioRef.current;
    if (!el || !canTest) return;
    setTestError(null);
    if (testing) {
      el.pause();
      setTesting(false);
      return;
    }
    try {
      await el.play();
      setTesting(true);
    } catch {
      setTesting(false);
      setTestError(
        'Gagal memutar tautan audio ini. Pastikan URL mengarah langsung ke file audio (.mp3/.m4a/.ogg) dan tidak diblokir oleh CORS atau akses privat.'
      );
    }
  };

  return (
    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {unsupportedPlatform && (
        <div
          role="alert"
          style={{
            display: 'flex',
            gap: '0.45rem',
            alignItems: 'flex-start',
            padding: '0.6rem 0.72rem',
            borderRadius: '8px',
            border: '1px solid var(--accent-amber)',
            backgroundColor: 'rgba(245, 194, 17, 0.12)',
            fontSize: '0.75rem',
            lineHeight: 1.45,
            color: 'var(--text-primary)',
          }}
        >
          <AlertTriangle size={15} style={{ color: 'var(--accent-amber)', flexShrink: 0, marginTop: '0.1rem' }} />
          <span>
            Tautan <strong>{unsupportedPlatform}</strong> adalah halaman web/streaming sehingga tidak bisa diputar langsung di pemutar musik undangan. Gunakan <strong>direct link</strong> file audio <code>.mp3</code>, <code>.m4a</code>, atau <code>.ogg</code>.
          </span>
        </div>
      )}

      {canTest && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <audio
            ref={audioRef}
            src={trimmed}
            preload="none"
            onEnded={() => setTesting(false)}
            onError={() => {
              setTesting(false);
              setTestError(
                'File audio tidak dapat dimuat dari tautan ini. Periksa kembali apakah URL benar dan bersifat publik.'
              );
            }}
          />
          <button
            type="button"
            onClick={handleToggleTest}
            className="yaru-btn-secondary"
            style={{ alignSelf: 'flex-start', fontSize: '0.75rem', padding: '0.34rem 0.7rem' }}
          >
            {testing ? <Square size={12} /> : <Play size={12} />}
            <span>{testing ? 'Hentikan Uji' : 'Uji Putar Musik'}</span>
          </button>
          {testError && (
            <div style={{ fontSize: '0.74rem', color: 'var(--accent-danger)', lineHeight: 1.4 }}>
              {testError}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          padding: '0.68rem 0.8rem',
          borderRadius: '8px',
          border: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
          fontSize: '0.76rem',
          lineHeight: 1.5,
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.3rem' }}>
          <Music size={13} style={{ color: 'var(--color-primary)' }} />
          Cara Menambahkan Musik Latar
        </div>
        <p style={{ margin: '0 0 0.35rem' }}>
          <strong>Format yang didukung:</strong> tautan langsung (<em>direct link</em>) <code>https://</code> ke file audio <strong>.mp3</strong>, <strong>.m4a</strong>, <strong>.ogg</strong>, atau <strong>.wav</strong> (bukan tautan video YouTube, Spotify, TikTok, atau Google Drive <code>/view</code>).
        </p>
        <ol style={{ margin: '0 0 0.35rem', paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.18rem' }}>
          <li>Siapkan file audio (<code>.mp3</code>, disarankan ukuran ringan &lt; 5 MB).</li>
          <li>
            Unggah ke layanan hosting <em>direct link</em> publik seperti{' '}
            <strong>Catbox</strong> (<code>files.catbox.moe</code>),{' '}
            <strong>GitHub Raw</strong> (<code>raw.githubusercontent.com</code>),{' '}
            <strong>Cloudinary</strong>, <strong>Archive.org</strong>, atau{' '}
            <strong>Dropbox</strong> (ubah akhir tautan dari <code>?dl=0</code> menjadi <code>?raw=1</code>).
          </li>
          <li>
            Salin tautan langsung <code>https://...</code>, tempel pada kolom di atas, lalu klik <strong>Uji Putar Musik</strong>.
          </li>
        </ol>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.72rem' }}>
          Musik otomatis diputar saat tamu menekan tombol <strong>Buka Undangan</strong> dan dapat dinyalakan/dimatikan dari ikon musik di pojok kanan bawah.
        </p>
      </div>
    </div>
  );
}
