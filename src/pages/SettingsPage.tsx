import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteUser } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Save, Trash2, AlertTriangle, LogOut } from 'lucide-react';
import { auth, db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { GoogleGIcon } from '../components/GoogleGIcon';

export function SettingsPage() {
  const { user, profile, loading, login, refreshProfile, getIdToken, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [waMsg, setWaMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setOrganization(profile.organization || '');
      setWaMsg(profile.defaultWhatsappMessage || '');
    }
  }, [profile]);

  if (loading) return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat profil...</div>;

  if (!user) {
    return (
      <div style={{ maxWidth: '500px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>Pengaturan Profil</h1>
          <p style={{ margin: '0 0 1.2rem', color: 'var(--text-secondary)' }}>Login untuk mengubah pengaturan akun Anda.</p>
          <button type="button" onClick={login} className="yaru-btn-secondary">
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: name.trim().slice(0, 120) || 'Pengguna',
        organization: organization.trim().slice(0, 150),
        defaultWhatsappMessage: waMsg.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      showToast('Profil berhasil diperbarui.', 'success');
    } catch (err) {
      console.error('Update profile error:', err);
      showToast('Gagal menyimpan profil. Silakan coba lagi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText.trim() !== 'HAPUS') {
      showToast('Ketik HAPUS untuk mengonfirmasi penghapusan akun.', 'error');
      return;
    }
    setDeleting(true);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/account', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menghapus akun.');

      if (!json.authDeleted && auth.currentUser) {
        try {
          await deleteUser(auth.currentUser);
        } catch {
          await logout();
        }
      }
      showToast('Akun dan seluruh data undangan telah dihapus.', 'info');
      navigate('/', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus akun.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <span className="font-mono-yaru" style={{ fontSize: '0.73rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
          Akun &amp; Preferensi
        </span>
        <h1 style={{ margin: '0.15rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
          Pengaturan Profil
        </h1>
      </div>

      <form onSubmit={handleSave} className="yaru-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.95rem', marginBottom: '1.5rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
            Email Akun Google
          </label>
          <input type="text" readOnly value={user.email || ''} className="yaru-input font-mono-yaru" style={{ opacity: 0.78 }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
            Nama Tampilan
          </label>
          <input type="text" required maxLength={120} className="yaru-input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
            Keluarga / Komunitas / Organisasi (Opsional)
          </label>
          <input type="text" maxLength={150} className="yaru-input" value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Mis. Keluarga Besar Santoso" />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
            Template Pesan WhatsApp Default
          </label>
          <textarea rows={6} maxLength={2000} className="yaru-textarea" value={waMsg} onChange={(e) => setWaMsg(e.target.value)} />
          <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Placeholder tersedia: [NAMA_TAMU], [JUDUL_ACARA], [LINK UNDANGAN]
          </div>
        </div>

        <button type="submit" disabled={saving} className="yaru-btn-primary" style={{ alignSelf: 'flex-start' }}>
          <Save size={15} />
          {saving ? 'Menyimpan...' : 'Simpan Profil'}
        </button>
      </form>

      {/* Account Session */}
      <div
        className="yaru-card"
        style={{
          padding: '1.35rem',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.02rem', fontWeight: 700 }}>
            Sesi Akun
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Keluar dari sesi akun Google Anda pada perangkat ini.
          </p>
        </div>
        <button type="button" disabled={loggingOut} onClick={handleLogout} className="yaru-btn-secondary">
          <LogOut size={15} />
          <span>{loggingOut ? 'Memproses...' : 'Logout'}</span>
        </button>
      </div>

      {/* Danger Zone */}
      <div className="yaru-card" style={{ padding: '1.35rem', borderColor: 'rgba(224, 27, 36, 0.45)' }}>
        <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.05rem', fontWeight: 700, color: 'var(--accent-danger)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <AlertTriangle size={18} />
          Hapus Akun Permanen
        </h2>
        <p style={{ margin: '0 0 0.9rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Sesuai kebijakan privasi, tindakan ini akan menghapus seluruh undangan, foto, daftar tamu, RSVP, ucapan, dan profil akun Anda secara permanen.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <input
            type="text"
            className="yaru-input font-mono-yaru"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Ketik HAPUS untuk konfirmasi"
            style={{ maxWidth: '260px' }}
          />
          <button type="button" disabled={deleting || confirmText.trim() !== 'HAPUS'} onClick={handleDeleteAccount} className="yaru-btn-danger">
            <Trash2 size={15} />
            {deleting ? 'Menghapus...' : 'Hapus Akun Saya'}
          </button>
        </div>
      </div>
    </div>
  );
}
