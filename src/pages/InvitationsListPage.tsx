import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Plus,
  Search,
  LayoutGrid,
  List as ListIcon,
  Edit3,
  Eye,
  Copy,
  Share2,
  Archive,
  Trash2,
  Users,
  MessageSquareHeart,
  Globe,
  FileText,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { InvitationDoc, InvitationStatus } from '../types/invitation';
import { getCategoryDef } from '../config/categories';
import { InvitationStatusBadge } from '../components/StatusBadge';
import { ShareModal } from '../components/ShareModal';
import { GoogleGIcon } from '../components/GoogleGIcon';

export function InvitationsListPage() {
  const { user, profile, loading, login, getIdToken } = useAuth();
  const { showToast } = useToast();
  const [invitations, setInvitations] = useState<InvitationDoc[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvitationStatus>('all');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [shareTarget, setShareTarget] = useState<InvitationDoc | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setInvitations([]);
      return;
    }
    const q = query(collection(db, 'invitations'), where('ownerId', '==', user.uid));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<InvitationDoc, 'id'>) }))
          .sort((a, b) => {
            const ta = (a.updatedAt as { toMillis?: () => number } | null)?.toMillis?.() || 0;
            const tb = (b.updatedAt as { toMillis?: () => number } | null)?.toMillis?.() || 0;
            return tb - ta;
          });
        setInvitations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'invitations')
    );
  }, [user]);

  if (loading) {
    return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat undangan...</div>;
  }

  if (!user) {
    return (
      <div style={{ maxWidth: '520px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>Daftar Undangan Saya</h1>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Login terlebih dahulu untuk mengelola seluruh undangan Anda.
          </p>
          <button type="button" onClick={login} className="yaru-btn-secondary">
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  const filtered = invitations.filter((inv) => {
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      inv.title.toLowerCase().includes(q) ||
      inv.slug.toLowerCase().includes(q) ||
      getCategoryDef(inv.category).label.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const updateStatus = async (inv: InvitationDoc, nextStatus: InvitationStatus) => {
    setBusyId(inv.id);
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(json.error || 'Gagal memperbarui status undangan.');
      }
      const msg =
        nextStatus === 'published'
          ? 'Undangan berhasil dipublikasikan!'
          : nextStatus === 'draft'
            ? 'Undangan diubah menjadi draft.'
            : nextStatus === 'archived'
              ? 'Undangan diarsipkan.'
              : `Status diubah menjadi ${nextStatus}.`;
      showToast(msg, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status undangan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (inv: InvitationDoc) => {
    if (!window.confirm(`Hapus permanen undangan "${inv.title}" beserta daftar tamu, RSVP, foto, dan ucapannya?`)) {
      return;
    }
    setBusyId(inv.id);
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}/cascade`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menghapus undangan.');
      if (json.cleanupIncomplete) {
        showToast('Undangan dihapus, tetapi sebagian data terkait belum selesai dibersihkan.', 'error');
      } else {
        showToast('Undangan berhasil dihapus.', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus undangan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const copyLink = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${slug}`);
      showToast('Tautan undangan disalin!', 'success');
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  };

  const statusTabs: { key: 'all' | InvitationStatus; label: string }[] = [
    { key: 'all', label: `Semua (${invitations.length})` },
    { key: 'published', label: `Published (${invitations.filter((i) => i.status === 'published').length})` },
    { key: 'draft', label: `Draft (${invitations.filter((i) => i.status === 'draft').length})` },
    { key: 'archived', label: `Archived (${invitations.filter((i) => i.status === 'archived').length})` },
    { key: 'expired', label: `Expired (${invitations.filter((i) => i.status === 'expired').length})` },
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div>
          <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
            Kelola Undangan
          </span>
          <h1 style={{ margin: '0.15rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
            Daftar Undangan Anda
          </h1>
        </div>
        <Link to="/dashboard/create" className="yaru-btn-primary" style={{ textDecoration: 'none' }}>
          <Plus size={16} />
          Buat Undangan Baru
        </Link>
      </div>

      {/* Filters */}
      <div className="yaru-card" style={{ padding: '0.9rem', marginBottom: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="yaru-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, slug, atau kategori..."
              style={{ paddingLeft: '2.2rem' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={viewMode === 'card' ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
              style={{ padding: '0.48rem' }}
              aria-label="Tampilan kartu"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
              style={{ padding: '0.48rem' }}
              aria-label="Tampilan daftar"
            >
              <ListIcon size={16} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {statusTabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatusFilter(t.key)}
              className={statusFilter === t.key ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
              style={{ padding: '0.32rem 0.72rem', fontSize: '0.78rem', borderRadius: '999px' }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="yaru-card" style={{ padding: '2.2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Tidak ada undangan yang sesuai dengan filter.
        </div>
      ) : viewMode === 'card' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '0.95rem' }}>
          {filtered.map((inv) => {
            const cat = getCategoryDef(inv.category);
            return (
              <div key={inv.id} className="yaru-card yaru-card-hover" style={{ padding: '1.05rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <span className="yaru-badge" style={{ marginBottom: '0.35rem' }}>{cat.shortLabel}</span>
                    <h3 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {inv.title}
                    </h3>
                    <div className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                      /{inv.slug} • 👁 {inv.viewsCount || 0}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <InvitationStatusBadge status={inv.status} />
                    {inv.archivedByAdmin && (
                      <span
                        className="yaru-pill"
                        style={{
                          fontSize: '0.68rem',
                          padding: '0.12rem 0.48rem',
                          backgroundColor: 'rgba(224,27,36,0.16)',
                          color: 'var(--accent-danger)',
                        }}
                      >
                        Diarsipkan Admin
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                  <Link to={`/dashboard/invitations/${inv.id}/edit`} className="yaru-btn-secondary" style={{ fontSize: '0.78rem', padding: '0.38rem', textDecoration: 'none' }}>
                    <Edit3 size={13} /> Edit
                  </Link>
                  <Link to={`/preview/${inv.id}`} className="yaru-btn-secondary" style={{ fontSize: '0.78rem', padding: '0.38rem', textDecoration: 'none' }}>
                    <Eye size={13} /> Preview
                  </Link>
                  <Link to={`/dashboard/invitations/${inv.id}/guests`} className="yaru-btn-secondary" style={{ fontSize: '0.78rem', padding: '0.38rem', textDecoration: 'none' }}>
                    <Users size={13} /> Tamu
                  </Link>
                  <Link to={`/dashboard/invitations/${inv.id}/rsvp`} className="yaru-btn-secondary" style={{ fontSize: '0.78rem', padding: '0.38rem', textDecoration: 'none' }}>
                    <MessageSquareHeart size={13} /> RSVP &amp; Ucapan
                  </Link>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.65rem' }}>
                  {!inv.archivedByAdmin && inv.status === 'draft' && (
                    <button
                      type="button"
                      disabled={busyId === inv.id}
                      onClick={() => updateStatus(inv, 'published')}
                      className="yaru-btn-primary"
                      style={{ fontSize: '0.76rem', padding: '0.34rem 0.62rem' }}
                    >
                      <Globe size={13} /> Publikasikan
                    </button>
                  )}
                  {!inv.archivedByAdmin && inv.status === 'published' && (
                    <button
                      type="button"
                      disabled={busyId === inv.id}
                      onClick={() => updateStatus(inv, 'draft')}
                      className="yaru-btn-secondary"
                      style={{ fontSize: '0.76rem', padding: '0.34rem 0.62rem' }}
                    >
                      <FileText size={13} /> Jadikan Draft
                    </button>
                  )}
                  <button type="button" onClick={() => copyLink(inv.slug)} className="yaru-btn-secondary" style={{ fontSize: '0.76rem', padding: '0.34rem 0.58rem' }}>
                    <Copy size={13} />
                  </button>
                  <button type="button" onClick={() => setShareTarget(inv)} className="yaru-btn-secondary" style={{ fontSize: '0.76rem', padding: '0.34rem 0.58rem' }}>
                    <Share2 size={13} />
                  </button>
                  {!inv.archivedByAdmin && inv.status !== 'archived' && inv.status !== 'expired' && (
                    <button
                      type="button"
                      disabled={busyId === inv.id}
                      onClick={() => updateStatus(inv, 'archived')}
                      className="yaru-btn-secondary"
                      title="Arsipkan"
                      style={{ fontSize: '0.76rem', padding: '0.34rem 0.58rem' }}
                    >
                      <Archive size={13} />
                    </button>
                  )}
                  {!inv.archivedByAdmin && (
                    <button
                      type="button"
                      disabled={busyId === inv.id}
                      onClick={() => handleDelete(inv)}
                      className="yaru-btn-danger"
                      title="Hapus permanen"
                      style={{ fontSize: '0.76rem', padding: '0.34rem 0.58rem', marginLeft: 'auto' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="yaru-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem 0.9rem' }}>Judul</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Kategori</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Status</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Pengunjung</th>
                <th style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => (
                <tr key={inv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '0.75rem 0.9rem' }}>
                    <div style={{ fontWeight: 700 }}>{inv.title}</div>
                    <div className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>/{inv.slug}</div>
                  </td>
                  <td style={{ padding: '0.75rem 0.7rem' }}>{getCategoryDef(inv.category).shortLabel}</td>
                  <td style={{ padding: '0.75rem 0.7rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <InvitationStatusBadge status={inv.status} />
                      {inv.archivedByAdmin && (
                        <span
                          className="yaru-pill"
                          style={{
                            fontSize: '0.68rem',
                            padding: '0.12rem 0.48rem',
                            backgroundColor: 'rgba(224,27,36,0.16)',
                            color: 'var(--accent-danger)',
                          }}
                        >
                          Diarsipkan Admin
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="font-mono-yaru" style={{ padding: '0.75rem 0.7rem' }}>{inv.viewsCount || 0}</td>
                  <td style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {!inv.archivedByAdmin && inv.status === 'draft' && (
                        <button
                          type="button"
                          disabled={busyId === inv.id}
                          onClick={() => updateStatus(inv, 'published')}
                          className="yaru-btn-primary"
                          style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem' }}
                        >
                          <Globe size={12} /> Publikasikan
                        </button>
                      )}
                      {!inv.archivedByAdmin && inv.status === 'published' && (
                        <button
                          type="button"
                          disabled={busyId === inv.id}
                          onClick={() => updateStatus(inv, 'draft')}
                          className="yaru-btn-secondary"
                          style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem' }}
                        >
                          <FileText size={12} /> Jadikan Draft
                        </button>
                      )}
                      <Link to={`/dashboard/invitations/${inv.id}/edit`} className="yaru-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem', textDecoration: 'none' }}>Edit</Link>
                      <Link to={`/dashboard/invitations/${inv.id}/guests`} className="yaru-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem', textDecoration: 'none' }}>Tamu</Link>
                      <Link to={`/dashboard/invitations/${inv.id}/rsvp`} className="yaru-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem', textDecoration: 'none' }}>RSVP</Link>
                      <button type="button" onClick={() => setShareTarget(inv)} className="yaru-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem' }}>Bagikan</button>
                      {!inv.archivedByAdmin && (
                        <button type="button" onClick={() => handleDelete(inv)} className="yaru-btn-danger" style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}><Trash2 size={13} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ShareModal
        open={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        title={shareTarget?.title || ''}
        slug={shareTarget?.slug || ''}
        status={shareTarget?.status}
        whatsappTemplate={shareTarget?.settings?.whatsappMessage || profile?.defaultWhatsappMessage}
      />
    </div>
  );
}
