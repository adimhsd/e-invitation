import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Link2, Music, Play, Search, Square, VolumeX } from 'lucide-react';
import type { EventCategoryId, MusicTrack } from '../types/invitation';
import { MusicUrlHelp } from './MusicUrlHelp';

interface MusicPickerProps {
  value: string;
  onChange: (nextUrl: string) => void;
  category?: EventCategoryId;
  disabled?: boolean;
}

const FALLBACK_MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'kenny-g-forever-in-love',
    title: 'Forever in Love',
    artist: 'Kenny G',
    mood: 'Romantis & Hangat',
    categories: ['wedding', 'tasyakuran', 'aqiqah', 'khitanan', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-forever-in-love.mp3',
  },
  {
    id: 'kenny-g-first-love-piano',
    title: 'First Love (Piano Instrumental)',
    artist: 'Kenny G',
    mood: 'Lembut & Elegan',
    categories: ['wedding', 'aqiqah', 'tasyakuran', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-first-love-piano.mp3',
  },
  {
    id: 'enya-kenny-g-relax-musica-romantica',
    title: 'Relax (Musica Romantica)',
    artist: 'Enya & Kenny G',
    mood: 'Tenang & Syahdu',
    categories: ['wedding', 'khitanan', 'tasyakuran', 'pengajian', 'halal_bihalal', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/enya-kenny-g-relax-musica-romantica.mp3',
  },
  {
    id: 'kenny-g-love-songs',
    title: 'Love Songs',
    artist: 'Kenny G',
    mood: 'Romantis Klasik',
    categories: ['wedding', 'reunion', 'gathering', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-love-songs.mp3',
  },
  {
    id: 'kenny-g-paradise',
    title: 'Paradise',
    artist: 'Kenny G',
    mood: 'Ceria & Santai',
    categories: ['birthday', 'gathering', 'reunion', 'wedding', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-paradise.mp3',
  },
  {
    id: 'kenny-g-waiting-for-you',
    title: 'Waiting for You',
    artist: 'Kenny G',
    mood: 'Mellow & Intim',
    categories: ['wedding', 'reunion', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-waiting-for-you.mp3',
  },
  {
    id: 'kenny-g-my-heart-will-go-on-instrumental',
    title: 'My Heart Will Go On (Instrumental)',
    artist: 'Kenny G',
    mood: 'Sakral & Emosional',
    categories: ['wedding', 'tasyakuran', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-my-heart-will-go-on-instrumental.mp3',
  },
];

let cachedTracks: MusicTrack[] | null = null;
let inflightFetch: Promise<MusicTrack[]> | null = null;

function loadMusicCatalog(): Promise<MusicTrack[]> {
  if (cachedTracks) return Promise.resolve(cachedTracks);
  if (!inflightFetch) {
    inflightFetch = fetch('/api/public/music')
      .then(async (resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        const list = Array.isArray(json?.tracks) ? (json.tracks as MusicTrack[]) : [];
        if (list.length > 0) {
          cachedTracks = list;
          return list;
        }
        return FALLBACK_MUSIC_TRACKS;
      })
      .catch(() => FALLBACK_MUSIC_TRACKS)
      .finally(() => {
        inflightFetch = null;
      });
  }
  return inflightFetch;
}

export function MusicPicker({ value, onChange, category, disabled = false }: MusicPickerProps) {
  const cleanValue = (value || '').trim();
  const [tracks, setTracks] = useState<MusicTrack[]>(cachedTracks || FALLBACK_MUSIC_TRACKS);
  const [search, setSearch] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.url === cleanValue) || null,
    [tracks, cleanValue]
  );

  const isCustomUrl = Boolean(cleanValue && !selectedTrack);
  const [showCustom, setShowCustom] = useState(isCustomUrl);

  useEffect(() => {
    let active = true;
    loadMusicCatalog().then((list) => {
      if (active) setTracks(list);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isCustomUrl) {
      setShowCustom(true);
    }
  }, [isCustomUrl]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPreviewId(null);
    setPreviewError(null);
  };

  const togglePreview = async (track: MusicTrack) => {
    setPreviewError(null);
    if (previewId === track.id) {
      stopPreview();
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    try {
      el.pause();
      el.src = track.url;
      el.currentTime = 0;
      await el.play();
      setPreviewId(track.id);
    } catch {
      setPreviewId(null);
      setPreviewError(`Gagal memutar preview "${track.title}". Periksa koneksi internet Anda.`);
    }
  };

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matched = q
      ? tracks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.artist.toLowerCase().includes(q) ||
            (t.mood || '').toLowerCase().includes(q)
        )
      : tracks;
    if (!category) return matched;
    return [...matched].sort((a, b) => {
      const aFit = a.categories?.includes(category) ? 1 : 0;
      const bFit = b.categories?.includes(category) ? 1 : 0;
      return bFit - aFit;
    });
  }, [tracks, search, category]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setPreviewId(null)}
        onError={() => {
          if (previewId) {
            setPreviewId(null);
            setPreviewError('Gagal memuat file audio. Coba beberapa saat lagi.');
          }
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <Music size={14} style={{ color: 'var(--color-primary)' }} />
          Musik Latar Undangan (Opsional)
        </label>
        {cleanValue && !disabled && (
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onChange('');
            }}
            className="yaru-btn-secondary"
            style={{ fontSize: '0.72rem', padding: '0.24rem 0.55rem' }}
          >
            <VolumeX size={12} />
            Tanpa Musik
          </button>
        )}
      </div>

      {/* Selected indicator */}
      <div
        style={{
          padding: '0.52rem 0.72rem',
          borderRadius: '8px',
          border: `1px solid ${cleanValue ? 'var(--border-highlight)' : 'var(--border-subtle)'}`,
          backgroundColor: cleanValue ? 'rgba(233, 84, 32, 0.08)' : 'var(--bg-elevated)',
          fontSize: '0.78rem',
          color: 'var(--text-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        {selectedTrack ? (
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Terpilih: <strong>{selectedTrack.title}</strong> — {selectedTrack.artist}
          </span>
        ) : isCustomUrl ? (
          <span className="font-mono-yaru" style={{ fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            URL Kustom: {cleanValue}
          </span>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>Belum ada musik dipilih (tanpa musik latar).</span>
        )}
      </div>

      {/* Search when list > 4 */}
      {tracks.length > 4 && (
        <div style={{ position: 'relative' }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: '0.68rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="yaru-input"
            disabled={disabled}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul lagu atau penyanyi..."
            style={{ paddingLeft: '2rem', fontSize: '0.8rem', paddingTop: '0.45rem', paddingBottom: '0.45rem' }}
          />
        </div>
      )}

      {previewError && (
        <div style={{ fontSize: '0.74rem', color: 'var(--accent-danger)' }}>{previewError}</div>
      )}

      {/* Curated track list */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          maxHeight: '260px',
          overflowY: 'auto',
          paddingRight: '2px',
        }}
      >
        {filteredTracks.length === 0 ? (
          <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Tidak ada lagu yang cocok dengan pencarian.
          </div>
        ) : (
          filteredTracks.map((track) => {
            const isSelected = cleanValue === track.url;
            const isPlaying = previewId === track.id;
            return (
              <div
                key={track.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.55rem',
                  padding: '0.52rem 0.65rem',
                  borderRadius: '8px',
                  border: `1px solid ${isSelected ? 'var(--color-primary)' : 'var(--border-subtle)'}`,
                  backgroundColor: isSelected ? 'rgba(233, 84, 32, 0.1)' : 'var(--bg-elevated)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => togglePreview(track)}
                    aria-label={isPlaying ? `Hentikan ${track.title}` : `Dengar preview ${track.title}`}
                    title={isPlaying ? 'Hentikan preview' : 'Dengar preview'}
                    className={isPlaying ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
                    style={{
                      width: '30px',
                      height: '30px',
                      padding: 0,
                      borderRadius: '999px',
                      flexShrink: 0,
                    }}
                  >
                    {isPlaying ? <Square size={11} /> : <Play size={12} />}
                  </button>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {track.title}
                    </div>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        color: 'var(--text-muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {track.artist}
                      {track.mood ? ` • ${track.mood}` : ''}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(track.url)}
                  className={isSelected ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
                  style={{ fontSize: '0.73rem', padding: '0.28rem 0.62rem', flexShrink: 0 }}
                >
                  {isSelected && <Check size={12} />}
                  <span>{isSelected ? 'Terpilih' : 'Pilih'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Collapsible custom URL input */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem' }}>
        <button
          type="button"
          onClick={() => setShowCustom((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'transparent',
            border: 'none',
            padding: '0.25rem 0',
            color: 'var(--text-secondary)',
            fontSize: '0.77rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Link2 size={13} />
            Atau gunakan URL MP3 kustom
          </span>
          {showCustom ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showCustom && (
          <div style={{ marginTop: '0.45rem' }}>
            <input
              type="url"
              disabled={disabled}
              className="yaru-input"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://files.catbox.moe/namafile.mp3"
            />
            <MusicUrlHelp url={value} />
          </div>
        )}
      </div>
    </div>
  );
}
