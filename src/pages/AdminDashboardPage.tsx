import { useEffect, useRef, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import {
  ShieldCheck,
  Users,
  Mail,
  Eye,
  MessageSquareHeart,
  Plus,
  Save,
  History,
  Archive,
  Trash2,
  RotateCcw,
  ExternalLink,
  Search,
  X,
  LogIn,
  Globe,
  BarChart3,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EVENT_CATEGORIES, getCategoryDef } from '../config/categories';
import { COLOR_PALETTES, FONT_OPTIONS, ORNAMENT_OPTIONS } from '../config/templates';
import type {
  AdminAuditLog,
  EventCategoryId,
  FontKey,
  InvitationStatus,
  OrnamentKey,
  PlatformSettingsDoc,
  TemplateDoc,
} from '../types/invitation';
import { formatTimestampId, slugifyText } from '../utils/whatsapp';
import { GoogleGIcon } from '../components/GoogleGIcon';
import { InvitationStatusBadge } from '../components/StatusBadge';

interface AdminInvitationRow {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  category: EventCategoryId | string;
  slug: string;
  status: InvitationStatus;
  previousStatus?: string;
  archivedByAdmin: boolean;
  archivedReason: string;
  viewsCount: number;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

interface DailyTrendRow {
  date: string;
  visits: number;
  logins: number;
  newUsers: number;
}

interface AdminOverview {
  stats: {
    totalUsers: number;
    activeUsers: number;
    newUsersToday: number;
    totalSiteVisits: number;
    todaySiteVisits: number;
    totalLogins: number;
    todayLogins: number;
    totalInvitations: number;
    statusCounts: { draft: number; published: number; archived: number; expired: number };
    totalViews: number;
    totalRsvps: number;
    totalWishes: number;
  };
  dailyTrends: DailyTrendRow[];
  users: {
    uid: string;
    name: string;
    email: string;
    organization: string;
    isActive: boolean;
    isAdmin: boolean;
    invitationsCount: number;
    lastLoginAt: string | null;
    loginCount: number;
    createdAt: string | null;
  }[];
  invitations: AdminInvitationRow[];
  invitationsTotal: number;
  invitationsHasMore: boolean;
  invitationsNextCursor: string | null;
  invitationsNextOffset: number | null;
  auditLogs: AdminAuditLog[];
  auditLogsHasMore: boolean;
  auditLogsNextCursor: string | null;
}

type UserActionModal = {
  mode: 'deactivate' | 'grant_admin' | 'revoke_admin';
  user: AdminOverview['users'][number];
};

export function AdminDashboardPage() {
  const { user, isAdmin, loading, adminLoading, login, getIdToken } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'users' | 'invitations' | 'templates' | 'settings' | 'audit'>('overview');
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

  const [invSearch, setInvSearch] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState<'all' | InvitationStatus>('all');
  const [invRows, setInvRows] = useState<AdminInvitationRow[]>([]);
  const [invTotal, setInvTotal] = useState(0);
  const [invHasMore, setInvHasMore] = useState(false);
  const [invNextCursor, setInvNextCursor] = useState<string | null>(null);
  const [invNextOffset, setInvNextOffset] = useState<number | null>(null);
  const [invFetching, setInvFetching] = useState(false);
  const [loadingMoreInv, setLoadingMoreInv] = useState(false);
  const [loadingMoreLogs, setLoadingMoreLogs] = useState(false);
  const [modAction, setModAction] = useState<{ mode: 'archive' | 'unarchive' | 'delete'; invitation: AdminInvitationRow } | null>(null);
  const [modReason, setModReason] = useState('');
  const [modSubmitting, setModSubmitting] = useState(false);
  const [userAction, setUserAction] = useState<UserActionModal | null>(null);
  const [userActionReason, setUserActionReason] = useState('');
  const [userActionSubmitting, setUserActionSubmitting] = useState(false);
  const hasLoadedOverviewRef = useRef(false);
  const invRequestSeqRef = useRef(0);

  const fetchAdminInvitations = async (opts: {
    q?: string;
    status?: 'all' | InvitationStatus;
    afterId?: string | null;
    offset?: number | null;
    append?: boolean;
  }) => {
    const seq = ++invRequestSeqRef.current;
    const isAppend = Boolean(opts.append);
    if (isAppend) setLoadingMoreInv(true);
    else setInvFetching(true);
    try {
      const token = await getIdToken();
      const params = new URLSearchParams({ limit: '100' });
      const cleanQ = (opts.q || '').trim();
      const cleanStatus = opts.status || 'all';
      if (cleanQ) params.set('q', cleanQ);
      if (cleanStatus && cleanStatus !== 'all') params.set('status', cleanStatus);
      if (opts.afterId) {
        params.set('afterId', opts.afterId);
      } else if (typeof opts.offset === 'number' && opts.offset > 0) {
        params.set('offset', String(opts.offset));
      }
      const resp = await fetch(`/api/admin/invitations?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.error || 'Gagal memuat daftar undangan.');
      if (seq !== invRequestSeqRef.current) return;
      const nextRows = Array.isArray(json.invitations) ? (json.invitations as AdminInvitationRow[]) : [];
      if (isAppend) {
        setInvRows((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          return [...prev, ...nextRows.filter((i) => !existingIds.has(i.id))];
        });
      } else {
        setInvRows(nextRows);
      }
      setInvTotal(typeof json.total === 'number' ? json.total : nextRows.length);
      setInvHasMore(Boolean(json.hasMore));
      setInvNextCursor(typeof json.nextCursor === 'string' ? json.nextCursor : null);
      setInvNextOffset(typeof json.nextOffset === 'number' ? json.nextOffset : null);
    } catch (err) {
      if (seq === invRequestSeqRef.current) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat daftar undangan.', 'error');
      }
    } finally {
      if (seq === invRequestSeqRef.current) {
        if (isAppend) setLoadingMoreInv(false);
        else setInvFetching(false);
      }
    }
  };

  const loadData = async () => {
    try {
      const token = await getIdToken();
      const [ovResp, tplSnap, setSnap] = await Promise.all([
        fetch('/api/admin/overview', { headers: { Authorization: `Bearer ${token}` } }),
        getDocs(collection(db, 'templates')),
        getDoc(doc(db, 'platform_settings', 'general')),
      ]);
      if (!ovResp.ok) {
        const errJson = await ovResp.json().catch(() => ({}));
        showToast(errJson.error || 'Gagal memuat ringkasan admin.', 'error');
      } else {
        const data = (await ovResp.json()) as Partial<AdminOverview>;
        const invList = Array.isArray(data.invitations) ? data.invitations : [];
        const total = typeof data.invitationsTotal === 'number' ? data.invitationsTotal : invList.length;
        const hasMore = Boolean(data.invitationsHasMore);
        const nextCursor = typeof data.invitationsNextCursor === 'string' ? data.invitationsNextCursor : null;
        const nextOffset = typeof data.invitationsNextOffset === 'number' ? data.invitationsNextOffset : null;
        setOverview({
          stats: {
            totalUsers: Number(data.stats?.totalUsers) || 0,
            activeUsers: Number(data.stats?.activeUsers) || 0,
            newUsersToday: Number(data.stats?.newUsersToday) || 0,
            totalSiteVisits: Number(data.stats?.totalSiteVisits) || 0,
            todaySiteVisits: Number(data.stats?.todaySiteVisits) || 0,
            totalLogins: Number(data.stats?.totalLogins) || 0,
            todayLogins: Number(data.stats?.todayLogins) || 0,
            totalInvitations: Number(data.stats?.totalInvitations) || 0,
            statusCounts: data.stats?.statusCounts || { draft: 0, published: 0, archived: 0, expired: 0 },
            totalViews: Number(data.stats?.totalViews) || 0,
            totalRsvps: Number(data.stats?.totalRsvps) || 0,
            totalWishes: Number(data.stats?.totalWishes) || 0,
          },
          dailyTrends: Array.isArray(data.dailyTrends) ? data.dailyTrends : [],
          users: Array.isArray(data.users) ? data.users : [],
          invitations: invList,
          invitationsTotal: total,
          invitationsHasMore: hasMore,
          invitationsNextCursor: nextCursor,
          invitationsNextOffset: nextOffset,
          auditLogs: Array.isArray(data.auditLogs) ? data.auditLogs : [],
          auditLogsHasMore: Boolean(data.auditLogsHasMore),
          auditLogsNextCursor: typeof data.auditLogsNextCursor === 'string' ? data.auditLogsNextCursor : null,
        });
        hasLoadedOverviewRef.current = true;
        if (!invSearch.trim() && invStatusFilter === 'all') {
          setInvRows(invList);
          setInvTotal(total);
          setInvHasMore(hasMore);
          setInvNextCursor(nextCursor);
          setInvNextOffset(nextOffset);
        } else {
          await fetchAdminInvitations({ q: invSearch.trim(), status: invStatusFilter });
        }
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
      showToast('Terjadi kesalahan saat memuat panel admin.', 'error');
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || !hasLoadedOverviewRef.current) return;
    const cleanQ = invSearch.trim();
    const delay = cleanQ ? 300 : 0;
    const timer = window.setTimeout(() => {
      if (!cleanQ && invStatusFilter === 'all' && overview) {
        invRequestSeqRef.current += 1;
        setInvFetching(false);
        setInvRows(overview.invitations);
        setInvTotal(overview.invitationsTotal);
        setInvHasMore(overview.invitationsHasMore);
        setInvNextCursor(overview.invitationsNextCursor);
        setInvNextOffset(overview.invitationsNextOffset);
      } else {
        fetchAdminInvitations({ q: cleanQ, status: invStatusFilter });
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [invSearch, invStatusFilter, isAdmin]);

  if (loading || adminLoading) return <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Memuat panel admin...</div>;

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

  const handleActivateUser = async (uid: string) => {
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: true }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.error || 'Gagal mengaktifkan pengguna.');
      if (json.authSyncOk === false) {
        showToast('Pengguna diaktifkan di database, tetapi sinkronisasi akun login gagal.', 'error');
      } else {
        showToast('Pengguna diaktifkan.', 'success');
      }
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Terjadi kesalahan.', 'error');
    }
  };

  const openUserActionModal = (mode: UserActionModal['mode'], target: AdminOverview['users'][number]) => {
    setUserAction({ mode, user: target });
    setUserActionReason('');
  };

  const closeUserActionModal = () => {
    if (userActionSubmitting) return;
    setUserAction(null);
    setUserActionReason('');
  };

  const handleConfirmUserAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAction) return;
    const reason = userActionReason.trim();
    if (reason.length < 5) {
      showToast('Alasan wajib diisi (minimal 5 karakter).', 'error');
      return;
    }
    setUserActionSubmitting(true);
    try {
      const token = await getIdToken();
      const { mode, user: target } = userAction;
      if (mode === 'deactivate') {
        const resp = await fetch(`/api/admin/users/${encodeURIComponent(target.uid)}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ isActive: false, reason }),
        });
        const json = await resp.json().catch(() => ({}));
        if (!resp.ok) throw new Error(json.error || 'Gagal menonaktifkan pengguna.');
        const warnings: string[] = [];
        if (json.invitationsArchiveOk === false) warnings.push('sebagian undangan gagal diarsipkan');
        if (json.authSyncOk === false) warnings.push('sinkronisasi penonaktifan login gagal');
        if (warnings.length > 0) {
          showToast(`Pengguna dinonaktifkan, tetapi ${warnings.join(' dan ')}.`, 'error');
        } else {
          showToast('Pengguna dinonaktifkan dan dicatat di log aktivitas.', 'success');
        }
      } else {
        const grantAdmin = mode === 'grant_admin';
        const resp = await fetch(`/api/admin/users/${encodeURIComponent(target.uid)}/admin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ isAdmin: grantAdmin, reason }),
        });
        const json = await resp.json().catch(() => ({}));
        if (!resp.ok) throw new Error(json.error || 'Gagal memperbarui hak akses administrator.');
        showToast(
          grantAdmin
            ? `Hak administrator diberikan kepada ${target.email}.`
            : `Hak administrator dicabut dari ${target.email}.`,
          'success'
        );
      }
      setUserAction(null);
      setUserActionReason('');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses tindakan pengguna.', 'error');
    } finally {
      setUserActionSubmitting(false);
    }
  };

  const handleLoadMoreInvitations = async () => {
    if (!invHasMore || loadingMoreInv || invFetching) return;
    await fetchAdminInvitations({
      q: invSearch.trim(),
      status: invStatusFilter,
      afterId: invNextCursor,
      offset: invNextCursor ? null : (invNextOffset ?? invRows.length),
      append: true,
    });
  };

  const handleLoadMoreLogs = async () => {
    if (!overview || !overview.auditLogsHasMore || !overview.auditLogsNextCursor || loadingMoreLogs) return;
    setLoadingMoreLogs(true);
    try {
      const token = await getIdToken();
      const resp = await fetch(
        `/api/admin/audit-logs?limit=50&afterId=${encodeURIComponent(overview.auditLogsNextCursor)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.error || 'Gagal memuat log aktivitas tambahan.');
      const nextLogs = Array.isArray(json.auditLogs) ? (json.auditLogs as AdminAuditLog[]) : [];
      setOverview((prev) => {
        if (!prev) return prev;
        const existingIds = new Set(prev.auditLogs.map((l) => l.id));
        return {
          ...prev,
          auditLogs: [...prev.auditLogs, ...nextLogs.filter((l) => !existingIds.has(l.id))],
          auditLogsHasMore: Boolean(json.hasMore),
          auditLogsNextCursor: typeof json.nextCursor === 'string' ? json.nextCursor : null,
        };
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat log aktivitas tambahan.', 'error');
    } finally {
      setLoadingMoreLogs(false);
    }
  };

  const openModModal = (mode: 'archive' | 'unarchive' | 'delete', invitation: AdminInvitationRow) => {
    setModAction({ mode, invitation });
    setModReason('');
  };

  const closeModModal = () => {
    if (modSubmitting) return;
    setModAction(null);
    setModReason('');
  };

  const handleConfirmModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modAction) return;
    const reason = modReason.trim();
    if (reason.length < 5) {
      showToast('Alasan wajib diisi (minimal 5 karakter).', 'error');
      return;
    }
    setModSubmitting(true);
    try {
      const token = await getIdToken();
      const { mode, invitation } = modAction;
      const endpoint =
        mode === 'archive'
          ? `/api/admin/invitations/${encodeURIComponent(invitation.id)}/archive`
          : mode === 'unarchive'
            ? `/api/admin/invitations/${encodeURIComponent(invitation.id)}/unarchive`
            : `/api/admin/invitations/${encodeURIComponent(invitation.id)}`;
      const resp = await fetch(endpoint, {
        method: mode === 'delete' ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.error || 'Gagal memproses tindakan admin.');
      if (mode === 'delete' && json.cleanupIncomplete) {
        showToast(
          `Undangan "${invitation.title}" dihapus, tetapi sebagian data terkait belum selesai dibersihkan.`,
          'error'
        );
      } else {
        const restoredLabel = json.status === 'expired' ? 'Expired' : 'Draft';
        showToast(
          mode === 'archive'
            ? `Undangan "${invitation.title}" telah diarsipkan dan dicatat di log aktivitas.`
            : mode === 'unarchive'
              ? `Undangan "${invitation.title}" dipulihkan ke ${restoredLabel} dan dicatat di log aktivitas.`
              : `Undangan "${invitation.title}" telah dihapus permanen dan dicatat di log aktivitas.`,
          'success'
        );
      }
      setModAction(null);
      setModReason('');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses tindakan admin.', 'error');
    } finally {
      setModSubmitting(false);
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
          { key: 'users', label: `Pengguna${overview ? ` (${overview.users.length})` : ''}` },
          { key: 'invitations', label: `Undangan${overview ? ` (${overview.invitationsTotal})` : ''}` },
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

      {tab === 'overview' && overview && (() => {
        const nf = new Intl.NumberFormat('id-ID');
        const trends = overview.dailyTrends || [];
        const maxTrend = Math.max(
          1,
          ...trends.map((r) => Math.max(r.visits, r.logins, r.newUsers))
        );
        const fmtShortDate = (isoDay: string) => {
          const parts = isoDay.split('-');
          return parts.length === 3 ? `${parts[2]}/${parts[1]}` : isoDay;
        };
        const fmtLongDate = (isoDay: string) => {
          const parts = isoDay.split('-');
          if (parts.length !== 3) return isoDay;
          const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
          return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
        };

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
              {[
                {
                  label: 'Pengunjung Web',
                  value: nf.format(overview.stats.totalSiteVisits),
                  sub: `+${nf.format(overview.stats.todaySiteVisits)} hari ini`,
                  icon: Globe,
                  color: 'var(--color-primary)',
                },
                {
                  label: 'Pengguna Google',
                  value: `${nf.format(overview.stats.totalUsers)} (${nf.format(overview.stats.activeUsers)} aktif)`,
                  sub: `+${nf.format(overview.stats.newUsersToday)} baru hari ini`,
                  icon: Users,
                  color: 'var(--accent-emerald)',
                },
                {
                  label: 'Aktivitas Login',
                  value: nf.format(overview.stats.totalLogins),
                  sub: `+${nf.format(overview.stats.todayLogins)} hari ini`,
                  icon: LogIn,
                  color: 'var(--accent-info)',
                },
                {
                  label: 'Total Undangan',
                  value: nf.format(overview.stats.totalInvitations),
                  sub: `${nf.format(overview.stats.statusCounts.published)} published`,
                  icon: Mail,
                  color: 'var(--accent-info)',
                },
                {
                  label: 'Draft / Arsip / Exp',
                  value: `${overview.stats.statusCounts.draft} / ${overview.stats.statusCounts.archived} / ${overview.stats.statusCounts.expired}`,
                  sub: 'Status undangan non-aktif',
                  icon: Mail,
                  color: 'var(--accent-amber)',
                },
                {
                  label: 'Views Undangan',
                  value: nf.format(overview.stats.totalViews),
                  sub: 'Total buka tautan undangan',
                  icon: Eye,
                  color: 'var(--color-primary)',
                },
                {
                  label: 'RSVP / Ucapan',
                  value: `${nf.format(overview.stats.totalRsvps)} / ${nf.format(overview.stats.totalWishes)}`,
                  sub: 'Total respons tamu',
                  icon: MessageSquareHeart,
                  color: 'var(--badge-aubergine-text)',
                },
              ].map((k) => {
                const Icon = k.icon;
                return (
                  <div key={k.label} className="yaru-card" style={{ padding: '1.05rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{k.label}</span>
                      <Icon size={17} style={{ color: k.color }} />
                    </div>
                    <div className="font-mono-yaru" style={{ fontSize: '1.25rem', fontWeight: 700 }}>{k.value}</div>
                    <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{k.sub}</div>
                  </div>
                );
              })}
            </div>

            <div className="yaru-card" style={{ padding: '1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <BarChart3 size={17} style={{ color: 'var(--color-primary)' }} />
                  Tren 14 Hari Terakhir (WIB)
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'var(--color-primary)', display: 'inline-block' }} />
                    Pengunjung Web
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'var(--accent-info)', display: 'inline-block' }} />
                    Login Google
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: 'var(--accent-emerald)', display: 'inline-block' }} />
                    Pendaftar Baru
                  </span>
                </div>
              </div>

              {trends.length === 0 ? (
                <div style={{ padding: '1.25rem 0', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center' }}>
                  Belum ada data tren harian.
                </div>
              ) : (
                <>
                  <div style={{ overflowX: 'auto', paddingBottom: '0.4rem' }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${trends.length}, minmax(34px, 1fr))`,
                        gap: '0.45rem',
                        alignItems: 'end',
                        minWidth: '540px',
                        paddingTop: '0.6rem',
                      }}
                    >
                      {trends.map((row) => {
                        const visitPct = row.visits > 0 ? Math.max(6, Math.round((row.visits / maxTrend) * 100)) : 2;
                        const loginPct = row.logins > 0 ? Math.max(6, Math.round((row.logins / maxTrend) * 100)) : 2;
                        const newUserPct = row.newUsers > 0 ? Math.max(6, Math.round((row.newUsers / maxTrend) * 100)) : 2;
                        return (
                          <div
                            key={row.date}
                            title={`${fmtLongDate(row.date)} — ${row.visits} kunjungan, ${row.logins} login, ${row.newUsers} pendaftar baru`}
                            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}
                          >
                            <div
                              style={{
                                height: '124px',
                                width: '100%',
                                display: 'flex',
                                alignItems: 'flex-end',
                                justifyContent: 'center',
                                gap: '3px',
                                borderBottom: '1px solid var(--border-subtle)',
                                paddingBottom: '4px',
                              }}
                            >
                              <div
                                style={{
                                  width: '8px',
                                  height: `${visitPct}%`,
                                  borderRadius: '3px 3px 0 0',
                                  backgroundColor: 'var(--color-primary)',
                                  opacity: row.visits > 0 ? 1 : 0.22,
                                }}
                              />
                              <div
                                style={{
                                  width: '8px',
                                  height: `${loginPct}%`,
                                  borderRadius: '3px 3px 0 0',
                                  backgroundColor: 'var(--accent-info)',
                                  opacity: row.logins > 0 ? 1 : 0.22,
                                }}
                              />
                              <div
                                style={{
                                  width: '8px',
                                  height: `${newUserPct}%`,
                                  borderRadius: '3px 3px 0 0',
                                  backgroundColor: 'var(--accent-emerald)',
                                  opacity: row.newUsers > 0 ? 1 : 0.22,
                                }}
                              />
                            </div>
                            <span className="font-mono-yaru" style={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>
                              {fmtShortDate(row.date)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto', marginTop: '0.85rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                          <th style={{ padding: '0.45rem 0.6rem' }}>Tanggal</th>
                          <th style={{ padding: '0.45rem 0.6rem', textAlign: 'right' }}>Pengunjung Web</th>
                          <th style={{ padding: '0.45rem 0.6rem', textAlign: 'right' }}>Login Google</th>
                          <th style={{ padding: '0.45rem 0.6rem', textAlign: 'right' }}>Pendaftar Baru</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...trends].reverse().map((row) => (
                          <tr key={row.date} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                            <td className="font-mono-yaru" style={{ padding: '0.42rem 0.6rem', color: 'var(--text-secondary)' }}>{fmtLongDate(row.date)}</td>
                            <td className="font-mono-yaru" style={{ padding: '0.42rem 0.6rem', textAlign: 'right', color: row.visits > 0 ? 'var(--color-primary)' : 'var(--text-muted)', fontWeight: row.visits > 0 ? 700 : 400 }}>{nf.format(row.visits)}</td>
                            <td className="font-mono-yaru" style={{ padding: '0.42rem 0.6rem', textAlign: 'right', color: row.logins > 0 ? 'var(--accent-info)' : 'var(--text-muted)', fontWeight: row.logins > 0 ? 700 : 400 }}>{nf.format(row.logins)}</td>
                            <td className="font-mono-yaru" style={{ padding: '0.42rem 0.6rem', textAlign: 'right', color: row.newUsers > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)', fontWeight: row.newUsers > 0 ? 700 : 400 }}>{nf.format(row.newUsers)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {tab === 'users' && overview && (
        <div className="yaru-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem 0.9rem' }}>Pengguna</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Email</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Undangan</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Login Terakhir</th>
                <th style={{ padding: '0.75rem 0.7rem' }}>Status</th>
                <th style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {overview.users.map((u) => {
                const targetIsAdmin = Boolean(u.isAdmin);
                const isSelf = u.uid === user.uid;
                return (
                  <tr key={u.uid} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.7rem 0.9rem', fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {u.name}
                        {targetIsAdmin && (
                          <span
                            className="yaru-pill"
                            style={{
                              fontSize: '0.66rem',
                              padding: '0.1rem 0.48rem',
                              backgroundColor: 'rgba(119, 33, 111, 0.22)',
                              color: 'var(--badge-aubergine-text)',
                            }}
                          >
                            Admin
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem', color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem' }}>{u.invitationsCount}</td>
                    <td className="font-mono-yaru" style={{ padding: '0.7rem 0.7rem', fontSize: '0.76rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {u.lastLoginAt ? (
                        <>
                          {formatTimestampId(u.lastLoginAt)}
                          {u.loginCount > 0 && (
                            <span style={{ color: 'var(--text-muted)', marginLeft: '0.35rem' }}>
                              ({u.loginCount}x)
                            </span>
                          )}
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Belum tercatat</span>
                      )}
                    </td>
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
                    <td style={{ padding: '0.7rem 0.9rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {!isSelf && u.isActive && (
                          <button
                            type="button"
                            onClick={() => openUserActionModal(targetIsAdmin ? 'revoke_admin' : 'grant_admin', u)}
                            className="yaru-btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '0.3rem 0.58rem' }}
                          >
                            {targetIsAdmin ? 'Cabut Admin' : 'Jadikan Admin'}
                          </button>
                        )}
                        {!targetIsAdmin && (
                          u.isActive ? (
                            <button
                              type="button"
                              onClick={() => openUserActionModal('deactivate', u)}
                              className="yaru-btn-danger"
                              style={{ fontSize: '0.74rem', padding: '0.3rem 0.58rem' }}
                            >
                              Nonaktifkan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleActivateUser(u.uid)}
                              className="yaru-btn-secondary"
                              style={{ fontSize: '0.74rem', padding: '0.3rem 0.58rem' }}
                            >
                              Aktifkan
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'invitations' && overview && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="yaru-card" style={{ padding: '0.85rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="yaru-input"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Cari judul, slug, pemilik, email, atau kategori..."
                style={{ paddingLeft: '2.2rem' }}
              />
            </div>
            <select
              className="yaru-select"
              value={invStatusFilter}
              onChange={(e) => setInvStatusFilter(e.target.value as 'all' | InvitationStatus)}
              style={{ flex: '0 0 180px' }}
              aria-label="Filter status undangan"
            >
              <option value="all">Semua Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <span>
              {invFetching ? 'Mencari undangan...' : (
                <>
                  Menampilkan <strong className="font-mono-yaru">{invRows.length}</strong> dari{' '}
                  <strong className="font-mono-yaru">{invTotal}</strong> undangan
                  {invRows.length < invTotal ? ` (${invRows.length} dimuat)` : ''}
                </>
              )}
            </span>
            {invHasMore && (
              <button
                type="button"
                onClick={handleLoadMoreInvitations}
                disabled={loadingMoreInv || invFetching}
                className="yaru-btn-secondary"
                style={{ fontSize: '0.76rem', padding: '0.3rem 0.65rem' }}
              >
                {loadingMoreInv ? 'Memuat...' : 'Muat Lebih Banyak'}
              </button>
            )}
          </div>

          <div className="yaru-card" style={{ overflowX: 'auto' }}>
            {invFetching ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Memuat daftar undangan...
              </div>
            ) : invRows.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Tidak ada undangan yang sesuai dengan filter.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.75rem 0.9rem' }}>Undangan &amp; Slug</th>
                    <th style={{ padding: '0.75rem 0.7rem' }}>Pemilik</th>
                    <th style={{ padding: '0.75rem 0.7rem' }}>Kategori</th>
                    <th style={{ padding: '0.75rem 0.7rem' }}>Status</th>
                    <th style={{ padding: '0.75rem 0.7rem', textAlign: 'right' }}>Views</th>
                    <th style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {invRows.map((inv) => {
                    const catLabel = getCategoryDef(inv.category as EventCategoryId).label;
                    return (
                      <tr key={inv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '0.72rem 0.9rem', maxWidth: '280px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {inv.title}
                          </div>
                          {inv.status === 'published' && inv.slug ? (
                            <a
                              href={`/${inv.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono-yaru"
                              style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.15rem' }}
                            >
                              /{inv.slug}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <div className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                              /{inv.slug || '-'}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.72rem 0.7rem' }}>
                          <div style={{ fontWeight: 500 }}>{inv.ownerName}</div>
                          <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {inv.ownerEmail || inv.ownerId}
                          </div>
                        </td>
                        <td style={{ padding: '0.72rem 0.7rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {catLabel}
                        </td>
                        <td style={{ padding: '0.72rem 0.7rem' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <InvitationStatusBadge status={inv.status} />
                            {inv.archivedByAdmin && (
                              <span
                                className="yaru-pill"
                                title={inv.archivedReason || 'Diarsipkan oleh administrator'}
                                style={{
                                  fontSize: '0.66rem',
                                  padding: '0.1rem 0.46rem',
                                  backgroundColor: 'rgba(224,27,36,0.16)',
                                  color: 'var(--accent-danger)',
                                }}
                              >
                                Oleh Admin
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="font-mono-yaru" style={{ padding: '0.72rem 0.7rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {inv.viewsCount}
                        </td>
                        <td style={{ padding: '0.72rem 0.9rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            {!(inv.status === 'archived' && inv.archivedByAdmin) && (
                              <button
                                type="button"
                                onClick={() => openModModal('archive', inv)}
                                className="yaru-btn-secondary"
                                style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                              >
                                <Archive size={13} />
                                <span>Arsipkan</span>
                              </button>
                            )}
                            {inv.status === 'archived' && (
                              <button
                                type="button"
                                onClick={() => openModModal('unarchive', inv)}
                                className="yaru-btn-secondary"
                                style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                              >
                                <RotateCcw size={13} />
                                <span>Pulihkan</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openModModal('delete', inv)}
                              className="yaru-btn-danger"
                              style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                            >
                              <Trash2 size={13} />
                              <span>Hapus</span>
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
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Setiap tindakan Arsipkan, Pulihkan, atau Hapus Permanen mewajibkan alasan tertulis dan otomatis tercatat pada Log Aktivitas Admin.
          </p>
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
                  {typeof log.archivedInvitationsCount === 'number' && log.archivedInvitationsCount > 0 && (
                    <div className="font-mono-yaru" style={{ color: 'var(--accent-amber)', marginTop: '0.2rem', fontSize: '0.76rem' }}>
                      {log.archivedInvitationsCount} undangan diarsipkan
                    </div>
                  )}
                  {log.reason && (
                    <div style={{ color: 'var(--text-primary)', marginTop: '0.25rem', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                      <strong style={{ color: 'var(--text-muted)' }}>Alasan:</strong> {log.reason}
                    </div>
                  )}
                </div>
              ))}
              {overview.auditLogsHasMore && (
                <button
                  type="button"
                  onClick={handleLoadMoreLogs}
                  disabled={loadingMoreLogs}
                  className="yaru-btn-secondary"
                  style={{ alignSelf: 'center', marginTop: '0.4rem', fontSize: '0.8rem', padding: '0.38rem 0.85rem' }}
                >
                  {loadingMoreLogs ? 'Memuat...' : 'Muat Log Lebih Lama'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* User Action Confirmation Modal */}
      {userAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-action-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleConfirmUserAction}
            className="yaru-card"
            style={{ width: '100%', maxWidth: '480px', padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
              <h2
                id="admin-user-action-title"
                style={{
                  margin: 0,
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: userAction.mode === 'deactivate' || userAction.mode === 'revoke_admin' ? 'var(--accent-danger)' : 'var(--text-primary)',
                }}
              >
                {userAction.mode === 'deactivate'
                  ? 'Nonaktifkan Akun Pengguna'
                  : userAction.mode === 'grant_admin'
                    ? 'Berikan Hak Administrator'
                    : 'Cabut Hak Administrator'}
              </h2>
              <button
                type="button"
                onClick={closeUserActionModal}
                aria-label="Tutup dialog"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.15rem' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.84rem',
              }}
            >
              <div style={{ fontWeight: 700 }}>{userAction.user.name}</div>
              <div className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {userAction.user.email}
              </div>
            </div>

            {userAction.mode === 'deactivate' && (
              <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Seluruh undangan Published milik pengguna ini akan diarsipkan secara atomik dengan kunci moderasi, dan sesi login akan dicabut.
              </p>
            )}

            <div>
              <label htmlFor="admin-user-reason" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Alasan (wajib dicatat di Log Aktivitas, min. 5 karakter)
              </label>
              <textarea
                id="admin-user-reason"
                rows={3}
                required
                minLength={5}
                maxLength={300}
                className="yaru-textarea"
                value={userActionReason}
                onChange={(e) => setUserActionReason(e.target.value)}
                placeholder="Tuliskan alasan tindakan administratif..."
              />
              <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem', textAlign: 'right' }}>
                {userActionReason.trim().length}/300
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={closeUserActionModal} disabled={userActionSubmitting} className="yaru-btn-secondary">
                Batal
              </button>
              <button
                type="submit"
                disabled={userActionReason.trim().length < 5 || userActionSubmitting}
                className={userAction.mode === 'grant_admin' ? 'yaru-btn-primary' : 'yaru-btn-danger'}
              >
                <ShieldCheck size={15} />
                <span>
                  {userActionSubmitting
                    ? 'Memproses...'
                    : userAction.mode === 'deactivate'
                      ? 'Nonaktifkan Akun'
                      : userAction.mode === 'grant_admin'
                        ? 'Jadikan Admin'
                        : 'Cabut Hak Admin'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Moderation Confirmation Modal */}
      {modAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-mod-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleConfirmModeration}
            className="yaru-card"
            style={{ width: '100%', maxWidth: '480px', padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
              <h2 id="admin-mod-title" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: modAction.mode === 'delete' ? 'var(--accent-danger)' : 'var(--text-primary)' }}>
                {modAction.mode === 'archive'
                  ? 'Arsipkan Undangan Pengguna'
                  : modAction.mode === 'unarchive'
                    ? `Pulihkan Undangan ke ${modAction.invitation.previousStatus === 'expired' ? 'Expired' : 'Draft'}`
                    : 'Hapus Permanen Undangan'}
              </h2>
              <button
                type="button"
                onClick={closeModModal}
                aria-label="Tutup dialog"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.15rem' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.84rem',
              }}
            >
              <div style={{ fontWeight: 700 }}>{modAction.invitation.title}</div>
              <div className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                /{modAction.invitation.slug || '-'} • {modAction.invitation.ownerName} ({modAction.invitation.ownerEmail || modAction.invitation.ownerId})
              </div>
              <div style={{ marginTop: '0.45rem' }}>
                <InvitationStatusBadge status={modAction.invitation.status} />
              </div>
            </div>

            {modAction.mode === 'delete' && (
              <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--accent-danger)', lineHeight: 1.5 }}>
                Tindakan ini tidak dapat dibatalkan. Undangan beserta seluruh foto, daftar tamu, RSVP, dan ucapannya akan dihapus permanen.
              </p>
            )}

            {modAction.mode === 'unarchive' && (
              <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {modAction.invitation.previousStatus === 'expired'
                  ? 'Undangan akan dipulihkan ke status Expired dan kunci moderasi dibuka kembali (tidak diaktifkan kembali ke Draft).'
                  : 'Undangan akan dipulihkan ke status Draft dan kunci moderasi dibuka kembali agar pemilik dapat mengedit atau mempublikasikannya.'}
              </p>
            )}

            <div>
              <label htmlFor="admin-mod-reason" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Alasan (wajib dicatat di Log Aktivitas, min. 5 karakter)
              </label>
              <textarea
                id="admin-mod-reason"
                rows={3}
                required
                minLength={5}
                maxLength={300}
                className="yaru-textarea"
                value={modReason}
                onChange={(e) => setModReason(e.target.value)}
                placeholder={
                  modAction.mode === 'archive'
                    ? 'Contoh: Konten perlu ditinjau ulang / laporan pengguna...'
                    : modAction.mode === 'unarchive'
                      ? 'Contoh: Telah ditinjau ulang dan memenuhi ketentuan...'
                      : 'Contoh: Pelanggaran ketentuan / spam / permintaan pemilik...'
                }
              />
              <div className="font-mono-yaru" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem', textAlign: 'right' }}>
                {modReason.trim().length}/300
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={closeModModal} disabled={modSubmitting} className="yaru-btn-secondary">
                Batal
              </button>
              <button
                type="submit"
                disabled={modReason.trim().length < 5 || modSubmitting}
                className={modAction.mode === 'delete' ? 'yaru-btn-danger' : 'yaru-btn-primary'}
              >
                {modAction.mode === 'delete' ? <Trash2 size={15} /> : modAction.mode === 'unarchive' ? <RotateCcw size={15} /> : <Archive size={15} />}
                <span>
                  {modSubmitting
                    ? 'Memproses...'
                    : modAction.mode === 'delete'
                      ? 'Hapus Permanen'
                      : modAction.mode === 'unarchive'
                        ? 'Pulihkan Undangan'
                        : 'Arsipkan Undangan'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
