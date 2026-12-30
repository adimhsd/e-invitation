import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { collection, deleteDoc, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  Save,
  Eye,
  Users,
  MessageSquareHeart,
  Share2,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Globe,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCategoryDef } from '../config/categories';
import {
  COLOR_PALETTES,
  DEFAULT_ENABLED_SECTIONS,
  DEFAULT_SECTION_ORDER,
  FONT_OPTIONS,
  ORNAMENT_OPTIONS,
  SECTION_LABELS,
} from '../config/templates';
import type {
  AnimationKey,
  FontKey,
  GalleryItem,
  InvitationDoc,
  InvitationMediaDoc,
  InvitationStatus,
  OrnamentKey,
  SectionKey,
} from '../types/invitation';
import { compressImageFile, convertDataUrlToJpeg } from '../utils/imageCompress';
import { formatDateId, slugifyText } from '../utils/whatsapp';
import { InvitationRenderer } from '../components/InvitationRenderer';
import { ShareModal } from '../components/ShareModal';
import { InvitationStatusBadge } from '../components/StatusBadge';
import { GoogleGIcon } from '../components/GoogleGIcon';
import { MusicUrlHelp } from '../components/MusicUrlHelp';

type EditorTab = 'info' | 'design' | 'media' | 'sections' | 'settings';

