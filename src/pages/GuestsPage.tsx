import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { ArrowLeft, Plus, Upload, Download, Copy, Trash2, ExternalLink } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { GuestDoc, InvitationDoc } from '../types/invitation';
import {
  buildWhatsappShareUrl,
  buildWhatsappText,
  downloadCsv,
  parseGuestsCsv,
} from '../utils/whatsapp';
import { AttendanceBadge } from '../components/StatusBadge';
import { GoogleGIcon } from '../components/GoogleGIcon';

export function GuestsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, profile, loading, login, getIdToken } = useAuth();
  const { showToast } = useToast();

  const [inv, setInv] = useState<InvitationDoc | null>(null);
  const [guests, setGuests] = useState<GuestDoc[]>([]);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!user || !id) {
      setGuests([]);
      return;
    }
    getDoc(doc(db, 'invitations', id))
      .then((snap) => {
        if (snap.exists()) setInv({ id: snap.id, ...(snap.data() as Omit<InvitationDoc, 'id'>) });
      })
      .catch((err) => handleFirestoreError(err, OperationType.GET, `invitations/${id}`));

    const q = query(collection(db, 'guests'), where('ownerId', '==', user.uid));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<GuestDoc, 'id'>) }))
          .filter((g) => g.invitationId === id)
          .sort((a, b) => a.guestName.localeCompare(b.guestName));
        setGuests(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'guests')
    );
  }, [user, id]);

  if (loading) return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat daftar tamu...</div>;

  if (!user) {
    return (
      <div style={{ maxWidth: '500px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>Daftar Tamu</h1>
          <p style={{ margin: '0 0 1.2rem', color: 'var(--text-secondary)' }}>Login untuk mengelola tamu undangan Anda.</p>
          <button type="button" onClick={login} className="yaru-btn-secondary">
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !guestName.trim() || !user) return;
    setAdding(true);
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(id)}/guests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          guests: [
            {
              guestName: guestName.trim().slice(0, 120),
              phone: phone.trim().slice(0, 30),
              note: note.trim().slice(0, 200),
            },
          ],
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menambahkan tamu.');
      setGuestName('');
      setPhone('');
      setNote('');
      showToast('Tamu ditambahkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambahkan tamu.', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id || !user) return;
    e.target.value = '';
    setImporting(true);
    try {
      const text = await file.text();
      const rows = parseGuestsCsv(text);
      if (rows.length === 0) {
        showToast('Tidak ada data tamu valid di berkas CSV.', 'error');
        return;
      }
      const limited = rows.slice(0, 150);
      const token = await getIdToken();
      const resp = await fetch(`/api/invitations/${encodeURIComponent(id)}/guests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ guests: limited }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal mengimpor CSV.');
      showToast(`${json.addedCount ?? limited.length} tamu berhasil diimpor dari CSV.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengimpor CSV.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = () => {
    downloadCsv('contoh-tamu.csv', ['nama', 'telepon', 'catatan'], [
      ['Bapak Budi Santoso', '081234567890', 'Rekan Kerja'],
      ['Ibu Siti Aminah', '081298765432', 'Keluarga'],
    ]);
  };

  const handleExport = () => {
    if (!inv) return;
    const rows = guests.map((g) => [
      g.guestName,
      g.guestCode,
      g.phone || '',
      g.note || '',
      g.attendanceStatus,
      g.numberOfGuests || 0,
      `${window.location.origin}/${inv.slug}?to=${encodeURIComponent(g.guestName)}&code=${g.guestCode}`,
    ]);
    downloadCsv(
      `tamu-${inv.slug}.csv`,
      ['Nama', 'Kode', 'Telepon', 'Catatan', 'Status RSVP', 'Jumlah Hadir', 'Tautan Personal'],
      rows
    );
  };

  const handleCopyPersonal = async (g: GuestDoc) => {
    if (!inv) return;
    const url = `${window.location.origin}/${inv.slug}?to=${encodeURIComponent(g.guestName)}&code=${g.guestCode}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Tautan untuk ${g.guestName} disalin!`, 'success');
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  };

  const handleDelete = async (g: GuestDoc) => {
    if (!window.confirm(`Hapus "${g.guestName}" dari daftar tamu?`)) return;
    try {
      await deleteDoc(doc(db, 'guests', g.id));
      showToast('Tamu dihapus.', 'info');
    } catch (err) {
      console.error('Delete guest error:', err);
      showToast('Gagal menghapus tamu. Pastikan undangan tidak dikunci.', 'error');
    }
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Link to={`/dashboard/invitations/${id}/edit`} className="yaru-btn-secondary" style={{ padding: '0.4rem 0.65rem', textDecoration: 'none' }}>
            <ArrowLeft size={16} />
          </Link>
          <div>
            <span className="font-mono-yaru" style={{ fontSize: '0.73rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
              Daftar Tamu Personal
            </span>
            <h1 style={{ margin: '0.1rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
              {inv?.title || 'Kelola Tamu'}
            </h1>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button type="button" onClick={handleDownloadSample} className="yaru-btn-secondary" style={{ fontSize: '0.8rem' }}>
            Contoh CSV
          </button>
          <label className="yaru-btn-secondary" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
            <Upload size={14} /> {importing ? 'Mengimpor...' : 'Impor CSV'}
            <input type="file" accept=".csv,text/csv" hidden onChange={handleImportCsv} />
          </label>
          <button type="button" onClick={handleExport} disabled={guests.length === 0} className="yaru-btn-secondary" style={{ fontSize: '0.8rem' }}>
            <Download size={14} /> Ekspor CSV
          </button>
        </div>
      </div>

      {/* Add Guest Form */}
      <form onSubmit={handleAddGuest} className="yaru-card" style={{ padding: '1rem', marginBottom: '1.2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.65rem', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem', fontWeight: 600 }}>Nama Tamu *</label>
            <input type="text" required maxLength={120} className="yaru-input" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Mis. Bapak Budi Santoso" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem', fontWeight: 600 }}>No. WhatsApp (Opsional)</label>
            <input type="text" maxLength={30} className="yaru-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812..." />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem', fontWeight: 600 }}>Catatan / Grup</label>
            <input type="text" maxLength={200} className="yaru-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Keluarga / Kantor" />
          </div>
          <button type="submit" disabled={adding} className="yaru-btn-primary" style={{ height: '40px' }}>
            <Plus size={16} /> {adding ? 'Menambah...' : 'Tambah Tamu'}
          </button>
        </div>
        <p className="font-mono-yaru" style={{ margin: '0.6rem 0 0', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          Format impor CSV: kolom nama,telepon,catatan (maks. 150 baris per impor). Setiap tamu mendapat kode unik otomatis.
        </p>
      </form>

      {/* Guest table */}
      <div className="yaru-card" style={{ overflowX: 'auto' }}>
        {guests.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Belum ada tamu terdaftar. Tambahkan secara manual atau impor berkas CSV.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem 0.9rem' }}>Nama Tamu</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Kode</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Telepon</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>RSVP</th>
                <th style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>Bagikan</th>
              </tr>
            </thead>
            <tbody>
              {guests.map((g) => {
                const personalUrl = inv
                  ? `${window.location.origin}/${inv.slug}?to=${encodeURIComponent(g.guestName)}&code=${g.guestCode}`
                  : '';
                const waUrl = inv
                  ? buildWhatsappShareUrl(
                      buildWhatsappText({
                        template: inv.settings?.whatsappMessage || profile?.defaultWhatsappMessage,
                        link: personalUrl,
                        title: inv.title,
                        guestName: g.guestName,
                      }),
                      g.phone
                    )
                  : '#';
                return (
                  <tr key={g.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.7rem 0.9rem' }}>
                      <div style={{ fontWeight: 600 }}>{g.guestName}</div>
                      {g.note && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{g.note}</div>}
                    </td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem', color: 'var(--color-primary)' }}>
                      {g.guestCode}
                    </td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem', color: 'var(--text-secondary)' }}>
                      {g.phone || '-'}
                    </td>
                    <td style={{ padding: '0.7rem 0.7rem' }}>
                      <AttendanceBadge status={g.attendanceStatus} />
                      {g.numberOfGuests > 0 && (
                        <span className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '0.35rem' }}>
                          ({g.numberOfGuests})
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.7rem 0.9rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <button type="button" onClick={() => handleCopyPersonal(g)} className="yaru-btn-secondary" title="Salin tautan personal" style={{ padding: '0.32rem 0.55rem', fontSize: '0.75rem' }}>
                          <Copy size={13} /> Link
                        </button>
                        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="yaru-btn-primary" style={{ padding: '0.32rem 0.55rem', fontSize: '0.75rem', textDecoration: 'none' }}>
                          <ExternalLink size={13} /> WA
                        </a>
                        <button type="button" onClick={() => handleDelete(g)} className="yaru-btn-danger" title="Hapus" style={{ padding: '0.32rem 0.5rem' }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
