import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Plus,
  Mail,
  CheckCircle2,
  Eye,
  Users,
  MessageSquareHeart,
  ExternalLink,
  Edit3,
  Copy,
  Share2,
  Settings,
  List,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { InvitationDoc, RsvpDoc, WishDoc } from '../types/invitation';
import { getCategoryDef } from '../config/categories';
import { InvitationStatusBadge } from '../components/StatusBadge';
import { ShareModal } from '../components/ShareModal';
import { GoogleGIcon } from '../components/GoogleGIcon';

export function DashboardPage() {
  const { user, profile, loading, login } = useAuth();
  const { showToast } = useToast();
  const [invitations, setInvitations] = useState<InvitationDoc[]>([]);
  const [rsvps, setRsvps] = useState<RsvpDoc[]>([]);
  const [wishes, setWishes] = useState<WishDoc[]>([]);
  const [shareTarget, setShareTarget] = useState<InvitationDoc | null>(null);

  useEffect(() => {
    if (!user) {
      setInvitations([]);
      setRsvps([]);
      setWishes([]);
      return;
    }

    const qInv = query(collection(db, 'invitations'), where('ownerId', '==', user.uid));
    const unsubInv = onSnapshot(
      qInv,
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

    const qRsvp = query(collection(db, 'rsvps'), where('ownerId', '==', user.uid));
    const unsubRsvp = onSnapshot(
      qRsvp,
      (snap) => setRsvps(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RsvpDoc, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'rsvps')
    );

    const qWish = query(collection(db, 'wishes'), where('ownerId', '==', user.uid));
    const unsubWish = onSnapshot(
      qWish,
      (snap) => setWishes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WishDoc, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'wishes')
    );

    return () => {
      unsubInv();
      unsubRsvp();
      unsubWish();
    };
  }, [user]);

  if (loading) {
    return (
      <div style={{ maxWidth: '1100px', margin: '3rem auto', padding: '0 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Memuat dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ maxWidth: '520px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 700 }}>Dashboard Pribadi</h1>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Silakan login untuk melihat statistik undangan, mengelola daftar tamu, memantau RSVP, dan memoderasi ucapan.
          </p>
          <button type="button" onClick={login} className="yaru-btn-secondary" style={{ padding: '0.6rem 1.2rem' }}>
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  const totalViews = invitations.reduce((acc, inv) => acc + (Number(inv.viewsCount) || 0), 0);
  const activeCount = invitations.filter((inv) => inv.status === 'published').length;
  const attendingCount = rsvps.filter((r) => r.attendanceStatus === 'hadir').length;

  const stats = [
    { label: 'Total Undangan', value: invitations.length, icon: Mail, color: 'var(--color-primary)' },
    { label: 'Undangan Aktif', value: activeCount, icon: CheckCircle2, color: 'var(--accent-emerald)' },
    { label: 'Total Pengunjung', value: totalViews, icon: Eye, color: 'var(--accent-info)' },
    { label: 'Konfirmasi RSVP', value: `${rsvps.length} (${attendingCount} hadir)`, icon: Users, color: 'var(--accent-amber)' },
    { label: 'Ucapan Tamu', value: wishes.length, icon: MessageSquareHeart, color: 'var(--badge-aubergine-text)' },
  ];

  const handleCopyLink = async (slug: string) => {
    const url = `${window.location.origin}/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Tautan undangan disalin!', 'success');
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
            Dashboard Pengguna
          </span>
          <h1 style={{ margin: '0.2rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
            Halo, {profile?.name || user.displayName || 'Pengguna'}
          </h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <Link to="/dashboard/invitations" className="yaru-btn-secondary" style={{ textDecoration: 'none', fontSize: '0.86rem' }}>
            <List size={15} />
            Semua Undangan
          </Link>
          <Link to="/dashboard/settings" className="yaru-btn-secondary" style={{ textDecoration: 'none', fontSize: '0.86rem' }}>
            <Settings size={15} />
            Profil
          </Link>
          <Link to="/dashboard/create" className="yaru-btn-primary" style={{ textDecoration: 'none', fontSize: '0.86rem' }}>
            <Plus size={16} />
            Buat Undangan Baru
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '0.85rem', marginBottom: '1.75rem' }}>
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="yaru-card" style={{ padding: '1.05rem 1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.label}</span>
                <Icon size={17} style={{ color: s.color }} />
              </div>
              <div className="font-mono-yaru" style={{ fontSize: typeof s.value === 'number' ? 'var(--fs-stat-val)' : '1.15rem', fontWeight: 700 }}>
                {s.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent invitations */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 700 }}>Undangan Terbaru</h2>
        {invitations.length > 0 && (
          <Link to="/dashboard/invitations" style={{ color: 'var(--color-primary)', fontSize: '0.84rem', fontWeight: 600, textDecoration: 'none' }}>
            Kelola semua ({invitations.length}) →
          </Link>
        )}
      </div>

      {invitations.length === 0 ? (
        <div className="yaru-card" style={{ padding: '2.5rem 1.25rem', textAlign: 'center' }}>
          <Mail size={36} style={{ color: 'var(--color-primary)', margin: '0 auto 0.75rem', opacity: 0.85 }} />
          <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.1rem', fontWeight: 700 }}>Belum Ada Undangan</h3>
          <p style={{ margin: '0 auto 1.2rem', maxWidth: '420px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Buat undangan digital pertama Anda dalam hitungan menit. Pilih kategori acara, sesuaikan tema, lalu bagikan tautannya.
          </p>
          <Link to="/dashboard/create" className="yaru-btn-primary" style={{ textDecoration: 'none' }}>
            <Plus size={16} />
            Buat Undangan Pertama
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.9rem' }}>
          {invitations.slice(0, 6).map((inv) => {
            const cat = getCategoryDef(inv.category);
            const invRsvps = rsvps.filter((r) => r.invitationId === inv.id).length;
            const invWishes = wishes.filter((w) => w.invitationId === inv.id).length;
            return (
              <div key={inv.id} className="yaru-card yaru-card-hover" style={{ padding: '1.05rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <span className="yaru-badge" style={{ marginBottom: '0.35rem' }}>{cat.shortLabel}</span>
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {inv.title}
                    </h3>
                    <div className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.18rem' }}>
                      /{inv.slug}
                    </div>
                  </div>
                  <InvitationStatusBadge status={inv.status} />
                </div>

                <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <span>👁 {inv.viewsCount || 0}</span>
                  <span>✅ {invRsvps} RSVP</span>
                  <span>💌 {invWishes} Ucapan</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: 'auto' }}>
                  <Link
                    to={`/dashboard/invitations/${inv.id}/edit`}
                    className="yaru-btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '0.36rem 0.65rem', textDecoration: 'none' }}
                  >
                    <Edit3 size={13} />
                    Edit
                  </Link>
                  <Link
                    to={`/preview/${inv.id}`}
                    className="yaru-btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '0.36rem 0.65rem', textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} />
                    Preview
                  </Link>
                  <button
                    type="button"
                    className="yaru-btn-secondary"
                    onClick={() => handleCopyLink(inv.slug)}
                    style={{ fontSize: '0.78rem', padding: '0.36rem 0.65rem' }}
                  >
                    <Copy size={13} />
                    Salin
                  </button>
                  <button
                    type="button"
                    className="yaru-btn-primary"
                    onClick={() => setShareTarget(inv)}
                    style={{ fontSize: '0.78rem', padding: '0.36rem 0.65rem' }}
                  >
                    <Share2 size={13} />
                    Bagikan
                  </button>
                </div>
              </div>
            );
          })}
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