export function EditInvitationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading, login, getIdToken } = useAuth();
  const { showToast } = useToast();

  const [inv, setInv] = useState<InvitationDoc | null>(null);
  const [savedStatus, setSavedStatus] = useState<InvitationStatus>('draft');
  const [fetching, setFetching] = useState(true);
  const [tab, setTab] = useState<EditorTab>('info');
  const [saving, setSaving] = useState(false);
  const [optimizingCover, setOptimizingCover] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [mediaDocs, setMediaDocs] = useState<InvitationMediaDoc[]>([]);
  const [slugInput, setSlugInput] = useState('');
  const [slugMsg, setSlugMsg] = useState('');

  useEffect(() => {
    if (!user || !id) {
      setFetching(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'invitations', id));
        if (!snap.exists()) {
          if (active) setInv(null);
          return;
        }
        const data = { id: snap.id, ...(snap.data() as Omit<InvitationDoc, 'id'>) };
        if (active) {
          setInv(data);
          setSavedStatus(data.status);
          setSlugInput(data.slug);
        }
        const mediaSnap = await getDocs(
          query(collection(db, 'invitation_media'), where('ownerId', '==', user.uid))
        );
        if (active) {
          setMediaDocs(
            mediaSnap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<InvitationMediaDoc, 'id'>) }))
              .filter((m) => m.invitationId === id)
              .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
          );
        }
      } catch (err) {
        console.error('Load invitation error:', err);
        if (active) {
          showToast('Gagal memuat data undangan. Silakan muat ulang halaman.', 'error');
        }
      } finally {
        if (active) setFetching(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, id]);

  if (loading || fetching) {
    return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat editor...</div>;
  }

  if (!user) {
    return (
      <div style={{ maxWidth: '500px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>Editor Undangan</h1>
          <p style={{ margin: '0 0 1.2rem', color: 'var(--text-secondary)' }}>Login untuk mengedit undangan Anda.</p>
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
      <div style={{ maxWidth: '520px', margin: '3.5rem auto', padding: '0 1rem', textAlign: 'center' }}>
        <div className="yaru-card" style={{ padding: '2rem' }}>
          <h2 style={{ margin: '0 0 0.5rem' }}>Undangan Tidak Ditemukan</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Anda tidak memiliki akses atau undangan sudah dihapus.</p>
          <button type="button" onClick={() => navigate('/dashboard/invitations')} className="yaru-btn-primary">
            Kembali ke Daftar
          </button>
        </div>
      </div>
    );
  }

  const catDef = getCategoryDef(inv.category);
  const coverMediaDoc = mediaDocs.find((m) => inv.coverPhotoUrl === `/api/media/${m.id}`);
  const resolvedCoverPreview = coverMediaDoc
    ? `data:${coverMediaDoc.mimeType};base64,${coverMediaDoc.dataBase64}`
    : inv.coverPhotoUrl;

  const galleryPreview: GalleryItem[] = mediaDocs
    .filter((m) => m.kind === 'gallery')
    .map((m) => ({
      id: m.id,
      url: `data:${m.mimeType};base64,${m.dataBase64}`,
      caption: m.caption || '',
      sortOrder: m.sortOrder || 0,
    }));

  const isLocked = Boolean(inv.archivedByAdmin || savedStatus === 'archived' || savedStatus === 'expired');

  const handleSaveChanges = async (overrideStatus?: InvitationStatus) => {
    if (isLocked) {
      showToast(
        inv.archivedByAdmin
          ? 'Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'
          : 'Undangan berstatus diarsipkan atau kedaluwarsa tidak dapat diubah.',
        'error'
      );
      return;
    }
    const targetStatus: InvitationStatus = overrideStatus ?? inv.status;
    const cleanTitle = inv.title.trim();
    if (!cleanTitle) {
      showToast('Judul undangan wajib diisi.', 'error');
      setTab('info');
      return;
    }
    const mapsUrl = String(inv.eventData.mapsUrl || '').trim();
    const googleMapsRe =
      /^https:\/\/(((www\.)?google\.(com|co\.id|co\.uk|co\.jp|co\.in|co\.nz|co\.za|co\.kr|co\.th|com\.au|com\.sg|com\.my|com\.ph|com\.br|com\.mx|com\.tr|com\.tw|com\.hk|com\.vn|de|fr|es|it|nl|ca|pl|se|ch|at|be|dk|fi|no|pt|ie)\/maps([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(maps\.google\.(com|co\.id|co\.uk|co\.jp|co\.in|co\.nz|co\.za|co\.kr|co\.th|com\.au|com\.sg|com\.my|com\.ph|com\.br|com\.mx|com\.tr|com\.tw|com\.hk|com\.vn|de|fr|es|it|nl|ca|pl|se|ch|at|be|dk|fi|no|pt|ie)((\/maps([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(\/?([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)))|(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(goo\.gl\/maps\/[A-Za-z0-9_-]+([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?))$/;
    const dotSegmentRe = /(\/|%2f)(\.|%2e){1,2}(\/|%2f|[?#]|$)/i;
    if (mapsUrl && (!googleMapsRe.test(mapsUrl) || dotSegmentRe.test(mapsUrl))) {
      showToast('Tautan Google Maps harus berupa URL https:// Google Maps yang valid.', 'error');
      setTab('info');
      return;
    }
    const musicUrl = String(inv.designSettings.musicUrl || '').trim();
    const bgUrl = String(inv.designSettings.backgroundImageUrl || '').trim();
    const hostHttpsRe = /^https:\/\/([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%-]*)?$/;
    if (musicUrl && !hostHttpsRe.test(musicUrl)) {
      showToast('URL musik latar harus berupa https:// yang valid.', 'error');
      setTab('design');
      return;
    }
    if (bgUrl && !hostHttpsRe.test(bgUrl)) {
      showToast('URL gambar latar harus berupa https:// yang valid.', 'error');
      setTab('design');
      return;
    }
    const coverPhotoUrl = String(inv.coverPhotoUrl || '').trim();
    const mediaPathRe = /^\/api\/media\/[a-zA-Z0-9_-]{1,128}$/;
    if (coverPhotoUrl && !hostHttpsRe.test(coverPhotoUrl) && !mediaPathRe.test(coverPhotoUrl)) {
      showToast('URL foto utama harus berupa tautan https:// atau foto yang diunggah.', 'error');
      setTab('media');
      return;
    }

    setSaving(true);
    setSlugMsg('');
    try {
      const token = await getIdToken();
      const cleanSlug = slugifyText(slugInput);
      if (cleanSlug !== inv.slug) {
        const resp = await fetch('/api/slugs/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ slug: cleanSlug, invitationId: inv.id }),
        });
        const json = await resp.json();
        if (!resp.ok) {
          setSlugMsg(json.error || 'Slug tidak tersedia.');
          showToast(json.error || 'Slug gagal diubah.', 'error');
          setSaving(false);
          return;
        }
        // Immediately sync slug in local state because claim committed atomically
        setInv((prev) => (prev ? { ...prev, slug: cleanSlug } : prev));
        setSlugInput(cleanSlug);
      }

      const payload = {
        title: cleanTitle.slice(0, 160),
        status: targetStatus,
        eventData: { ...inv.eventData, mapsUrl },
        designSettings: { ...inv.designSettings, musicUrl, backgroundImageUrl: bgUrl },
        sections: inv.sections.length ? inv.sections : DEFAULT_SECTION_ORDER,
        enabledSections: inv.enabledSections || DEFAULT_ENABLED_SECTIONS,
        settings: inv.settings,
        coverPhotoUrl,
      };
      const patchResp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const patchJson = await patchResp.json().catch(() => ({}));
      if (!patchResp.ok) {
        throw new Error(patchJson.error || 'Gagal menyimpan perubahan undangan.');
      }

      const wasPublished = savedStatus === 'published';
      const nextStatus: InvitationStatus = (patchJson.status as InvitationStatus) || targetStatus;
      try {
        const refreshed = await getDoc(doc(db, 'invitations', inv.id));
        if (refreshed.exists()) {
          const data = { id: refreshed.id, ...(refreshed.data() as Omit<InvitationDoc, 'id'>) };
          setInv(data);
          setSavedStatus(data.status);
          setSlugInput(data.slug);
        } else {
          setInv((prev) =>
            prev
              ? {
                  ...prev,
                  ...payload,
                  slug: cleanSlug,
                  status: nextStatus,
                  publishedAt: patchJson.publishedAt ?? prev.publishedAt,
                }
              : prev
          );
          setSavedStatus(nextStatus);
        }
      } catch {
        setInv((prev) =>
          prev
            ? {
                ...prev,
                ...payload,
                slug: cleanSlug,
                status: nextStatus,
                publishedAt: patchJson.publishedAt ?? prev.publishedAt,
              }
            : prev
        );
        setSavedStatus(nextStatus);
      }

      showToast(
        nextStatus === 'published' && !wasPublished
          ? 'Undangan berhasil dipublikasikan!'
          : 'Perubahan undangan tersimpan!',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan perubahan undangan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'cover' | 'gallery') => {
    if (isLocked) {
      e.target.value = '';
      showToast(
        inv.archivedByAdmin
          ? 'Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'
          : 'Undangan berstatus diarsipkan atau kedaluwarsa tidak dapat diubah.',
        'error'
      );
      return;
    }
    const file = e.target.files?.[0];
    if (!file || !user) return;
    e.target.value = '';
    try {
      const compressed = await compressImageFile(file, { preferJpeg: kind === 'cover' });
      const token = await getIdToken();
      const caption = kind === 'cover' ? 'Foto Utama' : `Foto ${galleryPreview.length + 1}`;
      const sortOrder = kind === 'cover' ? 0 : galleryPreview.length + 1;
      const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}/media`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind,
          mimeType: compressed.mimeType,
          dataBase64: compressed.dataBase64,
          caption,
          sortOrder,
          setAsCover: kind === 'cover',
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal mengunggah foto.');
      setMediaDocs((prev) => [...prev, json.media as InvitationMediaDoc]);
      if (kind === 'cover') {
        setInv((prev) => (prev ? { ...prev, coverPhotoUrl: json.url } : prev));
      }
      showToast(`Foto diunggah (${compressed.sizeKB} KB).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto.', 'error');
    }
  };

  const handleOptimizeCoverForWhatsapp = async () => {
    if (isLocked || !coverMediaDoc || !resolvedCoverPreview) return;
    setOptimizingCover(true);
    try {
      const oldId = coverMediaDoc.id;
      const converted = await convertDataUrlToJpeg(resolvedCoverPreview);
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}/media`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind: 'cover',
          mimeType: converted.mimeType,
          dataBase64: converted.dataBase64,
          caption: 'Foto Utama',
          sortOrder: 0,
          setAsCover: true,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal mengoptimalkan foto utama.');

      const newMedia = json.media as InvitationMediaDoc;
      setMediaDocs((prev) => [...prev.filter((m) => m.id !== oldId), newMedia]);
      setInv((prev) => (prev ? { ...prev, coverPhotoUrl: json.url } : prev));
      // Best-effort cleanup of old WebP cover document
      deleteDoc(doc(db, 'invitation_media', oldId)).catch(() => {});
      showToast('Foto utama dioptimalkan ke JPEG agar tampil di preview WhatsApp.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengoptimalkan foto utama.', 'error');
    } finally {
      setOptimizingCover(false);
    }
  };

  const handleDeleteMedia = async (media: InvitationMediaDoc) => {
    if (isLocked) {
      showToast(
        inv.archivedByAdmin
          ? 'Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'
          : 'Undangan berstatus diarsipkan atau kedaluwarsa tidak dapat diubah.',
        'error'
      );
      return;
    }
    try {
      await deleteDoc(doc(db, 'invitation_media', media.id));
      setMediaDocs((prev) => prev.filter((m) => m.id !== media.id));
      if (inv.coverPhotoUrl === `/api/media/${media.id}`) {
        const token = await getIdToken();
        const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ coverPhotoUrl: '' }),
        });
        if (!resp.ok) {
          const json = await resp.json().catch(() => ({}));
          throw new Error(json.error || 'Foto dihapus, tetapi gagal mengosongkan cover.');
        }
        setInv((prev) => (prev ? { ...prev, coverPhotoUrl: '' } : prev));
      }
      showToast('Foto dihapus.', 'info');
    } catch (err) {
      console.error('Delete media error:', err);
      showToast(err instanceof Error ? err.message : 'Gagal menghapus foto.', 'error');
    }
  };

  const moveSection = (index: number, delta: number) => {
    const next = [...(inv.sections.length ? inv.sections : DEFAULT_SECTION_ORDER)];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setInv({ ...inv, sections: next });
  };

  const toggleSection = (sec: SectionKey) => {
    setInv({
      ...inv,
      enabledSections: {
        ...inv.enabledSections,
        [sec]: inv.enabledSections[sec] === false,
      },
    });
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '1.25rem 1rem 3rem' }}>
      {isLocked && (
        <div
          role="alert"
          className="yaru-card"
          style={{
            padding: '0.85rem 1rem',
            marginBottom: '1rem',
            borderColor: inv.archivedByAdmin ? 'var(--accent-danger)' : 'var(--accent-amber)',
            backgroundColor: inv.archivedByAdmin ? 'rgba(224,27,36,0.1)' : 'rgba(245,194,17,0.1)',
            color: 'var(--text-primary)',
            fontSize: '0.86rem',
            lineHeight: 1.5,
          }}
        >
          {inv.archivedByAdmin ? (
            <>
              <strong style={{ color: 'var(--accent-danger)' }}>Undangan Diarsipkan oleh Administrator:</strong>{' '}
              Undangan ini dikunci dan tidak dapat diubah, dihapus, atau dipublikasikan kembali.
              {inv.archivedReason ? ` Alasan: ${inv.archivedReason}` : ''}
            </>
          ) : savedStatus === 'expired' ? (
            <>
              <strong style={{ color: 'var(--accent-amber)' }}>Undangan Kedaluwarsa:</strong>{' '}
              Masa aktif undangan ini telah berakhir sehingga konten dan status tidak dapat diubah kembali.
            </>
          ) : (
            <>
              <strong style={{ color: 'var(--accent-amber)' }}>Undangan Diarsipkan:</strong>{' '}
              Undangan ini dikunci dalam status arsip. Hubungi administrator platform jika perlu memulihkannya ke Draft.
            </>
          )}
        </div>
      )}

      {/* Top Action Bar */}
      <div
        className="yaru-card"
        style={{
          padding: '0.85rem 1rem',
          marginBottom: '1.15rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.7rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
          <Link to="/dashboard/invitations" className="yaru-btn-secondary" style={{ padding: '0.4rem 0.65rem', textDecoration: 'none' }}>
            <ArrowLeft size={16} />
          </Link>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {inv.title}
              </h1>
              <InvitationStatusBadge status={inv.status} />
            </div>
            <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {catDef.label} • /{inv.slug}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <Link to={`/dashboard/invitations/${inv.id}/guests`} className="yaru-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.42rem 0.7rem', textDecoration: 'none' }}>
            <Users size={14} /> Tamu
          </Link>
          <Link to={`/dashboard/invitations/${inv.id}/rsvp`} className="yaru-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.42rem 0.7rem', textDecoration: 'none' }}>
            <MessageSquareHeart size={14} /> RSVP
          </Link>
          <Link to={`/preview/${inv.id}`} className="yaru-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.42rem 0.7rem', textDecoration: 'none' }}>
            <Eye size={14} /> Preview
          </Link>
          <button type="button" onClick={() => setShareOpen(true)} className="yaru-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.42rem 0.7rem' }}>
            <Share2 size={14} /> Bagikan
          </button>
          {!isLocked && savedStatus === 'draft' && (
            <button type="button" disabled={saving} onClick={() => handleSaveChanges('published')} className="yaru-btn-primary" style={{ fontSize: '0.82rem', padding: '0.44rem 0.9rem' }}>
              <Globe size={14} /> {saving ? 'Memproses...' : 'Publikasikan'}
            </button>
          )}
          <button
            type="button"
            disabled={saving || isLocked}
            onClick={() => handleSaveChanges()}
            className={!isLocked && savedStatus === 'draft' ? 'yaru-btn-secondary' : 'yaru-btn-primary'}
            style={{ fontSize: '0.82rem', padding: '0.44rem 0.9rem' }}
          >
            <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </div>

      {/* Main split */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '1.15rem', alignItems: 'start' }}>
        <div className="yaru-card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
            {([
              { key: 'info', label: 'Info Acara' },
              { key: 'design', label: 'Desain' },
              { key: 'media', label: 'Foto & Galeri' },
              { key: 'sections', label: 'Susunan' },
              { key: 'settings', label: 'Publikasi' },
            ] as { key: EditorTab; label: string }[]).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={tab === t.key ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
                style={{ padding: '0.34rem 0.7rem', fontSize: '0.8rem' }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'info' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Judul Undangan</label>
                <input
                  type="text"
                  maxLength={160}
                  className="yaru-input"
                  value={inv.title}
                  onChange={(e) => setInv({ ...inv, title: e.target.value })}
                />
              </div>

              {catDef.fields.map((field) => (
                <div key={field.key}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                    {field.label}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      maxLength={field.maxLength}
                      className="yaru-textarea"
                      value={inv.eventData[field.key] || ''}
                      onChange={(e) =>
                        setInv({ ...inv, eventData: { ...inv.eventData, [field.key]: e.target.value } })
                      }
                      placeholder={field.placeholder}
                    />
                  ) : (
                    <input
                      type={field.type}
                      maxLength={field.maxLength}
                      className="yaru-input"
                      value={inv.eventData[field.key] || ''}
                      onChange={(e) =>
                        setInv({ ...inv, eventData: { ...inv.eventData, [field.key]: e.target.value } })
                      }
                      placeholder={field.placeholder}
                    />
                  )}
                </div>
              ))}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Salam Pembuka</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  className="yaru-textarea"
                  value={inv.eventData.greeting || ''}
                  onChange={(e) => setInv({ ...inv, eventData: { ...inv.eventData, greeting: e.target.value } })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Kalimat Penutup</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  className="yaru-textarea"
                  value={inv.eventData.closing || ''}
                  onChange={(e) => setInv({ ...inv, eventData: { ...inv.eventData, closing: e.target.value } })}
                />
              </div>
            </div>
          )}

          {tab === 'design' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {COLOR_PALETTES.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    className="yaru-btn-secondary"
                    style={{ padding: '0.25rem 0.55rem', fontSize: '0.74rem' }}
                    onClick={() =>
                      setInv({
                        ...inv,
                        designSettings: {
                          ...inv.designSettings,
                          primaryColor: p.primary,
                          accentColor: p.accent,
                          backgroundColor: p.bg,
                          surfaceColor: p.surface,
                          textColor: p.text,
                        },
                      })
                    }
                  >
                    <span style={{ width: '10px', height: '10px', borderRadius: '999px', backgroundColor: p.primary }} />
                    {p.name}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Warna Utama</label>
                  <input type="color" value={inv.designSettings.primaryColor} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, primaryColor: e.target.value } })} style={{ width: '100%', height: '36px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Warna Aksen</label>
                  <input type="color" value={inv.designSettings.accentColor} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, accentColor: e.target.value } })} style={{ width: '100%', height: '36px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Latar Belakang</label>
                  <input type="color" value={inv.designSettings.backgroundColor} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, backgroundColor: e.target.value } })} style={{ width: '100%', height: '36px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Warna Teks</label>
                  <input type="color" value={inv.designSettings.textColor} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, textColor: e.target.value } })} style={{ width: '100%', height: '36px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Font Judul</label>
                  <select className="yaru-select" value={inv.designSettings.fontHeading} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, fontHeading: e.target.value as FontKey } })}>
                    {FONT_OPTIONS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Font Isi</label>
                  <select className="yaru-select" value={inv.designSettings.fontBody} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, fontBody: e.target.value as FontKey } })}>
                    {FONT_OPTIONS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Ornamen</label>
                  <select className="yaru-select" value={inv.designSettings.ornament} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, ornament: e.target.value as OrnamentKey } })}>
                    {ORNAMENT_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Animasi</label>
                  <select className="yaru-select" value={inv.designSettings.animation} onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, animation: e.target.value as AnimationKey } })}>
                    <option value="fade-up">Fade Up</option>
                    <option value="fade">Fade</option>
                    <option value="zoom">Zoom</option>
                    <option value="none">Tanpa Animasi</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>Mode Background</label>
                <select
                  className="yaru-select"
                  value={inv.designSettings.backgroundMode}
                  onChange={(e) =>
                    setInv({
                      ...inv,
                      designSettings: {
                        ...inv.designSettings,
                        backgroundMode: e.target.value as 'solid' | 'gradient' | 'image',
                      },
                    })
                  }
                >
                  <option value="gradient">Gradasi Halus</option>
                  <option value="solid">Warna Solid</option>
                  <option value="image">Gambar Latar (URL)</option>
                </select>
                {inv.designSettings.backgroundMode === 'image' && (
                  <input
                    type="url"
                    className="yaru-input"
                    style={{ marginTop: '0.4rem' }}
                    value={inv.designSettings.backgroundImageUrl || ''}
                    onChange={(e) =>
                      setInv({
                        ...inv,
                        designSettings: { ...inv.designSettings, backgroundImageUrl: e.target.value },
                      })
                    }
                    placeholder="https://..."
                  />
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem' }}>URL Musik Latar (MP3 https://)</label>
                <input
                  type="url"
                  className="yaru-input"
                  value={inv.designSettings.musicUrl || ''}
                  onChange={(e) => setInv({ ...inv, designSettings: { ...inv.designSettings, musicUrl: e.target.value } })}
                  placeholder="https://files.catbox.moe/namafile.mp3"
                />
                <MusicUrlHelp url={inv.designSettings.musicUrl} />
              </div>
            </div>
          )}

          {tab === 'media' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.95rem', fontWeight: 700 }}>Foto Utama / Cover</h3>
                {resolvedCoverPreview && (
                  <img
                    src={resolvedCoverPreview}
                    alt="Cover"
                    style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', borderRadius: '10px', marginBottom: '0.5rem' }}
                  />
                )}
                <label
                  className="yaru-btn-secondary"
                  style={{ width: '100%', cursor: isLocked ? 'not-allowed' : 'pointer', opacity: isLocked ? 0.55 : 1 }}
                >
                  <Upload size={15} /> Unggah Foto Utama
                  <input type="file" accept="image/*" hidden disabled={isLocked} onChange={(e) => handleUploadMedia(e, 'cover')} />
                </label>
                <input
                  type="url"
                  className="yaru-input"
                  disabled={isLocked}
                  style={{ marginTop: '0.45rem', fontSize: '0.82rem' }}
                  value={inv.coverPhotoUrl.startsWith('/api/media/') ? '' : inv.coverPhotoUrl}
                  onChange={(e) => setInv({ ...inv, coverPhotoUrl: e.target.value })}
                  placeholder="Atau tempel URL eksternal https://..."
                />

                {coverMediaDoc?.mimeType === 'image/webp' && !isLocked && (
                  <div
                    style={{
                      marginTop: '0.6rem',
                      padding: '0.65rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--accent-amber)',
                      backgroundColor: 'rgba(245, 194, 17, 0.1)',
                      fontSize: '0.78rem',
                      lineHeight: 1.45,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                    }}
                  >
                    <span>
                      Foto utama saat ini berformat <strong>WebP</strong>. Crawler WhatsApp sering tidak menampilkan gambar WebP pada preview link.
                    </span>
                    <button
                      type="button"
                      disabled={optimizingCover}
                      onClick={handleOptimizeCoverForWhatsapp}
                      className="yaru-btn-primary"
                      style={{ alignSelf: 'flex-start', fontSize: '0.76rem', padding: '0.35rem 0.7rem' }}
                    >
                      {optimizingCover ? 'Mengoptimalkan...' : 'Optimalkan ke JPEG untuk WhatsApp'}
                    </button>
                  </div>
                )}

                <div
                  style={{
                    marginTop: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-subtle)',
                    overflow: 'hidden',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div
                    className="font-mono-yaru"
                    style={{
                      fontSize: '0.68rem',
                      color: 'var(--text-muted)',
                      padding: '0.35rem 0.65rem',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    Pratinjau Link WhatsApp (Open Graph)
                  </div>
                  <img
                    src={resolvedCoverPreview || galleryPreview[0]?.url || '/og-default.png'}
                    alt="Pratinjau Open Graph"
                    style={{ width: '100%', maxHeight: '150px', objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{ padding: '0.55rem 0.7rem', display: 'flex', flexDirection: 'column', gap: '0.18rem' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {inv.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                      {[
                        catDef.label,
                        formatDateId(inv.category === 'wedding' ? inv.eventData.receptionDate || inv.eventData.date : inv.eventData.date),
                        inv.eventData.venueName || '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>
                    <div className="font-mono-yaru" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      e-invitation.cloud.run/{inv.slug}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.9rem' }}>
                <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.95rem', fontWeight: 700 }}>
                  Galeri Foto ({galleryPreview.length})
                </h3>
                <label
                  className="yaru-btn-primary"
                  style={{ width: '100%', cursor: isLocked ? 'not-allowed' : 'pointer', opacity: isLocked ? 0.55 : 1, marginBottom: '0.75rem' }}
                >
                  <Upload size={15} /> Tambah Foto Galeri
                  <input type="file" accept="image/*" hidden disabled={isLocked} onChange={(e) => handleUploadMedia(e, 'gallery')} />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.55rem' }}>
                  {mediaDocs
                    .filter((m) => m.kind === 'gallery')
                    .map((m) => (
                      <div key={m.id} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-subtle)', aspectRatio: '1 / 1' }}>
                        <img
                          src={`data:${m.mimeType};base64,${m.dataBase64}`}
                          alt={m.caption}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {!isLocked && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(m)}
                            aria-label="Hapus foto"
                            style={{
                              position: 'absolute',
                              top: '4px',
                              right: '4px',
                              backgroundColor: 'rgba(0,0,0,0.65)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              padding: '4px',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'sections' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {(inv.sections.length ? inv.sections : DEFAULT_SECTION_ORDER).map((sec, idx, arr) => {
                const meta = SECTION_LABELS[sec];
                if (!meta) return null;
                const isOn = inv.enabledSections[sec] !== false;
                return (
                  <div
                    key={sec}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: 1, cursor: 'pointer' }}>
                      <input type="checkbox" checked={isOn} onChange={() => toggleSection(sec)} />
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{meta.label}</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{meta.description}</div>
                      </div>
                    </label>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button type="button" disabled={idx === 0} onClick={() => moveSection(idx, -1)} className="yaru-btn-secondary" style={{ padding: '0.26rem' }} aria-label="Naikkan">
                        <ArrowUp size={13} />
                      </button>
                      <button type="button" disabled={idx === arr.length - 1} onClick={() => moveSection(idx, 1)} className="yaru-btn-secondary" style={{ padding: '0.26rem' }} aria-label="Turunkan">
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Status Publikasi</label>
                <select
                  className="yaru-select"
                  disabled={isLocked}
                  value={inv.status}
                  onChange={(e) => setInv({ ...inv, status: e.target.value as InvitationStatus })}
                >
                  <option value="draft" disabled={isLocked}>Draft (Belum Publik)</option>
                  <option value="published" disabled={isLocked}>Published (Aktif Publik)</option>
                  <option value="archived" disabled={isLocked}>Archived (Diarsipkan)</option>
                  <option value="expired">Expired (Kedaluwarsa)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>URL Publik (Slug)</label>
                <input
                  type="text"
                  maxLength={80}
                  className="yaru-input font-mono-yaru"
                  value={slugInput}
                  onChange={(e) => setSlugInput(slugifyText(e.target.value))}
                />
                {slugMsg && <div style={{ color: 'var(--accent-danger)', fontSize: '0.76rem', marginTop: '0.25rem' }}>{slugMsg}</div>}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={inv.settings.allowRsvp !== false}
                  onChange={(e) => setInv({ ...inv, settings: { ...inv.settings, allowRsvp: e.target.checked } })}
                />
                Aktifkan formulir RSVP
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={inv.settings.allowWishes !== false}
                  onChange={(e) => setInv({ ...inv, settings: { ...inv.settings, allowWishes: e.target.checked } })}
                />
                Aktifkan buku tamu &amp; ucapan
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={Boolean(inv.settings.moderateWishes)}
                  onChange={(e) => setInv({ ...inv, settings: { ...inv.settings, moderateWishes: e.target.checked } })}
                />
                Moderasi ucapan sebelum tampil ke publik
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={inv.settings.showGuestbookPublic !== false}
                  onChange={(e) => setInv({ ...inv, settings: { ...inv.settings, showGuestbookPublic: e.target.checked } })}
                />
                Tampilkan daftar ucapan di halaman undangan
              </label>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Template Pesan WhatsApp
                </label>
                <textarea
                  rows={5}
                  maxLength={2000}
                  className="yaru-textarea"
                  value={inv.settings.whatsappMessage}
                  onChange={(e) => setInv({ ...inv, settings: { ...inv.settings, whatsappMessage: e.target.value } })}
                />
                <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Gunakan placeholder: [NAMA_TAMU], [JUDUL_ACARA], [LINK UNDANGAN]
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live mobile preview */}
        <div
          className="yaru-card"
          style={{
            overflow: 'hidden',
            position: 'sticky',
            top: '72px',
            maxHeight: '82vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            className="font-mono-yaru"
            style={{
              padding: '0.55rem 0.9rem',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              fontSize: '0.74rem',
              color: 'var(--text-muted)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>Live Preview</span>
            <span>/{inv.slug}</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <InvitationRenderer
              mode="preview"
              embedded
              invitation={{
                title: inv.title,
                category: inv.category,
                slug: inv.slug,
                eventData: inv.eventData,
                designSettings: inv.designSettings,
                sections: inv.sections,
                enabledSections: inv.enabledSections,
                settings: inv.settings,
                coverPhotoUrl: resolvedCoverPreview,
              }}
              gallery={galleryPreview}
            />
          </div>
        </div>
      </div>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={inv.title}
        slug={inv.slug}
        status={savedStatus}
        whatsappTemplate={inv.settings.whatsappMessage || profile?.defaultWhatsappMessage}
      />
    </div>
  );
}
