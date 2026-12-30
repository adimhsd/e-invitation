import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  Music,
  VolumeX,
  Send,
  Heart,
  Sparkles,
  CheckCircle2,
  X,
  Share2,
  Users,
} from 'lucide-react';
import type {
  AttendanceStatus,
  DesignSettings,
  EventCategoryId,
  GalleryItem,
  InvitationSettings,
  PersonalizedGuest,
  SectionKey,
  WishDoc,
} from '../types/invitation';
import { getCategoryDef } from '../config/categories';
import { DEFAULT_SECTION_ORDER, getFontClass } from '../config/templates';
import { OrnamentCorner, OrnamentDivider } from './Ornaments';
import { QrCodeBox } from './QrCodeBox';
import { buildWhatsappShareUrl, buildWhatsappText, formatDateId, formatTimestampId } from '../utils/whatsapp';

export interface InvitationRendererData {
  title: string;
  category: EventCategoryId;
  slug: string;
  eventData: Record<string, string>;
  designSettings: DesignSettings;
  sections?: SectionKey[];
  enabledSections?: Record<string, boolean>;
  settings?: Partial<InvitationSettings>;
  coverPhotoUrl?: string;
}

interface InvitationRendererProps {
  invitation: InvitationRendererData;
  gallery?: GalleryItem[];
  wishes?: WishDoc[];
  personalizedGuest?: PersonalizedGuest | null;
  mode: 'public' | 'preview' | 'demo';
  embedded?: boolean;
  onWishSubmitted?: (wish: WishDoc, approved: boolean) => void;
  onRsvpSubmitted?: (status: AttendanceStatus, count: number) => void;
}

