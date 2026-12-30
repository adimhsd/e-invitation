import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { ArrowLeft, Download, Trash2, Check, EyeOff, Search } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AttendanceStatus, InvitationDoc, RsvpDoc, WishDoc } from '../types/invitation';
import { downloadCsv, formatTimestampId } from '../utils/whatsapp';
import { AttendanceBadge } from '../components/StatusBadge';
import { GoogleGIcon } from '../components/GoogleGIcon';

export function RsvpWishesPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading, login, getIdToken } = useAuth();
  const { showToast } = useToast();

  const [inv, setInv] = useState<InvitationDoc | null>(null);
  const [rsvps, setRsvps] = useState<RsvpDoc[]>([]);
  const [wishes, setWishes] = useState<WishDoc[]>([]);
  const [tab, setTab] = useState<'rsvp' | 'wishes'>('rsvp');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | AttendanceStatus>('all');
  const [wishFilter, setWishFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user || !id) {
      setRsvps([]);
      setWishes([]);
      return;
    }
    getDoc(doc(db, 'invitations', id))
      .then((snap) => {
        if (snap.exists()) setInv({ id: snap.id, ...(snap.data() as Omit<InvitationDoc, 'id'>) });
      })
      .catch((err) => handleFirestoreError(err, OperationType.GET, `invitations/${id}`));

    const unsubRsvp = onSnapshot(
      query(collection(db, 'rsvps'), where('ownerId', '==', user.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<RsvpDoc, 'id'>) }))
          .filter((r) => r.invitationId === id)
          .sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number } | null)?.toMillis?.() || 0;
            const tb = (b.createdAt as { toMillis?: () => number } | null)?.toMillis?.() || 0;
            return tb - ta;
          });
        setRsvps(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'rsvps')
    );

    const unsubWish = onSnapshot(
      query(collection(db, 'wishes'), where('ownerId', '==', user.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<WishDoc, 'id'>) }))
          .filter((w) => w.invitationId === id)
          .sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number } | null)?.toMillis?.() || 0;
            const tb = (b.createdAt as { toMillis?: () => number } | null)?.toMillis?.() || 0;
            return tb - ta;
          });
        setWishes(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'wishes')
    );

    return () => {
      unsubRsvp();
      unsubWish();
    };
  }, [user, id]);

  if (loading) return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat data...</div>;

  if (!user) {
    return (
      <div style={{ maxWidth: '500px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>RSVP &amp; Ucapan</h1>
          <p style={{ margin: '0 0 1.2rem', color: 'var(--text-secondary)' }}>Login untuk melihat respons tamu undangan Anda.</p>
          <button type="button" onClick={login} className="yaru-btn-secondary">
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  const hadirCount = rsvps.filter((r) => r.attendanceStatus === 'hadir').length;
  const totalOrangHadir = rsvps
    .filter((r) => r.attendanceStatus === 'hadir')
    .reduce((sum, r) => sum + (Number(r.numberOfGuests) || 0), 0);
  const tidakHadirCount = rsvps.filter((r) => r.attendanceStatus === 'tidak_hadir').length;
  const belumPastiCount = rsvps.filter((r) => r.attendanceStatus === 'belum_pasti').length;

  const filteredRsvps = rsvps.filter((r) => {
    const okStatus = rsvpFilter === 'all' || r.attendanceStatus === rsvpFilter;
    const okSearch = !search.trim() || r.guestName.toLowerCase().includes(search.toLowerCase());
    return okStatus && okSearch;
  });

  const filteredWishes = wishes.filter((w) => {
    if (wishFilter === 'approved' && !w.isApproved) return false;
    if (wishFilter === 'pending' && w.isApproved) return false;
    return !search.trim() || w.guestName.toLowerCase().includes(search.toLowerCase()) || w.message.toLowerCase().includes(search.toLowerCase());
  });

  const handleExportRsvp = () => {
    if (!inv) return;
    downloadCsv(
      `rsvp-${inv.slug}.csv`,
      ['Nama Tamu', 'Kode Tamu', 'Status Kehadiran', 'Jumlah Orang', 'Pesan', 'Waktu'],
      rsvps.map((r) => [
        r.guestName,
        r.guestCode || '',
        r.attendanceStatus,
        r.numberOfGuests,
        r.message || '',
        formatTimestampId(r.createdAt),
      ])
    );
  };

  const toggleSetting = async (field: 'allowWishes' | 'moderateWishes', value: boolean) => {
    if (!inv) return;
    try {
      const nextSettings = { ...inv.settings, [field]: value };
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(inv.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ settings: nextSettings }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(json.error || 'Gagal memperbarui pengaturan buku tamu.');
      }
      setInv({ ...inv, settings: nextSettings });
      showToast('Pengaturan buku tamu diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui pengaturan buku tamu.', 'error');
    }
  };

  const toggleWishApproval = async (w: WishDoc) => {
    try {
      await updateDoc(doc(db, 'wishes', w.id), { isApproved: !w.isApproved });
      showToast(!w.isApproved ? 'Ucapan disetujui & ditampilkan.' : 'Ucapan disembunyikan.', 'success');
    } catch (err) {
      console.error('Toggle wish approval error:', err);
      showToast('Gagal memperbarui status ucapan. Pastikan undangan tidak dikunci.', 'error');
    }
  };

  const deleteRsvp = async (r: RsvpDoc) => {
    if (!window.confirm(`Hapus konfirmasi RSVP dari "${r.guestName}"?`)) return;
    try {
      await deleteDoc(doc(db, 'rsvps', r.id));
      showToast('Data RSVP dihapus.', 'info');
    } catch (err) {
      console.error('Delete RSVP error:', err);
      showToast('Gagal menghapus data RSVP. Pastikan undangan tidak dikunci.', 'error');
    }
  };

  const deleteWish = async (w: WishDoc) => {
    if (!window.confirm(`Hapus ucapan dari "${w.guestName}"?`)) return;
    try {
      await deleteDoc(doc(db, 'wishes', w.id));
      showToast('Ucapan dihapus.', 'info');
    } catch (err) {
      console.error('Delete wish error:', err);
      showToast('Gagal menghapus ucapan. Pastikan undangan tidak dikunci.', 'error');
    }
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Link to={`/dashboard/invitations/${id}/edit`} className="yaru-btn-secondary" style={{ padding: '0.4rem 0.65rem', textDecoration: 'none' }}>
            <ArrowLeft size={16} />
          </Link>
          <div>
            <span className="font-mono-yaru" style={{ fontSize: '0.73rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
              Respons Tamu
            </span>
            <h1 style={{ margin: '0.1rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
              {inv?.title || 'RSVP & Buku Tamu'}
            </h1>
          </div>
        </div>
        <button type="button" onClick={handleExportRsvp} disabled={rsvps.length === 0} className="yaru-btn-secondary" style={{ fontSize: '0.82rem' }}>
          <Download size={14} /> Unduh CSV RSVP
        </button>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.8rem', marginBottom: '1.25rem' }}>
        {[
          { label: 'Total Konfirmasi', val: rsvps.length, color: 'var(--color-primary)' },
          { label: 'Hadir', val: `${hadirCount} (${totalOrangHadir} orang)`, color: 'var(--accent-emerald)' },
          { label: 'Tidak Hadir', val: tidakHadirCount, color: 'var(--accent-danger)' },
          { label: 'Belum Pasti', val: belumPastiCount, color: 'var(--accent-amber)' },
          { label: 'Total Ucapan', val: wishes.length, color: 'var(--badge-aubergine-text)' },
        ].map((k) => (
          <div key={k.label} className="yaru-card" style={{ padding: '0.9rem 1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{k.label}</div>
            <div className="font-mono-yaru" style={{ fontSize: '1.2rem', fontWeight: 700, color: k.color, marginTop: '0.25rem' }}>
              {k.val}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs + Search */}
      <div className="yaru-card" style={{ padding: '0.85rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <button type="button" onClick={() => setTab('rsvp')} className={tab === 'rsvp' ? 'yaru-btn-primary' : 'yaru-btn-secondary'} style={{ fontSize: '0.82rem' }}>
            Konfirmasi RSVP ({rsvps.length})
          </button>
          <button type="button" onClick={() => setTab('wishes')} className={tab === 'wishes' ? 'yaru-btn-primary' : 'yaru-btn-secondary'} style={{ fontSize: '0.82rem' }}>
            Buku Tamu &amp; Ucapan ({wishes.length})
          </button>
        </div>

        <div style={{ position: 'relative', minWidth: '210px', flex: '0 1 280px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.7rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="yaru-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama tamu..." style={{ paddingLeft: '2.1rem' }} />
        </div>
      </div>

      {tab === 'rsvp' ? (
        <div className="yaru-card" style={{ overflowX: 'auto' }}>
          <div style={{ padding: '0.75rem 0.9rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {(['all', 'hadir', 'belum_pasti', 'tidak_hadir'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setRsvpFilter(st)}
                className={rsvpFilter === st ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
                style={{ fontSize: '0.75rem', padding: '0.28rem 0.65rem', borderRadius: '999px' }}
              >
                {st === 'all' ? 'Semua' : st === 'hadir' ? 'Hadir' : st === 'belum_pasti' ? 'Belum Pasti' : 'Tidak Hadir'}
              </button>
            ))}
          </div>

          {filteredRsvps.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Belum ada data RSVP.</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.7rem 0.9rem' }}>Nama Tamu</th>
                  <th style={{ padding: '0.7rem 0.7rem' }}>Status</th>
                  <th style={{ padding: '0.7rem 0.7rem' }}>Jumlah</th>
                  <th style={{ padding: '0.7rem 0.7rem' }}>Pesan</th>
                  <th style={{ padding: '0.7rem 0.7rem' }}>Waktu</th>
                  <th style={{ padding: '0.7rem 0.9rem', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRsvps.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.7rem 0.9rem', fontWeight: 600 }}>
                      {r.guestName}
                      {r.guestCode && <div className="font-mono-yaru" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{r.guestCode}</div>}
                    </td>
                    <td style={{ padding: '0.7rem 0.7rem' }}><AttendanceBadge status={r.attendanceStatus} /></td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem' }}>{r.numberOfGuests}</td>
                    <td style={{ padding: '0.7rem 0.7rem', color: 'var(--text-secondary)', maxWidth: '280px' }}>{r.message || '-'}</td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatTimestampId(r.createdAt)}</td>
                    <td style={{ padding: '0.7rem 0.9rem', textAlign: 'right' }}>
                      <button type="button" onClick={() => deleteRsvp(r)} className="yaru-btn-danger" style={{ padding: '0.3rem 0.5rem' }}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {inv && (
            <div className="yaru-card" style={{ padding: '0.9rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '1.2rem', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.84rem' }}>
                  <input type="checkbox" checked={inv.settings.allowWishes !== false} onChange={(e) => toggleSetting('allowWishes', e.target.checked)} />
                  Buku tamu aktif
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.84rem' }}>
                  <input type="checkbox" checked={Boolean(inv.settings.moderateWishes)} onChange={(e) => toggleSetting('moderateWishes', e.target.checked)} />
                  Moderasi sebelum tampil
                </label>
              </div>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {(['all', 'approved', 'pending'] as const).map((wf) => (
                  <button
                    key={wf}
                    type="button"
                    onClick={() => setWishFilter(wf)}
                    className={wishFilter === wf ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
                    style={{ fontSize: '0.75rem', padding: '0.28rem 0.65rem', borderRadius: '999px' }}
                  >
                    {wf === 'all' ? 'Semua' : wf === 'approved' ? 'Ditampilkan' : 'Menunggu'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredWishes.length === 0 ? (
            <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Belum ada ucapan.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.85rem' }}>
              {filteredWishes.map((w) => (
                <div key={w.id} className="yaru-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.94rem' }}>{w.guestName}</strong>
                      <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{formatTimestampId(w.createdAt)}</div>
                    </div>
                    <span
                      className="yaru-pill"
                      style={{
                        backgroundColor: w.isApproved ? 'rgba(38,162,105,0.16)' : 'rgba(245,194,17,0.16)',
                        color: w.isApproved ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                      }}
                    >
                      {w.isApproved ? 'Tampil' : 'Menunggu'}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1 }}>
                    {w.message}
                  </p>
                  <div style={{ display: 'flex', gap: '0.4rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.6rem' }}>
                    <button
                      type="button"
                      onClick={() => toggleWishApproval(w)}
                      className="yaru-btn-secondary"
                      style={{ flex: 1, fontSize: '0.78rem', padding: '0.35rem' }}
                    >
                      {w.isApproved ? <EyeOff size={13} /> : <Check size={13} />}
                      {w.isApproved ? 'Sembunyikan' : 'Setujui'}
                    </button>
                    <button type="button" onClick={() => deleteWish(w)} className="yaru-btn-danger" style={{ fontSize: '0.78rem', padding: '0.35rem 0.6rem' }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
