import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { ShieldCheck, Users, Mail, Eye, MessageSquareHeart, Plus, Save, History } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EVENT_CATEGORIES } from '../config/categories';
import { COLOR_PALETTES, FONT_OPTIONS, ORNAMENT_OPTIONS } from '../config/templates';
import type {
  AdminAuditLog,
  EventCategoryId,
  FontKey,
  OrnamentKey,
  PlatformSettingsDoc,
  TemplateDoc,
} from '../types/invitation';
import { formatTimestampId, slugifyText } from '../utils/whatsapp';
import { GoogleGIcon } from '../components/GoogleGIcon';

interface AdminOverview {
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalInvitations: number;
    statusCounts: { draft: number; published: number; archived: number; expired: number };
    totalViews: number;
    totalRsvps: number;
    totalWishes: number;
  };
  users: {
    uid: string;
    name: string;
    email: string;
    organization: string;
    isActive: boolean;
    invitationsCount: number;
    createdAt: string | null;
  }[];
  auditLogs: AdminAuditLog[];
}

export function AdminDashboardPage() {
  const { user, isAdmin, loading, login, getIdToken } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'users' | 'templates' | 'settings' | 'audit'>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [templates, setTemplates] = useState<TemplateDoc[]>([]);
  const [settings, setSettings] = useState<PlatformSettingsDoc>({
    appName: 'e-invitation',
    tagline: 'Platform undangan digital multi-acara yang praktis dan elegan.',
    supportText: '',
    maxFreeInvitations: 10,
    disabledCategories: [],
  });
  const [newTplName, setNewTplName] = useState('');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [newTplPrimary, setNewTplPrimary] = useState('#e95420');
  const [newTplAccent, setNewTplAccent] = useState('#77216f');
  const [newTplFont, setNewTplFont] = useState<FontKey>('playfair');
  const [newTplOrnament, setNewTplOrnament] = useState<OrnamentKey>('geometric-gold');
  const [savingSettings, setSavingSettings] = useState(false);

  const loadData = async () => {
    try {
      const token = await getIdToken();
      const [ovResp, tplSnap, setSnap] = await Promise.all([
        fetch('/api/admin/overview', { headers: { Authorization: `Bearer ${token}` } }),
        getDocs(collection(db, 'templates')),
        getDoc(doc(db, 'platform_settings', 'general')),
      ]);
      if (ovResp.ok) {
        setOverview((await ovResp.json()) as AdminOverview);
      }
      setTemplates(tplSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TemplateDoc, 'id'>) })));
      if (setSnap.exists()) {
        const s = setSnap.data() as PlatformSettingsDoc;
        setSettings({
          appName: s.appName || 'e-invitation',
          tagline: s.tagline || '',
          supportText: s.supportText || '',
          maxFreeInvitations: Number(s.maxFreeInvitations) || 10,
          disabledCategories: Array.isArray(s.disabledCategories) ? s.disabledCategories : [],
        });
      }
    } catch (err) {
      console.error('Admin load error:', err);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin]);

  if (loading) return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat panel admin...</div>;

  if (!user) {
    return (
      <div style={{ maxWidth: '480px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', fontWeight: 700 }}>Admin Platform</h1>
          <p style={{ margin: '0 0 1.2rem', color: 'var(--text-secondary)' }}>Login dengan akun administrator untuk mengelola platform.</p>
          <button type="button" onClick={login} className="yaru-btn-secondary">
            <GoogleGIcon size={16} />
            <span>Login</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div style={{ maxWidth: '500px', margin: '3.5rem auto', padding: '0 1rem' }}>
        <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <ShieldCheck size={36} style={{ color: 'var(--accent-danger)', margin: '0 auto 0.65rem' }} />
          <h1 style={{ margin: '0 0 0.45rem', fontSize: '1.3rem', fontWeight: 700 }}>Akses Terbatas</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Halaman ini hanya dapat diakses oleh administrator platform.
          </p>
        </div>
      </div>
    );
  }

  const toggleUserStatus = async (uid: string, currentActive: boolean) => {
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      if (!resp.ok) throw new Error('Gagal mengubah status pengguna.');
      showToast(!currentActive ? 'Pengguna diaktifkan.' : 'Pengguna dinonaktifkan.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Terjadi kesalahan.', 'error');
    }
  };

  const toggleTemplateActive = async (tpl: TemplateDoc) => {
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/admin/templates/${encodeURIComponent(tpl.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !tpl.isActive }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal memperbarui template.');
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? { ...t, isActive: !t.isActive } : t)));
      showToast(`Template "${tpl.name}" diperbarui.`, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui template.', 'error');
    }
  };

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim()) return;
    const palette = COLOR_PALETTES[0];
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/admin/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newTplName.trim().slice(0, 80),
          styleKey: slugifyText(newTplName).slice(0, 40) || 'custom',
          description: newTplDesc.trim().slice(0, 300) || 'Template undangan kustom.',
          categories: ['wedding', 'khitanan', 'tasyakuran', 'halal_bihalal', 'birthday', 'custom'] as EventCategoryId[],
          configuration: {
            primaryColor: newTplPrimary,
            accentColor: newTplAccent,
            backgroundColor: palette.bg,
            surfaceColor: palette.surface,
            textColor: palette.text,
            backgroundMode: 'gradient',
            fontHeading: newTplFont,
            fontBody: 'ubuntu',
            fontScale: 'normal',
            ornament: newTplOrnament,
            animation: 'fade-up',
            layoutVariant: 'centered',
          },
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menambahkan template.');
      setNewTplName('');
      setNewTplDesc('');
      showToast('Template baru ditambahkan.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambahkan template.', 'error');
    }
  };

  const toggleCategoryDisabled = (catId: string) => {
    setSettings((prev) => {
      const exists = prev.disabledCategories.includes(catId);
      return {
        ...prev,
        disabledCategories: exists
          ? prev.disabledCategories.filter((c) => c !== catId)
          : [...prev.disabledCategories, catId],
      };
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          appName: settings.appName.trim().slice(0, 80) || 'e-invitation',
          tagline: settings.tagline.trim().slice(0, 200),
          supportText: settings.supportText.trim().slice(0, 400),
          maxFreeInvitations: Math.max(1, Math.min(1000, Number(settings.maxFreeInvitations) || 10)),
          disabledCategories: settings.disabledCategories,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Gagal menyimpan pengaturan.');
      showToast('Pengaturan platform disimpan.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ marginBottom: '1.2rem' }}>
        <span className="font-mono-yaru" style={{ fontSize: '0.73rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
          Panel Pengelola
        </span>
        <h1 style={{ margin: '0.15rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={24} style={{ color: 'var(--color-primary)' }} />
          Admin Dashboard
        </h1>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1.25rem' }}>
        {([
          { key: 'overview', label: 'Ringkasan' },
          { key: 'users', label: 'Pengguna' },
          { key: 'templates', label: 'Kategori & Template' },
          { key: 'settings', label: 'Pengaturan Umum' },
          { key: 'audit', label: 'Log Aktivitas' },
        ] as const).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={tab === t.key ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
            style={{ fontSize: '0.82rem', padding: '0.42rem 0.85rem' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
          {[
            { label: 'Total Pengguna', value: `${overview.stats.totalUsers} (${overview.stats.activeUsers} aktif)`, icon: Users, color: 'var(--color-primary)' },
            { label: 'Total Undangan', value: overview.stats.totalInvitations, icon: Mail, color: 'var(--accent-info)' },
            { label: 'Published', value: overview.stats.statusCounts.published, icon: Mail, color: 'var(--accent-emerald)' },
            { label: 'Draft / Arsip / Exp', value: `${overview.stats.statusCounts.draft} / ${overview.stats.statusCounts.archived} / ${overview.stats.statusCounts.expired}`, icon: Mail, color: 'var(--accent-amber)' },
            { label: 'Total Pengunjung', value: overview.stats.totalViews, icon: Eye, color: 'var(--color-primary)' },
            { label: 'RSVP / Ucapan', value: `${overview.stats.totalRsvps} / ${overview.stats.totalWishes}`, icon: MessageSquareHeart, color: 'var(--badge-aubergine-text)' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="yaru-card" style={{ padding: '1.05rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{k.label}</span>
                  <Icon size={17} style={{ color: k.color }} />
                </div>
                <div className="font-mono-yaru" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{k.value}</div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'users' && overview && (
        <div className="yaru-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem 0.9rem' }}>Pengguna</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Email</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Undangan</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Status</th>
                <th style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {overview.users.map((u) => (
                <tr key={u.uid} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '0.7rem 0.9rem', fontWeight: 600 }}>{u.name}</td>
                  <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem', color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem' }}>{u.invitationsCount}</td>
                  <td style={{ padding: '0.7rem 0.7rem' }}>
                    <span
                      className="yaru-pill"
                      style={{
                        backgroundColor: u.isActive ? 'rgba(38,162,105,0.16)' : 'rgba(224,27,36,0.16)',
                        color: u.isActive ? 'var(--accent-emerald)' : 'var(--accent-danger)',
                      }}
                    >
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td style={{ padding: '0.7rem 0.9rem', textAlign: 'right' }}>
                    {u.email !== user.email && (
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u.uid, u.isActive)}
                        className={u.isActive ? 'yaru-btn-danger' : 'yaru-btn-secondary'}
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                      >
                        {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'templates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form onSubmit={handleAddTemplate} className="yaru-card" style={{ padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={16} style={{ color: 'var(--color-primary)' }} /> Tambah Template Baru
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              <input type="text" required maxLength={80} className="yaru-input" value={newTplName} onChange={(e) => setNewTplName(e.target.value)} placeholder="Nama template" />
              <input type="text" maxLength={300} className="yaru-input" value={newTplDesc} onChange={(e) => setNewTplDesc(e.target.value)} placeholder="Deskripsi singkat" />
              <select className="yaru-select" value={newTplFont} onChange={(e) => setNewTplFont(e.target.value as FontKey)}>
                {FONT_OPTIONS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
              </select>
              <select className="yaru-select" value={newTplOrnament} onChange={(e) => setNewTplOrnament(e.target.value as OrnamentKey)}>
                {ORNAMENT_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <input type="color" value={newTplPrimary} onChange={(e) => setNewTplPrimary(e.target.value)} title="Warna Utama" style={{ width: '44px', height: '38px' }} />
                <input type="color" value={newTplAccent} onChange={(e) => setNewTplAccent(e.target.value)} title="Warna Aksen" style={{ width: '44px', height: '38px' }} />
                <button type="submit" className="yaru-btn-primary" style={{ flex: 1 }}>Tambah</button>
              </div>
            </div>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.85rem' }}>
            {templates.map((t) => (
              <div key={t.id} className="yaru-card" style={{ padding: '0.95rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{t.name}</div>
                  <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t.id}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleTemplateActive(t)}
                  className={t.isActive ? 'yaru-btn-secondary' : 'yaru-btn-primary'}
                  style={{ fontSize: '0.76rem', padding: '0.32rem 0.65rem' }}
                >
                  {t.isActive ? 'Aktif (Matikan)' : 'Aktifkan'}
                </button>
              </div>
            ))}
          </div>

          <div className="yaru-card" style={{ padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem', fontWeight: 700 }}>Kategori Acara Aktif</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.5rem' }}>
              {EVENT_CATEGORIES.map((c) => {
                const enabled = !settings.disabledCategories.includes(c.id);
                return (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', padding: '0.4rem 0.6rem', borderRadius: '8px', backgroundColor: 'var(--bg-elevated)' }}>
                    <input type="checkbox" checked={enabled} onChange={() => toggleCategoryDisabled(c.id)} />
                    <span>{c.label}</span>
                  </label>
                );
              })}
            </div>
            <p style={{ margin: '0.65rem 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Simpan perubahan kategori melalui tombol Simpan pada tab Pengaturan Umum.
            </p>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="yaru-card" style={{ maxWidth: '640px', padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Nama Aplikasi</label>
            <input type="text" required maxLength={80} className="yaru-input" value={settings.appName} onChange={(e) => setSettings({ ...settings, appName: e.target.value })} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Tagline</label>
            <input type="text" maxLength={200} className="yaru-input" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Informasi Bantuan</label>
            <textarea rows={3} maxLength={400} className="yaru-textarea" value={settings.supportText} onChange={(e) => setSettings({ ...settings, supportText: e.target.value })} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Batas Maksimal Undangan per Akun</label>
            <input
              type="number"
              min={1}
              max={1000}
              className="yaru-input font-mono-yaru"
              value={settings.maxFreeInvitations}
              onChange={(e) => setSettings({ ...settings, maxFreeInvitations: Number(e.target.value) || 10 })}
            />
          </div>
          <button type="submit" disabled={savingSettings} className="yaru-btn-primary" style={{ alignSelf: 'flex-start' }}>
            <Save size={15} /> {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </form>
      )}

      {tab === 'audit' && overview && (
        <div className="yaru-card" style={{ padding: '1rem' }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <History size={16} style={{ color: 'var(--color-primary)' }} /> Log Aktivitas Admin
          </h3>
          {overview.auditLogs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Belum ada catatan aktivitas admin.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {overview.auditLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span className="font-mono-yaru" style={{ color: 'var(--color-primary)', fontWeight: 700 }}>{log.action}</span>
                    <span className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {log.actorEmail} • {formatTimestampId(log.createdAt)}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{log.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