function isLightColor(hex: string): boolean {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

const EMPTY_GALLERY: GalleryItem[] = [];
const EMPTY_WISHES: WishDoc[] = [];

export function InvitationRenderer({
  invitation,
  gallery = EMPTY_GALLERY,
  wishes = EMPTY_WISHES,
  personalizedGuest,
  mode,
  embedded = false,
  onWishSubmitted,
  onRsvpSubmitted,
}: InvitationRendererProps) {
  const cat = getCategoryDef(invitation.category);
  const ds = invitation.designSettings;
  const ed = invitation.eventData || {};
  const settings = invitation.settings || {};
  const enabled = invitation.enabledSections || {};
  const order = (invitation.sections && invitation.sections.length > 0 ? invitation.sections : DEFAULT_SECTION_ORDER);

  const showCoverInitially = enabled.cover !== false && !embedded;
  const [opened, setOpened] = useState(!showCoverInitially);
  const [lightboxImg, setLightboxImg] = useState<GalleryItem | null>(null);

  // Audio player
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingMusic, setPlayingMusic] = useState(false);

  // Countdown state
  const rawCountdownDate =
    (invitation.category === 'wedding' ? ed.receptionDate || ed.akadDate : ed.date) || ed.date || '';
  const targetMs = useMemo(() => {
    if (!rawCountdownDate) return null;
    const parsed = Date.parse(`${rawCountdownDate}T09:00:00+07:00`);
    return Number.isNaN(parsed) ? null : parsed;
  }, [rawCountdownDate]);
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    if (!targetMs) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [targetMs]);

  // RSVP form state
  const [rsvpName, setRsvpName] = useState(personalizedGuest?.guestName || '');
  const [rsvpStatus, setRsvpStatus] = useState<AttendanceStatus>(
    personalizedGuest?.attendanceStatus && personalizedGuest.attendanceStatus !== 'pending'
      ? personalizedGuest.attendanceStatus
      : 'hadir'
  );
  const [rsvpCount, setRsvpCount] = useState(personalizedGuest?.numberOfGuests || 1);
  const [rsvpMsg, setRsvpMsg] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpDone, setRsvpDone] = useState<string | null>(null);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  // Wish form state
  const [wishName, setWishName] = useState(personalizedGuest?.guestName || '');
  const [wishText, setWishText] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [localWishes, setLocalWishes] = useState<WishDoc[]>(wishes);

  useEffect(() => {
    setLocalWishes((prev) => (prev.length === 0 && wishes.length === 0 ? prev : wishes));
  }, [wishes]);

  const personalizedName = personalizedGuest?.guestName || '';
  useEffect(() => {
    if (personalizedName) {
      setRsvpName((prev) => prev || personalizedName);
      setWishName((prev) => prev || personalizedName);
    }
  }, [personalizedName]);

  const handleOpen = () => {
    setOpened(true);
    if (ds.musicUrl && audioRef.current) {
      audioRef.current.play().then(() => setPlayingMusic(true)).catch(() => {});
    }
  };

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (playingMusic) {
      audioRef.current.pause();
      setPlayingMusic(false);
    } else {
      audioRef.current.play().then(() => setPlayingMusic(true)).catch(() => {});
    }
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError(null);
    if (mode !== 'public') {
      setRsvpDone('Simulasi berhasil (RSVP aktif otomatis setelah undangan dipublikasikan).');
      return;
    }
    if (!rsvpName.trim()) {
      setRsvpError('Nama tamu wajib diisi.');
      return;
    }
    setRsvpSubmitting(true);
    try {
      const resp = await fetch(`/api/public/invitations/${encodeURIComponent(invitation.slug)}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName: rsvpName.trim(),
          attendanceStatus: rsvpStatus,
          numberOfGuests: rsvpStatus === 'tidak_hadir' ? 0 : rsvpCount,
          message: rsvpMsg.trim(),
          guestCode: personalizedGuest?.guestCode || '',
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal mengirim konfirmasi.');
      setRsvpDone('Terima kasih! Konfirmasi kehadiran Anda telah tercatat.');
      onRsvpSubmitted?.(rsvpStatus, rsvpStatus === 'tidak_hadir' ? 0 : rsvpCount);
      setRsvpMsg('');
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'Gagal mengirim konfirmasi.');
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleSubmitWish = async (e: React.FormEvent) => {
    e.preventDefault();
    setWishFeedback(null);
    if (!wishName.trim() || !wishText.trim()) {
      setWishFeedback({ type: 'err', text: 'Nama dan ucapan wajib diisi.' });
      return;
    }
    if (mode !== 'public') {
      const demoWish: WishDoc = {
        id: `demo-${Date.now()}`,
        invitationId: 'demo',
        guestName: wishName.trim(),
        message: wishText.trim(),
        isApproved: true,
        createdAt: new Date().toISOString(),
      };
      setLocalWishes((prev) => [demoWish, ...prev]);
      setWishText('');
      setWishFeedback({ type: 'ok', text: 'Ucapan simulasi ditambahkan.' });
      return;
    }
    setWishSubmitting(true);
    try {
      const resp = await fetch(`/api/public/invitations/${encodeURIComponent(invitation.slug)}/wishes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName: wishName.trim(),
          message: wishText.trim(),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal mengirim ucapan.');
      if (json.isApproved && json.wish) {
        setLocalWishes((prev) => [json.wish, ...prev]);
        onWishSubmitted?.(json.wish, true);
        setWishFeedback({ type: 'ok', text: 'Terima kasih! Ucapan Anda telah ditampilkan.' });
      } else {
        setWishFeedback({ type: 'ok', text: 'Terima kasih! Ucapan Anda menunggu persetujuan penyelenggara.' });
      }
      setWishText('');
    } catch (err) {
      setWishFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mengirim ucapan.' });
    } finally {
      setWishSubmitting(false);
    }
  };

  // Visual theme styles derived strictly from invitation designSettings
  const isLightBg = isLightColor(ds.backgroundColor);
  const mutedText = isLightBg ? 'rgba(38, 33, 30, 0.72)' : 'rgba(247, 247, 247, 0.74)';
  const subtleBorder = isLightBg ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.14)';
  const headingFont = getFontClass(ds.fontHeading || 'playfair');
  const bodyFont = getFontClass(ds.fontBody || 'ubuntu');
  const animClass =
    ds.animation === 'fade'
      ? 'inv-anim-fade'
      : ds.animation === 'fade-up'
        ? 'inv-anim-fade-up'
        : ds.animation === 'zoom'
          ? 'inv-anim-zoom'
          : '';
  const scaleMult = ds.fontScale === 'compact' ? 0.92 : ds.fontScale === 'large' ? 1.09 : 1;

  const safeBgUrl =
    ds.backgroundMode === 'image' &&
    typeof ds.backgroundImageUrl === 'string' &&
    /^https:\/\/([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%-]*)?$/.test(
      ds.backgroundImageUrl.trim()
    )
      ? ds.backgroundImageUrl.trim()
      : '';

  const wrapperBg: React.CSSProperties =
    safeBgUrl
      ? {
          backgroundImage: `linear-gradient(rgba(15,12,12,0.72), rgba(15,12,12,0.78)), url("${safeBgUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: embedded ? 'scroll' : 'fixed',
        }
      : ds.backgroundMode === 'gradient'
        ? {
            backgroundColor: ds.backgroundColor,
            backgroundImage: `radial-gradient(circle at 12% 10%, ${ds.primaryColor}28, transparent 42%), radial-gradient(circle at 88% 82%, ${ds.accentColor}2e, transparent 45%)`,
          }
        : {
            backgroundColor: ds.backgroundColor,
          };

  const cardStyle: React.CSSProperties = {
    backgroundColor: ds.surfaceColor,
    border: `1px solid ${subtleBorder}`,
    borderRadius: ds.layoutVariant === 'card' ? '18px' : '14px',
    padding: embedded ? '1.15rem' : '1.6rem 1.35rem',
    position: 'relative',
    boxShadow: isLightBg ? '0 4px 18px rgba(0,0,0,0.06)' : '0 8px 28px rgba(0,0,0,0.28)',
  };

  const diffMs = targetMs ? Math.max(0, targetMs - nowMs) : 0;
  const cdDays = Math.floor(diffMs / 86400000);
  const cdHours = Math.floor((diffMs % 86400000) / 3600000);
  const cdMins = Math.floor((diffMs % 3600000) / 60000);
  const cdSecs = Math.floor((diffMs % 60000) / 1000);

  const primaryHeadline = () => {
    if (invitation.category === 'wedding') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          <div className={headingFont} style={{ fontSize: `${(embedded ? 1.55 : 2.35) * scaleMult}rem`, lineHeight: 1.18, color: ds.primaryColor, fontWeight: 700 }}>
            {ed.groomName || 'Mempelai Pria'}
          </div>
          <div className={headingFont} style={{ fontSize: `${(embedded ? 1.15 : 1.5) * scaleMult}rem`, color: ds.accentColor }}>
            &amp;
          </div>
          <div className={headingFont} style={{ fontSize: `${(embedded ? 1.55 : 2.35) * scaleMult}rem`, lineHeight: 1.18, color: ds.primaryColor, fontWeight: 700 }}>
            {ed.brideName || 'Mempelai Wanita'}
          </div>
        </div>
      );
    }
    if (invitation.category === 'khitanan' || invitation.category === 'aqiqah') {
      return (
        <div className={headingFont} style={{ fontSize: `${(embedded ? 1.5 : 2.25) * scaleMult}rem`, lineHeight: 1.2, color: ds.primaryColor, fontWeight: 700 }}>
          {ed.childName || invitation.title}
        </div>
      );
    }
    if (invitation.category === 'birthday') {
      return (
        <>
          <div className={headingFont} style={{ fontSize: `${(embedded ? 1.5 : 2.2) * scaleMult}rem`, lineHeight: 1.2, color: ds.primaryColor, fontWeight: 700 }}>
            {ed.celebrantName || invitation.title}
          </div>
          {ed.ageTurning && (
            <div style={{ fontSize: '0.9rem', color: ds.accentColor, fontWeight: 600, marginTop: '0.25rem' }}>
              Merayakan Usia {ed.ageTurning}
            </div>
          )}
        </>
      );
    }
    return (
      <div className={headingFont} style={{ fontSize: `${(embedded ? 1.4 : 2.05) * scaleMult}rem`, lineHeight: 1.22, color: ds.primaryColor, fontWeight: 700 }}>
        {invitation.title}
      </div>
    );
  };

  const publicUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/${invitation.slug}`;
  const shareUrl = buildWhatsappShareUrl(
    buildWhatsappText({
      template: settings.whatsappMessage,
      link: publicUrl,
      title: invitation.title,
      guestName: personalizedGuest?.guestName,
    })
  );

  const audioElement = ds.musicUrl && !embedded ? (
    <audio
      ref={audioRef}
      src={ds.musicUrl}
      loop
      preload="none"
      onPlay={() => setPlayingMusic(true)}
      onPause={() => setPlayingMusic(false)}
    />
  ) : null;

  // Render Cover Screen
  if (!opened && enabled.cover !== false) {
    return (
      <>
        {audioElement}
        <div
          className={bodyFont}
          style={{
            ...wrapperBg,
            color: ds.backgroundMode === 'image' ? '#ffffff' : ds.textColor,
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem 1rem',
          }}
        >
        <div
          className={animClass}
          style={{
            ...cardStyle,
            backgroundColor: ds.backgroundMode === 'image' ? 'rgba(20, 16, 16, 0.72)' : ds.surfaceColor,
            maxWidth: '480px',
            width: '100%',
            textAlign: 'center',
            padding: '2.6rem 1.75rem',
            overflow: 'hidden',
          }}
        >
          <OrnamentCorner type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} position="tl" />
          <OrnamentCorner type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} position="tr" />
          <OrnamentCorner type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} position="bl" />
          <OrnamentCorner type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} position="br" />

          <span
            className="font-mono-yaru"
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: ds.accentColor,
              marginBottom: '0.9rem',
            }}
          >
            Undangan {cat.label}
          </span>

          {invitation.coverPhotoUrl && (
            <div style={{ marginBottom: '1.2rem' }}>
              <img
                src={invitation.coverPhotoUrl}
                alt={invitation.title}
                style={{
                  width: '132px',
                  height: '132px',
                  borderRadius: '999px',
                  objectFit: 'cover',
                  margin: '0 auto',
                  border: `3px solid ${ds.primaryColor}`,
                  boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
                }}
              />
            </div>
          )}

          {primaryHeadline()}
          <OrnamentDivider type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} />

          <div
            style={{
              margin: '1.3rem auto 1.5rem',
              padding: '0.9rem 1rem',
              borderRadius: '10px',
              border: `1px dashed ${ds.primaryColor}66`,
              backgroundColor: `${ds.primaryColor}10`,
            }}
          >
            <div style={{ fontSize: '0.78rem', color: mutedText, marginBottom: '0.2rem' }}>
              Kepada Yth.
            </div>
            <div style={{ fontSize: '1.08rem', fontWeight: 700 }}>
              {personalizedGuest?.guestName || 'Bapak / Ibu / Saudara / i'}
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpen}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.72rem 1.55rem',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: ds.primaryColor,
              color: isLightColor(ds.primaryColor) ? '#111111' : '#ffffff',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
              boxShadow: `0 6px 18px ${ds.primaryColor}55`,
            }}
          >
            <Sparkles size={16} />
            Buka Undangan
          </button>
        </div>
      </div>
      </>
    );
  }

  const renderSection = (key: SectionKey) => {
    if (key === 'cover' || enabled[key] === false) return null;

    if (key === 'hero') {
      return (
        <section key="hero" className={animClass} style={{ ...cardStyle, textAlign: 'center', overflow: 'hidden' }}>
          <OrnamentCorner type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} position="tl" />
          <OrnamentCorner type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} position="tr" />
          <span
            className="font-mono-yaru"
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: ds.accentColor,
              display: 'block',
              marginBottom: '0.7rem',
            }}
          >
            {cat.label}
          </span>
          {invitation.coverPhotoUrl && (
            <img
              src={invitation.coverPhotoUrl}
              alt={invitation.title}
              style={{
                width: embedded ? '100%' : '100%',
                maxHeight: embedded ? '200px' : '320px',
                objectFit: 'cover',
                borderRadius: '12px',
                marginBottom: '1.15rem',
                border: `2px solid ${ds.primaryColor}55`,
              }}
            />
          )}
          {primaryHeadline()}
          <OrnamentDivider type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} />
          {invitation.category === 'wedding' && (ed.groomParents || ed.brideParents) && (
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: `${0.86 * scaleMult}rem`, color: mutedText, marginTop: '0.5rem' }}>
              {ed.groomParents && <div>{ed.groomParents}</div>}
              {ed.brideParents && <div>{ed.brideParents}</div>}
            </div>
          )}
          {invitation.category !== 'wedding' && (ed.parentsName || ed.familyName || ed.organizerName || ed.hostName) && (
            <div style={{ fontSize: `${0.9 * scaleMult}rem`, color: mutedText, marginTop: '0.4rem' }}>
              {ed.parentsName || ed.familyName || ed.organizerName || ed.hostName}
            </div>
          )}
          {personalizedGuest?.guestName && (
            <div
              className="font-mono-yaru"
              style={{
                marginTop: '0.95rem',
                display: 'inline-block',
                fontSize: '0.74rem',
                padding: '0.28rem 0.7rem',
                borderRadius: '999px',
                backgroundColor: `${ds.primaryColor}1f`,
                color: ds.primaryColor,
              }}
            >
              Kepada Yth. {personalizedGuest.guestName}
            </div>
          )}
        </section>
      );
    }

    if (key === 'greeting') {
      return (
        <section key="greeting" className={animClass} style={{ ...cardStyle, textAlign: 'center' }}>
          <h3 className={headingFont} style={{ margin: '0 0 0.6rem', fontSize: `${1.25 * scaleMult}rem`, color: ds.primaryColor }}>
            Salam Hangat
          </h3>
          <p style={{ margin: '0 auto', maxWidth: '520px', fontSize: `${0.92 * scaleMult}rem`, lineHeight: 1.65, color: ds.textColor }}>
            {ed.greeting || cat.defaultGreeting}
          </p>
          {ed.quote && (
            <blockquote
              style={{
                margin: '1rem auto 0',
                maxWidth: '480px',
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                borderLeft: `3px solid ${ds.accentColor}`,
                backgroundColor: `${ds.accentColor}12`,
                fontStyle: 'italic',
                fontSize: `${0.88 * scaleMult}rem`,
                lineHeight: 1.6,
                color: mutedText,
              }}
            >
              {ed.quote}
            </blockquote>
          )}
        </section>
      );
    }

    if (key === 'eventDetails') {
      const isWedding = invitation.category === 'wedding';
      return (
        <section key="eventDetails" className={animClass} style={{ ...cardStyle, textAlign: 'center' }}>
          <h3 className={headingFont} style={{ margin: '0 0 1rem', fontSize: `${1.3 * scaleMult}rem`, color: ds.primaryColor }}>
            Waktu Pelaksanaan
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: isWedding && ed.akadDate ? 'repeat(auto-fit, minmax(210px, 1fr))' : '1fr', gap: '0.9rem' }}>
            {isWedding && ed.akadDate && (
              <div style={{ padding: '1rem', borderRadius: '12px', border: `1px solid ${subtleBorder}`, backgroundColor: `${ds.primaryColor}0d` }}>
                <div style={{ fontWeight: 700, color: ds.accentColor, marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                  Akad Nikah
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                  <Calendar size={14} style={{ color: ds.primaryColor }} />
                  {formatDateId(ed.akadDate)}
                </div>
                {ed.akadTime && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.86rem', color: mutedText }}>
                    <Clock size={14} />
                    {ed.akadTime}
                  </div>
                )}
              </div>
            )}

            <div style={{ padding: '1rem', borderRadius: '12px', border: `1px solid ${subtleBorder}`, backgroundColor: `${ds.primaryColor}0d` }}>
              <div style={{ fontWeight: 700, color: ds.accentColor, marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                {isWedding ? 'Resepsi' : ed.syukuranType || ed.theme || ed.topic || 'Acara Utama'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                <Calendar size={15} style={{ color: ds.primaryColor }} />
                {formatDateId(isWedding ? ed.receptionDate || ed.date : ed.date)}
              </div>
              {(isWedding ? ed.receptionTime || ed.time : ed.time) && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.86rem', color: mutedText }}>
                  <Clock size={14} />
                  {isWedding ? ed.receptionTime || ed.time : ed.time}
                </div>
              )}
              {ed.speakerName && (
                <div style={{ marginTop: '0.45rem', fontSize: '0.84rem', color: mutedText }}>
                  Pembicara: <strong style={{ color: ds.textColor }}>{ed.speakerName}</strong>
                </div>
              )}
              {ed.dressCode && (
                <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', color: mutedText }}>
                  Dress Code: {ed.dressCode}
                </div>
              )}
            </div>
          </div>
          {ed.additionalInfo && (
            <p style={{ margin: '0.9rem auto 0', maxWidth: '480px', fontSize: '0.84rem', color: mutedText, lineHeight: 1.55 }}>
              {ed.additionalInfo}
            </p>
          )}
        </section>
      );
    }

    if (key === 'countdown') {
      if (!targetMs) return null;
      const items = [
        { label: 'Hari', val: cdDays },
        { label: 'Jam', val: cdHours },
        { label: 'Menit', val: cdMins },
        { label: 'Detik', val: cdSecs },
      ];
      return (
        <section key="countdown" className={animClass} style={{ ...cardStyle, textAlign: 'center' }}>
          <h3 className={headingFont} style={{ margin: '0 0 0.85rem', fontSize: `${1.2 * scaleMult}rem`, color: ds.primaryColor }}>
            Menuju Hari Bahagia
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.55rem' }}>
            {items.map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '0.7rem 0.25rem',
                  borderRadius: '10px',
                  backgroundColor: `${ds.primaryColor}14`,
                  border: `1px solid ${ds.primaryColor}33`,
                }}
              >
                <div className="font-mono-yaru" style={{ fontSize: embedded ? '1.1rem' : '1.45rem', fontWeight: 700, color: ds.primaryColor }}>
                  {String(item.val).padStart(2, '0')}
                </div>
                <div style={{ fontSize: '0.7rem', color: mutedText, marginTop: '0.15rem' }}>{item.label}</div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'location') {
      if (!ed.venueName && !ed.venueAddress) return null;
      return (
        <section key="location" className={animClass} style={{ ...cardStyle, textAlign: 'center' }}>
          <MapPin size={24} style={{ color: ds.primaryColor, margin: '0 auto 0.4rem' }} />
          <h3 className={headingFont} style={{ margin: '0 0 0.45rem', fontSize: `${1.25 * scaleMult}rem`, color: ds.primaryColor }}>
            Lokasi Acara
          </h3>
          {ed.venueName && <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>{ed.venueName}</div>}
          {ed.venueAddress && (
            <p style={{ margin: '0 auto 1rem', maxWidth: '460px', fontSize: '0.88rem', color: mutedText, lineHeight: 1.55 }}>
              {ed.venueAddress}
            </p>
          )}
          {ed.mapsUrl && (
            <a
              href={ed.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.58rem 1.2rem',
                borderRadius: '999px',
                backgroundColor: ds.primaryColor,
                color: isLightColor(ds.primaryColor) ? '#111111' : '#ffffff',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.86rem',
                marginBottom: '1.1rem',
              }}
            >
              <ExternalLink size={15} />
              Petunjuk Google Maps
            </a>
          )}
          {!embedded && invitation.slug && (
            <div style={{ marginTop: '0.6rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
              <QrCodeBox value={publicUrl} size={118} label="Pindai untuk membuka tautan undangan" />
            </div>
          )}
        </section>
      );
    }

    if (key === 'story') {
      const content = ed.story || ed.familyMessage || ed.eventPurpose || ed.agenda || '';
      if (!content) return null;
      const heading =
        invitation.category === 'wedding'
          ? 'Cerita Kami'
          : invitation.category === 'khitanan'
            ? 'Pesan Keluarga'
            : ed.agenda
              ? 'Susunan Acara'
              : 'Tentang Acara';
      return (
        <section key="story" className={animClass} style={cardStyle}>
          <h3 className={headingFont} style={{ margin: '0 0 0.65rem', fontSize: `${1.25 * scaleMult}rem`, color: ds.primaryColor, textAlign: 'center' }}>
            {heading}
          </h3>
          <p style={{ margin: 0, fontSize: `${0.9 * scaleMult}rem`, lineHeight: 1.7, whiteSpace: 'pre-line', color: ds.textColor, textAlign: ed.agenda ? 'left' : 'center' }}>
            {content}
          </p>
        </section>
      );
    }

    if (key === 'gallery') {
      if (gallery.length === 0) return null;
      return (
        <section key="gallery" className={animClass} style={cardStyle}>
          <h3 className={headingFont} style={{ margin: '0 0 0.9rem', fontSize: `${1.25 * scaleMult}rem`, color: ds.primaryColor, textAlign: 'center' }}>
            Galeri Momen
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '0.6rem' }}>
            {gallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxImg(item)}
                style={{
                  padding: 0,
                  border: `1px solid ${subtleBorder}`,
                  borderRadius: '10px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  background: 'transparent',
                  aspectRatio: '1 / 1',
                }}
              >
                <img
                  src={item.url}
                  alt={item.caption || 'Foto galeri'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'rsvp') {
      if (settings.allowRsvp === false) return null;
      return (
        <section key="rsvp" className={animClass} style={cardStyle}>
          <div style={{ textAlign: 'center', marginBottom: '0.9rem' }}>
            <Users size={22} style={{ color: ds.primaryColor, margin: '0 auto 0.35rem' }} />
            <h3 className={headingFont} style={{ margin: 0, fontSize: `${1.25 * scaleMult}rem`, color: ds.primaryColor }}>
              Konfirmasi Kehadiran (RSVP)
            </h3>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: mutedText }}>
              Mohon konfirmasikan kehadiran Anda agar kami dapat mempersiapkan acara dengan baik.
            </p>
          </div>

          {rsvpDone ? (
            <div
              style={{
                padding: '1rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(38, 162, 105, 0.16)',
                border: '1px solid rgba(38, 162, 105, 0.45)',
                textAlign: 'center',
                fontSize: '0.9rem',
              }}
            >
              <CheckCircle2 size={24} style={{ color: '#26a269', margin: '0 auto 0.4rem' }} />
              <div>{rsvpDone}</div>
            </div>
          ) : (
            <form onSubmit={handleSubmitRsvp} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: mutedText }}>
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Nama Anda"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: `1px solid ${subtleBorder}`,
                    backgroundColor: isLightBg ? '#fafafa' : 'rgba(0,0,0,0.25)',
                    color: ds.textColor,
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: rsvpStatus === 'tidak_hadir' ? '1fr' : '1.4fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: mutedText }}>
                    Status Kehadiran
                  </label>
                  <select
                    value={rsvpStatus}
                    onChange={(e) => setRsvpStatus(e.target.value as AttendanceStatus)}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: `1px solid ${subtleBorder}`,
                      backgroundColor: ds.surfaceColor,
                      color: ds.textColor,
                    }}
                  >
                    <option value="hadir">Hadir</option>
                    <option value="belum_pasti">Belum Pasti</option>
                    <option value="tidak_hadir">Tidak Hadir</option>
                  </select>
                </div>

                {rsvpStatus !== 'tidak_hadir' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: mutedText }}>
                      Jumlah Tamu
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={rsvpCount}
                      onChange={(e) => setRsvpCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: `1px solid ${subtleBorder}`,
                        backgroundColor: isLightBg ? '#fafafa' : 'rgba(0,0,0,0.25)',
                        color: ds.textColor,
                      }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: mutedText }}>
                  Pesan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={rsvpMsg}
                  onChange={(e) => setRsvpMsg(e.target.value)}
                  placeholder="Catatan untuk penyelenggara..."
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: `1px solid ${subtleBorder}`,
                    backgroundColor: isLightBg ? '#fafafa' : 'rgba(0,0,0,0.25)',
                    color: ds.textColor,
                  }}
                />
              </div>

              {rsvpError && (
                <div style={{ color: '#e01b24', fontSize: '0.82rem' }}>{rsvpError}</div>
              )}

              <button
                type="submit"
                disabled={rsvpSubmitting}
                style={{
                  padding: '0.62rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: ds.primaryColor,
                  color: isLightColor(ds.primaryColor) ? '#111111' : '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <Send size={15} />
                {rsvpSubmitting ? 'Menyimpan...' : 'Kirim Konfirmasi'}
              </button>
            </form>
          )}
        </section>
      );
    }

    if (key === 'wishes') {
      if (settings.allowWishes === false) return null;
      return (
        <section key="wishes" className={animClass} style={cardStyle}>
          <div style={{ textAlign: 'center', marginBottom: '0.9rem' }}>
            <Heart size={20} style={{ color: ds.primaryColor, margin: '0 auto 0.35rem' }} />
            <h3 className={headingFont} style={{ margin: 0, fontSize: `${1.25 * scaleMult}rem`, color: ds.primaryColor }}>
              Ucapan &amp; Doa
            </h3>
          </div>

          <form onSubmit={handleSubmitWish} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
            <input
              type="text"
              required
              maxLength={120}
              value={wishName}
              onChange={(e) => setWishName(e.target.value)}
              placeholder="Nama Anda"
              style={{
                width: '100%',
                padding: '0.52rem 0.75rem',
                borderRadius: '8px',
                border: `1px solid ${subtleBorder}`,
                backgroundColor: isLightBg ? '#fafafa' : 'rgba(0,0,0,0.25)',
                color: ds.textColor,
              }}
            />
            <textarea
              required
              rows={3}
              maxLength={600}
              value={wishText}
              onChange={(e) => setWishText(e.target.value)}
              placeholder="Tuliskan doa atau ucapan terbaik..."
              style={{
                width: '100%',
                padding: '0.52rem 0.75rem',
                borderRadius: '8px',
                border: `1px solid ${subtleBorder}`,
                backgroundColor: isLightBg ? '#fafafa' : 'rgba(0,0,0,0.25)',
                color: ds.textColor,
              }}
            />
            {wishFeedback && (
              <div style={{ fontSize: '0.82rem', color: wishFeedback.type === 'ok' ? '#26a269' : '#e01b24' }}>
                {wishFeedback.text}
              </div>
            )}
            <button
              type="submit"
              disabled={wishSubmitting}
              style={{
                padding: '0.56rem 1rem',
                borderRadius: '8px',
                border: `1px solid ${ds.primaryColor}`,
                backgroundColor: 'transparent',
                color: ds.primaryColor,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {wishSubmitting ? 'Mengirim...' : 'Kirim Ucapan'}
            </button>
          </form>

          {localWishes.length > 0 && settings.showGuestbookPublic !== false && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxHeight: '280px', overflowY: 'auto' }}>
              {localWishes.map((w) => (
                <div
                  key={w.id}
                  style={{
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    border: `1px solid ${subtleBorder}`,
                    backgroundColor: isLightBg ? '#fafafa' : 'rgba(0,0,0,0.18)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                    <strong style={{ fontSize: '0.86rem', color: ds.primaryColor }}>{w.guestName}</strong>
                    <span className="font-mono-yaru" style={{ fontSize: '0.68rem', color: mutedText }}>
                      {formatTimestampId(w.createdAt)}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.85rem', lineHeight: 1.5, color: ds.textColor }}>{w.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    if (key === 'closing') {
      return (
        <section key="closing" className={animClass} style={{ ...cardStyle, textAlign: 'center' }}>
          <OrnamentDivider type={ds.ornament} color={ds.primaryColor} accent={ds.accentColor} />
          <p style={{ margin: '0 auto', maxWidth: '480px', fontSize: `${0.9 * scaleMult}rem`, lineHeight: 1.65, color: mutedText }}>
            {ed.closing || cat.defaultClosing}
          </p>
          <div className={headingFont} style={{ marginTop: '0.85rem', fontSize: `${1.3 * scaleMult}rem`, color: ds.primaryColor, fontWeight: 700 }}>
            {invitation.category === 'wedding'
              ? `${ed.groomName || 'Mempelai Pria'} & ${ed.brideName || 'Mempelai Wanita'}`
              : ed.hostName || ed.familyName || ed.organizerName || ed.parentsName || invitation.title}
          </div>
          {!embedded && (
            <div style={{ marginTop: '1.15rem' }}>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.48rem 0.95rem',
                  borderRadius: '999px',
                  border: `1px solid ${subtleBorder}`,
                  color: ds.textColor,
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                }}
              >
                <Share2 size={14} />
                Bagikan via WhatsApp
              </a>
            </div>
          )}
        </section>
      );
    }

    return null;
  };

  return (
    <>
      {audioElement}
      <div
        className={bodyFont}
        style={{
          ...wrapperBg,
          color: ds.textColor,
          minHeight: embedded ? '100%' : '100vh',
          padding: embedded ? '0.85rem 0.65rem' : '1.5rem 0.9rem 4rem',
          position: 'relative',
        }}
      >
      <div
        style={{
          maxWidth: embedded ? '100%' : '620px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: embedded ? '0.85rem' : '1.15rem',
        }}
      >
        {order.map((sec) => renderSection(sec))}

        <div className="font-mono-yaru" style={{ textAlign: 'center', fontSize: '0.72rem', color: mutedText, paddingTop: '0.5rem' }}>
          Dibuat dengan{' '}
          <a href="/" style={{ color: ds.primaryColor, textDecoration: 'none', fontWeight: 700 }}>
            e-invitation
          </a>
        </div>
      </div>

      {/* Music player toggle */}
      {ds.musicUrl && !embedded && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={playingMusic ? 'Matikan musik' : 'Putar musik'}
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            right: '1.25rem',
            zIndex: 50,
            width: '44px',
            height: '44px',
            borderRadius: '999px',
            border: `2px solid ${ds.primaryColor}`,
            backgroundColor: ds.surfaceColor,
            color: ds.primaryColor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
          }}
        >
          <span className={playingMusic ? 'inv-spin' : ''} style={{ display: 'flex' }}>
            {playingMusic ? <Music size={18} /> : <VolumeX size={18} />}
          </span>
        </button>
      )}

      {/* Gallery lightbox */}
      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            backgroundColor: 'rgba(0,0,0,0.88)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="Tutup foto"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              backgroundColor: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '999px',
              width: '38px',
              height: '38px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} />
          </button>
          <img
            src={lightboxImg.url}
            alt={lightboxImg.caption || 'Foto galeri'}
            style={{ maxWidth: '94vw', maxHeight: '80vh', borderRadius: '10px', objectFit: 'contain' }}
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxImg.caption && (
            <p style={{ color: '#f7f7f7', marginTop: '0.7rem', fontSize: '0.9rem' }}>{lightboxImg.caption}</p>
          )}
        </div>
      )}
      </div>
    </>
  );
}
