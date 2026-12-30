import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { ArrowLeft, Globe, Copy } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { GalleryItem, InvitationDoc, InvitationMediaDoc, PersonalizedGuest } from '../types/invitation';
import { InvitationRenderer } from '../components/InvitationRenderer';
import { InvitationStatusBadge } from '../components/StatusBadge';
import { GoogleGIcon } from '../components/GoogleGIcon';

const PREVIEW_PERSONALIZED_GUEST: PersonalizedGuest = {
  guestName: 'Bapak/Ibu Tamu Undangan',
  guestCode: 'PREVIEW',
  attendanceStatus: 'pending',
  numberOfGuests: 0,
};

export function PreviewInvitationPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading, login, getIdToken } = useAuth();
  const { showToast } = useToast();

  const [inv, setInv] = useState<InvitationDoc | null>(null);
  const [mediaDocs, setMediaDocs] = useState<InvitationMediaDoc[]>([]);
  const [fetching, setFetching] = useState(true);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!user || !id) {
      setFetching(false);
      return;
    }
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'invitations', id));
        if (snap.exists()) {
          setInv({ id: snap.id, ...(snap.data() as Omit<InvitationDoc, 'id'>) });
          const mSnap = await getDocs(
            query(collection(db, 'invitation_media'), where('ownerId', '==', user.uid))
          );
          setMediaDocs(
            mSnap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<InvitationMediaDoc, 'id'>) }))
              .filter((m) => m.invitationId === id)
              .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `invitations/${id}`);
      } finally {
        setFetching(false);
      }
    })();
  }, [user, id]);

  if (loading || fetching) {
    return <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat pratinjau...</div>;
  }

  if (!user) {
    return (
      <div style={{ maxWidth: '480px', margin: '4rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>Pratinjau Privat</h1>
          <p style={{ margin: '0 0 1.2rem', color: 'var(--text-secondary)' }}>Login sebagai pemilik untuk melihat pratinjau undangan ini.</p>
          <button type="button" onClick={login} className="yaru-btn-secondary">
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  if (!inv) {
    return (
      <div style={{ maxWidth: '480px', margin: '4rem auto', padding: '0 1rem', textAlign: 'center' }}>
        <div className="yaru-card" style={{ padding: '2rem' }}>
          <h2 style={{ margin: '0 0 0.5rem' }}>Undangan Tidak Ditemukan</h2>
          <Link to="/dashboard" className="yaru-btn-primary" style={{ textDecoration: 'none' }}>Kembali ke Dashboard</Link>
        </div>
      </div>
    );
  }

  const coverDoc = mediaDocs.find((m) => inv.coverPhotoUrl === `/api/media/${m.id}`);
  const resolvedCover = coverDoc ? `data:${coverDoc.mimeType};base64,${coverDoc.dataBase64}` : inv.coverPhotoUrl;
  const gallery: GalleryItem[] = mediaDocs
    .filter((m) => m.kind === 'gallery')
    .map((m) => ({
      id: m.id,
      url: `data:${m.mimeType};base64,${m.dataBase64}`,
      caption: m.caption || '',
      sortOrder: m.sortOrder || 0,
    }));

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'published' }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(json.error || 'Gagal mempublikasikan undangan.');
      }
      setInv({
        ...inv,
        status: 'published',
        publishedAt: json.publishedAt ?? inv.publishedAt ?? new Date().toISOString(),
      });
      showToast('Undangan telah dipublikasikan!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mempublikasikan undangan.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${inv.slug}`);
      showToast('Tautan publik disalin!', 'success');
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  };

  return (
    <div>
      <div
        className="yaru-navbar"
        style={{
          padding: '0.55rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Link to={`/dashboard/invitations/${inv.id}/edit`} className="yaru-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem', textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Kembali ke Editor
          </Link>
          <InvitationStatusBadge status={inv.status} />
        </div>
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <button type="button" onClick={handleCopy} className="yaru-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}>
            <Copy size={14} /> Salin Link
          </button>
          {inv.status === 'draft' && !inv.archivedByAdmin && (
            <button type="button" disabled={publishing} onClick={handlePublish} className="yaru-btn-primary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
              <Globe size={14} /> {publishing ? 'Memproses...' : 'Publikasikan'}
            </button>
          )}
        </div>
      </div>

      <InvitationRenderer
        mode="preview"
        invitation={{
          title: inv.title,
          category: inv.category,
          slug: inv.slug,
          eventData: inv.eventData,
          designSettings: inv.designSettings,
          sections: inv.sections,
          enabledSections: inv.enabledSections,
          settings: inv.settings,
          coverPhotoUrl: resolvedCover,
        }}
        gallery={gallery}
        personalizedGuest={PREVIEW_PERSONALIZED_GUEST}
      />
    </div>
  );
}
