import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MailX, Archive, Clock } from 'lucide-react';
import { InvitationRenderer, type InvitationRendererData } from '../components/InvitationRenderer';
import type { GalleryItem, PersonalizedGuest, WishDoc } from '../types/invitation';

interface PublicPayload {
  invitation: InvitationRendererData;
  gallery: GalleryItem[];
  wishes: WishDoc[];
  personalizedGuest: PersonalizedGuest | null;
}

export function PublicInvitationPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<PublicPayload | null>(null);
  const [errorState, setErrorState] = useState<{ code: string; message: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const toParam = searchParams.get('to') || '';
  const codeParam = searchParams.get('code') || '';

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const qs = new URLSearchParams();
    if (toParam) qs.set('to', toParam);
    if (codeParam) qs.set('code', codeParam);

    fetch(`/api/public/invitations/${encodeURIComponent(slug)}${qs.toString() ? `?${qs.toString()}` : ''}`)
      .then(async (resp) => {
        const json = await resp.json();
        if (!resp.ok) {
          if (active) setErrorState({ code: json.code || 'NOT_FOUND', message: json.error || 'Undangan tidak ditemukan.' });
          return;
        }
        if (active) {
          setData(json as PublicPayload);
          document.title = json.invitation?.title
            ? `${json.invitation.title} — Undangan Digital`
            : 'Undangan Digital — e-invitation';
        }
        fetch(`/api/public/invitations/${encodeURIComponent(slug)}/view`, { method: 'POST' }).catch(() => {});
      })
      .catch(() => {
        if (active) setErrorState({ code: 'ERROR', message: 'Gagal memuat undangan. Periksa koneksi internet Anda.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, toParam, codeParam]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.88rem',
        }}
      >
        Membuka undangan...
      </div>
    );
  }

  if (errorState || !data) {
    const code = errorState?.code || 'NOT_FOUND';
    const Icon = code === 'ARCHIVED' ? Archive : code === 'EXPIRED' ? Clock : MailX;
    const statusHeading =
      code === 'ARCHIVED'
        ? 'Undangan Telah Diarsipkan'
        : code === 'EXPIRED'
          ? 'Masa Aktif Berakhir'
          : 'Undangan Tidak Ditemukan';

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem 1rem',
        }}
      >
        <div className="yaru-card" style={{ maxWidth: '460px', width: '100%', padding: '2.2rem 1.6rem', textAlign: 'center' }}>
          <span
            className="font-mono-yaru"
            style={{
              display: 'inline-block',
              fontSize: '0.74rem',
              color: 'var(--color-primary)',
              marginBottom: '0.85rem',
            }}
          >
            HTTP {code === 'ARCHIVED' || code === 'EXPIRED' ? '410' : '404'}
          </span>
          <div style={{ marginBottom: '0.85rem', color: 'var(--color-primary)' }}>
            <Icon size={40} style={{ margin: '0 auto' }} />
          </div>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 700 }}>{statusHeading}</h1>
          <p style={{ margin: '0 0 1.4rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {errorState?.message || 'Periksa kembali tautan yang Anda terima dari penyelenggara acara.'}
          </p>
          <Link to="/" className="yaru-btn-primary" style={{ textDecoration: 'none' }}>
            Kembali ke Beranda e-invitation
          </Link>
        </div>
      </div>
    );
  }

  return (
    <InvitationRenderer
      mode="public"
      invitation={data.invitation}
      gallery={data.gallery}
      wishes={data.wishes}
      personalizedGuest={data.personalizedGuest}
    />
  );
}
