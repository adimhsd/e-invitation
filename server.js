import express from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { initializeApp as initAdminApp, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG_PATH = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

const adminApp = getApps().length
  ? getApps()[0]
  : initAdminApp({ projectId: firebaseConfig.projectId });

const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const adminAuth = getAuth(adminApp);

const ADMIN_EMAIL = 'pratiwiewie@gmail.com';
const CANONICAL_BASE_URL = 'https://e-invitation.cloud.run';
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const RESERVED_SLUGS = new Set([
  'login',
  'register',
  'dashboard',
  'preview',
  'admin',
  'api',
  'assets',
  'static',
  'favicon',
  'robots',
  'sitemap',
  'public',
  'settings',
  'create',
  'edit',
  'guests',
  'rsvp',
  'og-default',
  'manifest',
  'sw',
  'icons',
  'offline',
]);

const DEFAULT_SETTINGS = {
  appName: 'e-invitation',
  tagline: 'Platform undangan digital multi-acara yang praktis dan elegan.',
  supportText: 'Butuh bantuan membuat undangan atau impor daftar tamu? Hubungi pengelola platform melalui halaman profil.',
  maxFreeInvitations: 10,
  disabledCategories: [],
};

const DEFAULT_TEMPLATES = [
  {
    id: 'tpl-minimalist',
    name: 'Minimalist',
    styleKey: 'minimalist',
    description: 'Bersih, lega, tipografi modern dengan fokus penuh pada informasi utama acara.',
    categories: ['wedding', 'seminar', 'meeting', 'custom', 'birthday', 'gathering'],
    isActive: true,
    configuration: {
      primaryColor: '#e95420',
      accentColor: '#77216f',
      backgroundColor: '#1e1e1e',
      surfaceColor: '#2c2c2c',
      textColor: '#f7f7f7',
      backgroundMode: 'solid',
      fontHeading: 'ubuntu',
      fontBody: 'ubuntu',
      fontScale: 'normal',
      ornament: 'none',
      animation: 'fade',
      layoutVariant: 'clean',
    },
  },
  {
    id: 'tpl-elegant',
    name: 'Elegant',
    styleKey: 'elegant',
    description: 'Nuansa serif klasik dengan sentuhan emas lembut untuk momen formal dan sakral.',
    categories: ['wedding', 'tasyakuran', 'aqiqah', 'meeting', 'reunion'],
    isActive: true,
    configuration: {
      primaryColor: '#c9a25b',
      accentColor: '#8c6d32',
      backgroundColor: '#1c1917',
      surfaceColor: '#292524',
      textColor: '#fafaf9',
      backgroundMode: 'gradient',
      fontHeading: 'cormorant',
      fontBody: 'jakarta',
      fontScale: 'normal',
      ornament: 'geometric-gold',
      animation: 'fade-up',
      layoutVariant: 'centered',
    },
  },
  {
    id: 'tpl-floral',
    name: 'Floral',
    styleKey: 'floral',
    description: 'Sentuhan ornamen botani lembut bernuansa hangat untuk pernikahan dan syukuran.',
    categories: ['wedding', 'aqiqah', 'birthday', 'tasyakuran'],
    isActive: true,
    configuration: {
      primaryColor: '#d4748c',
      accentColor: '#6f8f72',
      backgroundColor: '#fff9f7',
      surfaceColor: '#ffffff',
      textColor: '#2f2427',
      backgroundMode: 'gradient',
      fontHeading: 'playfair',
      fontBody: 'jakarta',
      fontScale: 'normal',
      ornament: 'floral',
      animation: 'fade-up',
      layoutVariant: 'framed',
    },
  },
  {
    id: 'tpl-modern',
    name: 'Modern',
    styleKey: 'modern',
    description: 'Kontras tegas, kartu geometris, cocok untuk seminar, gathering, dan ulang tahun.',
    categories: ['seminar', 'gathering', 'reunion', 'birthday', 'meeting', 'custom'],
    isActive: true,
    configuration: {
      primaryColor: '#e95420',
      accentColor: '#3584e4',
      backgroundColor: '#202020',
      surfaceColor: '#2c2c2c',
      textColor: '#f7f7f7',
      backgroundMode: 'gradient',
      fontHeading: 'jakarta',
      fontBody: 'jakarta',
      fontScale: 'normal',
      ornament: 'none',
      animation: 'zoom',
      layoutVariant: 'card',
    },
  },
  {
    id: 'tpl-islamic',
    name: 'Islamic',
    styleKey: 'islamic',
    description: 'Ornamen lengkung geometris islami bernuansa zamrud dan krem hangat.',
    categories: ['khitanan', 'tasyakuran', 'halal_bihalal', 'pengajian', 'aqiqah', 'wedding'],
    isActive: true,
    configuration: {
      primaryColor: '#1f7a5c',
      accentColor: '#c9a25b',
      backgroundColor: '#10211c',
      surfaceColor: '#19312a',
      textColor: '#f4f7f5',
      backgroundMode: 'gradient',
      fontHeading: 'amiri',
      fontBody: 'jakarta',
      fontScale: 'normal',
      ornament: 'islamic-arch',
      animation: 'fade-up',
      layoutVariant: 'centered',
    },
  },
  {
    id: 'tpl-traditional',
    name: 'Traditional',
    styleKey: 'traditional',
    description: 'Motif bingkai klasik nusantara dengan warna sogan hangat yang khidmat.',
    categories: ['wedding', 'khitanan', 'tasyakuran', 'halal_bihalal', 'pengajian'],
    isActive: true,
    configuration: {
      primaryColor: '#b8763e',
      accentColor: '#6d3b1e',
      backgroundColor: '#231710',
      surfaceColor: '#322117',
      textColor: '#f8efe6',
      backgroundMode: 'gradient',
      fontHeading: 'playfair',
      fontBody: 'ubuntu',
      fontScale: 'normal',
      ornament: 'batik-frame',
      animation: 'fade',
      layoutVariant: 'framed',
    },
  },
  {
    id: 'tpl-luxury',
    name: 'Luxury',
    styleKey: 'luxury',
    description: 'Palet aubergine pekat berpadu aksen champagne gold untuk acara istimewa.',
    categories: ['wedding', 'gathering', 'reunion', 'seminar', 'birthday'],
    isActive: true,
    configuration: {
      primaryColor: '#e0b86b',
      accentColor: '#77216f',
      backgroundColor: '#1b111c',
      surfaceColor: '#281829',
      textColor: '#faf5fa',
      backgroundMode: 'gradient',
      fontHeading: 'great-vibes',
      fontBody: 'cormorant',
      fontScale: 'large',
      ornament: 'geometric-gold',
      animation: 'fade-up',
      layoutVariant: 'centered',
    },
  },
  {
    id: 'tpl-casual',
    name: 'Casual',
    styleKey: 'casual',
    description: 'Ceria, santai, dan ramah untuk reuni, ulang tahun, buka bersama, serta acara komunitas.',
    categories: ['birthday', 'reunion', 'gathering', 'halal_bihalal', 'custom'],
    isActive: true,
    configuration: {
      primaryColor: '#e95420',
      accentColor: '#f5c211',
      backgroundColor: '#fffaf3',
      surfaceColor: '#ffffff',
      textColor: '#26211e',
      backgroundMode: 'gradient',
      fontHeading: 'ubuntu',
      fontBody: 'ubuntu',
      fontScale: 'normal',
      ornament: 'confetti',
      animation: 'zoom',
      layoutVariant: 'card',
    },
  },
];

// Rate limiting (bounded LRU sliding window with cleanup)
const MAX_RATE_BUCKETS = 10000;
const rateBuckets = new Map();
function checkRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const list = rateBuckets.get(key) || [];
  const active = list.filter((ts) => now - ts < windowMs);
  if (active.length >= limit) {
    // Refresh insertion order for LRU
    rateBuckets.delete(key);
    rateBuckets.set(key, active);
    return false;
  }
  active.push(now);
  rateBuckets.delete(key);
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey !== undefined) rateBuckets.delete(oldestKey);
  }
  rateBuckets.set(key, active);
  return true;
}

setInterval(() => {
  const now = Date.now();
  for (const [k, list] of rateBuckets.entries()) {
    const active = list.filter((ts) => now - ts < 30 * 60 * 1000);
    if (active.length === 0) rateBuckets.delete(k);
    else rateBuckets.set(k, active);
  }
}, 5 * 60 * 1000).unref();

function asString(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function normalizeSlug(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function isValidSlug(slug) {
  return (
    typeof slug === 'string' &&
    slug.length >= 4 &&
    slug.length <= 80 &&
    /^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$/.test(slug) &&
    !RESERVED_SLUGS.has(slug)
  );
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toIso(val) {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate().toISOString();
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string') return val;
  return null;
}

function toMillis(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  const parsed = Date.parse(String(val));
  return Number.isNaN(parsed) ? 0 : parsed;
}

let seededTemplatesPromise = null;
async function ensureDefaultTemplates() {
  if (!seededTemplatesPromise) {
    seededTemplatesPromise = (async () => {
      try {
        const snap = await db.collection('templates').limit(1).get();
        if (!snap.empty) return;
        const batch = db.batch();
        const now = FieldValue.serverTimestamp();
        for (const tpl of DEFAULT_TEMPLATES) {
          const { id, ...data } = tpl;
          batch.set(db.collection('templates').doc(id), {
            ...data,
            createdAt: now,
          });
        }
        await batch.commit();
      } catch (err) {
        console.error('Seed templates error:', err?.message || err);
        seededTemplatesPromise = null;
      }
    })();
  }
  return seededTemplatesPromise;
}

let seededSettingsPromise = null;
async function ensurePlatformSettings() {
  if (!seededSettingsPromise) {
    seededSettingsPromise = (async () => {
      try {
        const ref = db.collection('platform_settings').doc('general');
        const snap = await ref.get();
        if (!snap.exists) {
          await ref.set({
            ...DEFAULT_SETTINGS,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Seed settings error:', err?.message || err);
        seededSettingsPromise = null;
      }
    })();
  }
  return seededSettingsPromise;
}

async function resolveInvitationBySlug(slug) {
  const cleanSlug = normalizeSlug(slug);
  if (!cleanSlug) return null;

  const slugDoc = await db.collection('slugs').doc(cleanSlug).get();
  if (slugDoc.exists) {
    const { invitationId } = slugDoc.data() || {};
    if (invitationId) {
      const invDoc = await db.collection('invitations').doc(invitationId).get();
      if (invDoc.exists) {
        return { id: invDoc.id, ...invDoc.data() };
      }
    }
  }

  const querySnap = await db
    .collection('invitations')
    .where('slug', '==', cleanSlug)
    .limit(1)
    .get();
  if (querySnap.empty) return null;
  const doc = querySnap.docs[0];
  return { id: doc.id, ...doc.data() };
}

async function isOwnerActive(ownerId) {
  if (typeof ownerId !== 'string' || !ownerId) return false;
  const snap = await db.collection('users').doc(ownerId).get();
  return snap.exists && snap.data()?.isActive === true;
}

async function deleteByField(collectionName, field, value) {
  let deleted = 0;
  while (true) {
    const snap = await db
      .collection(collectionName)
      .where(field, '==', value)
      .limit(400)
      .get();
    if (snap.empty) break;
    const batch = db.batch();
    for (const d of snap.docs) {
      batch.delete(d.ref);
    }
    await batch.commit();
    deleted += snap.size;
    if (snap.size < 400) break;
  }
  return deleted;
}

async function deleteInvitationCascade(invitationId) {
  await db.runTransaction(async (tx) => {
    const invRef = db.collection('invitations').doc(invitationId);
    const invSnap = await tx.get(invRef);
    if (!invSnap.exists) return;
    const currentSlug = invSnap.data()?.slug;
    let slugRef = null;
    let slugSnap = null;
    if (typeof currentSlug === 'string' && currentSlug) {
      slugRef = db.collection('slugs').doc(currentSlug);
      slugSnap = await tx.get(slugRef);
    }
    if (slugRef && slugSnap?.exists && slugSnap.data()?.invitationId === invitationId) {
      tx.delete(slugRef);
    }
    tx.delete(invRef);
  });
  await Promise.all([
    deleteByField('invitation_media', 'invitationId', invitationId),
    deleteByField('guests', 'invitationId', invitationId),
    deleteByField('rsvps', 'invitationId', invitationId),
    deleteByField('wishes', 'invitationId', invitationId),
  ]);
}

function buildPublicSummary(inv) {
  const ed = inv.eventData || {};
  const cat = inv.category || 'custom';
  if (cat === 'wedding') {
    const groom = ed.groomName || '';
    const bride = ed.brideName || '';
    if (groom && bride) {
      return `Undangan pernikahan ${groom} & ${bride}. ${ed.receptionDate || ed.date || ''} ${ed.venueName || ''}`.trim();
    }
  }
  if (cat === 'khitanan' && ed.childName) {
    return `Undangan khitanan ${ed.childName}. ${ed.date || ''} ${ed.venueName || ''}`.trim();
  }
  const host = ed.hostName || ed.organizerName || ed.familyName || '';
  return [inv.title, host ? `oleh ${host}` : '', ed.date || '', ed.venueName || '']
    .filter(Boolean)
    .join(' — ')
    .slice(0, 180);
}

// Auth middlewares
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token autentikasi diperlukan.' });
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Token autentikasi kosong.' });
    }
    const decoded = await adminAuth.verifyIdToken(token, true);
    if (decoded.email_verified !== true) {
      return res.status(403).json({ error: 'Email akun Anda belum terverifikasi.' });
    }
    req.user = decoded;
    return next();
  } catch (err) {
    console.error('Auth verification error:', err?.message || err);
    return res.status(401).json({ error: 'Sesi login tidak valid atau sudah berakhir.' });
  }
}

function requireAdmin(req, res, next) {
  if (
    !req.user ||
    req.user.email !== ADMIN_EMAIL ||
    req.user.email_verified !== true
  ) {
    return res.status(403).json({ error: 'Akses khusus administrator platform.' });
  }
  return next();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.use(express.json({ limit: '512kb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ========================
// PUBLIC API ENDPOINTS
// ========================

app.get('/api/public/config', async (req, res) => {
  try {
    if (!checkRateLimit(`pub-config:${getClientIp(req)}`, 180, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' });
    }
    await ensurePlatformSettings();
    const snap = await db.collection('platform_settings').doc('general').get();
    const data = snap.exists ? snap.data() : DEFAULT_SETTINGS;
    return res.json({
      appName: data.appName || DEFAULT_SETTINGS.appName,
      tagline: data.tagline || DEFAULT_SETTINGS.tagline,
      supportText: data.supportText || DEFAULT_SETTINGS.supportText,
      maxFreeInvitations: Number(data.maxFreeInvitations) || DEFAULT_SETTINGS.maxFreeInvitations,
      disabledCategories: Array.isArray(data.disabledCategories) ? data.disabledCategories : [],
    });
  } catch (err) {
    console.error('GET /api/public/config error:', err);
    return res.json(DEFAULT_SETTINGS);
  }
});

app.get('/api/public/templates', async (req, res) => {
  try {
    if (!checkRateLimit(`pub-tpl:${getClientIp(req)}`, 180, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' });
    }
    await ensureDefaultTemplates();
    const snap = await db.collection('templates').where('isActive', '==', true).get();
    if (snap.empty) {
      return res.json({ templates: DEFAULT_TEMPLATES });
    }
    const templates = snap.docs
      .map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: toIso(d.data().createdAt),
      }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return res.json({ templates });
  } catch (err) {
    console.error('GET /api/public/templates error:', err);
    return res.json({ templates: DEFAULT_TEMPLATES });
  }
});

app.get('/api/public/invitations/:slug', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`pub-inv:${ip}`, 120, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' });
    }
    const slug = normalizeSlug(req.params.slug);
    if (!isValidSlug(slug)) {
      return res.status(404).json({ code: 'NOT_FOUND', error: 'Undangan tidak ditemukan.' });
    }

    const inv = await resolveInvitationBySlug(slug);
    if (!inv) {
      return res.status(404).json({ code: 'NOT_FOUND', error: 'Undangan tidak ditemukan.' });
    }
    if (inv.status === 'archived') {
      return res.status(410).json({ code: 'ARCHIVED', error: 'Undangan ini telah diarsipkan oleh penyelenggara.' });
    }
    if (inv.status === 'expired') {
      return res.status(410).json({ code: 'EXPIRED', error: 'Masa aktif undangan ini telah berakhir.' });
    }
    if (inv.status !== 'published') {
      return res.status(404).json({ code: 'NOT_FOUND', error: 'Undangan belum dipublikasikan.' });
    }
    if (!(await isOwnerActive(inv.ownerId))) {
      return res.status(404).json({ code: 'NOT_FOUND', error: 'Undangan tidak tersedia.' });
    }

    const showGuestbookPublic = inv.settings?.showGuestbookPublic !== false;
    const [mediaSnap, wishesSnap] = await Promise.all([
      db.collection('invitation_media').where('invitationId', '==', inv.id).select('kind', 'caption', 'sortOrder').get(),
      showGuestbookPublic
        ? db.collection('wishes').where('invitationId', '==', inv.id).select('guestName', 'message', 'isApproved', 'createdAt').get()
        : Promise.resolve(null),
    ]);

    const gallery = mediaSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((m) => m.kind === 'gallery')
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
      .map((m) => ({
        id: m.id,
        url: `/api/media/${m.id}`,
        caption: typeof m.caption === 'string' ? m.caption : '',
        sortOrder: Number(m.sortOrder) || 0,
      }));

    const wishes = wishesSnap
      ? wishesSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((w) => w.isApproved === true)
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
          .slice(0, 100)
          .map((w) => ({
            id: w.id,
            guestName: w.guestName,
            message: w.message,
            createdAt: toIso(w.createdAt),
          }))
      : [];

    // Optional guest personalization (O(1) deterministic doc lookup)
    let personalizedGuest = null;
    const rawGuestCode = asString(req.query.code, 32);
    const toName = asString(req.query.to, 120);

    if (rawGuestCode && /^[A-Za-z0-9_-]{3,32}$/.test(rawGuestCode)) {
      if (!checkRateLimit(`guestcode:${ip}:${inv.id}`, 20, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Terlalu banyak permintaan kode tamu. Silakan coba beberapa saat lagi.' });
      }
      const upperCode = rawGuestCode.toUpperCase();
      const gDoc = await db.collection('guests').doc(`${inv.id}_${upperCode}`).get();
      if (gDoc.exists && gDoc.data()?.invitationId === inv.id) {
        const g = gDoc.data();
        personalizedGuest = {
          guestName: g.guestName,
          guestCode: g.guestCode,
          attendanceStatus: g.attendanceStatus || 'pending',
          numberOfGuests: Number(g.numberOfGuests) || 0,
        };
      }
    }
    if (!personalizedGuest && toName) {
      personalizedGuest = {
        guestName: toName,
        guestCode: '',
        attendanceStatus: 'pending',
        numberOfGuests: 0,
      };
    }

    return res.json({
      invitation: {
        id: inv.id,
        title: inv.title,
        category: inv.category,
        slug: inv.slug,
        templateId: inv.templateId,
        status: inv.status,
        eventData: inv.eventData || {},
        designSettings: inv.designSettings || {},
        sections: Array.isArray(inv.sections) ? inv.sections : [],
        enabledSections: inv.enabledSections || {},
        settings: {
          allowRsvp: inv.settings?.allowRsvp !== false,
          allowWishes: inv.settings?.allowWishes !== false,
          moderateWishes: Boolean(inv.settings?.moderateWishes),
          showGuestbookPublic,
        },
        coverPhotoUrl: inv.coverPhotoUrl || '',
        viewsCount: Number(inv.viewsCount) || 0,
        publishedAt: toIso(inv.publishedAt),
      },
      gallery,
      wishes,
      personalizedGuest,
    });
  } catch (err) {
    console.error('GET /api/public/invitations/:slug error:', err);
    return res.status(500).json({ error: 'Gagal memuat data undangan.' });
  }
});

app.post('/api/public/invitations/:slug/view', async (req, res) => {
  try {
    const slug = normalizeSlug(req.params.slug);
    const ip = getClientIp(req);
    if (!isValidSlug(slug)) return res.status(404).json({ ok: false });
    if (!checkRateLimit(`pub-view-ip:${ip}`, 60, 15 * 60 * 1000)) {
      return res.json({ ok: true, deduped: true });
    }
    const inv = await resolveInvitationBySlug(slug);
    if (!inv || inv.status !== 'published' || !(await isOwnerActive(inv.ownerId))) {
      return res.status(404).json({ ok: false });
    }
    if (!checkRateLimit(`view:${ip}:${inv.id}`, 1, 10 * 60 * 1000)) {
      return res.json({ ok: true, deduped: true });
    }
    await db.collection('invitations').doc(inv.id).update({
      viewsCount: FieldValue.increment(1),
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('POST view error:', err);
    return res.status(500).json({ ok: false });
  }
});

app.post('/api/public/invitations/:slug/rsvp', async (req, res) => {
  try {
    const slug = normalizeSlug(req.params.slug);
    const ip = getClientIp(req);
    if (!isValidSlug(slug)) {
      return res.status(404).json({ error: 'Undangan tidak aktif atau tidak ditemukan.' });
    }
    if (!checkRateLimit(`pub-write-ip:${ip}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan. Silakan coba beberapa saat lagi.' });
    }

    const inv = await resolveInvitationBySlug(slug);
    if (!inv || inv.status !== 'published' || !(await isOwnerActive(inv.ownerId))) {
      return res.status(404).json({ error: 'Undangan tidak aktif atau tidak ditemukan.' });
    }
    if (
      !checkRateLimit(`rsvp:${ip}:${inv.id}`, 10, 15 * 60 * 1000) ||
      !checkRateLimit(`rsvp-inv:${inv.id}`, 60, 15 * 60 * 1000)
    ) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan. Silakan coba beberapa saat lagi.' });
    }
    if (inv.settings?.allowRsvp === false) {
      return res.status(403).json({ error: 'Konfirmasi kehadiran untuk undangan ini sedang dinonaktifkan.' });
    }

    const guestName = asString(req.body?.guestName, 120);
    const attendanceStatus = asString(req.body?.attendanceStatus, 32);
    const rawCount = Number(req.body?.numberOfGuests ?? 1);
    const numberOfGuests =
      attendanceStatus === 'tidak_hadir'
        ? 0
        : attendanceStatus === 'hadir'
          ? Math.max(1, Math.min(20, Number.isFinite(rawCount) ? Math.floor(rawCount) : 1))
          : Math.max(0, Math.min(20, Number.isFinite(rawCount) ? Math.floor(rawCount) : 1));
    const message = asString(req.body?.message, 500);
    const rawGuestCode = asString(req.body?.guestCode, 32);
    const guestCode = /^[A-Za-z0-9_-]{3,32}$/.test(rawGuestCode) ? rawGuestCode.toUpperCase() : '';

    if (!guestName) {
      return res.status(400).json({ error: 'Nama tamu wajib diisi.' });
    }
    if (!['hadir', 'tidak_hadir', 'belum_pasti'].includes(attendanceStatus)) {
      return res.status(400).json({ error: 'Status kehadiran tidak valid.' });
    }

    const rsvpCountSnap = await db.collection('rsvps').where('invitationId', '==', inv.id).count().get();
    if ((rsvpCountSnap.data().count || 0) >= 1000) {
      return res.status(403).json({ error: 'Batas maksimal konfirmasi kehadiran untuk undangan ini telah tercapai.' });
    }

    const rsvpData = {
      invitationId: inv.id,
      ownerId: inv.ownerId,
      guestName,
      guestCode,
      attendanceStatus,
      numberOfGuests,
      message,
      createdAt: FieldValue.serverTimestamp(),
    };
    const rsvpRef = await db.collection('rsvps').add(rsvpData);

    // O(1) deterministic lookup to sync matched guest record
    if (guestCode) {
      const gRef = db.collection('guests').doc(`${inv.id}_${guestCode}`);
      const gSnap = await gRef.get();
      if (gSnap.exists && gSnap.data()?.invitationId === inv.id) {
        await gRef.update({
          attendanceStatus,
          numberOfGuests,
        });
      }
    }

    return res.status(201).json({
      ok: true,
      id: rsvpRef.id,
      rsvp: {
        id: rsvpRef.id,
        guestName,
        attendanceStatus,
        numberOfGuests,
        message,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('POST rsvp error:', err);
    return res.status(500).json({ error: 'Gagal menyimpan konfirmasi kehadiran.' });
  }
});

app.post('/api/public/invitations/:slug/wishes', async (req, res) => {
  try {
    const slug = normalizeSlug(req.params.slug);
    const ip = getClientIp(req);
    if (!isValidSlug(slug)) {
      return res.status(404).json({ error: 'Undangan tidak aktif atau tidak ditemukan.' });
    }
    if (!checkRateLimit(`pub-write-ip:${ip}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering mengirim ucapan. Mohon tunggu sebentar.' });
    }

    const inv = await resolveInvitationBySlug(slug);
    if (!inv || inv.status !== 'published' || !(await isOwnerActive(inv.ownerId))) {
      return res.status(404).json({ error: 'Undangan tidak aktif atau tidak ditemukan.' });
    }
    if (
      !checkRateLimit(`wish:${ip}:${inv.id}`, 6, 15 * 60 * 1000) ||
      !checkRateLimit(`wish-inv:${inv.id}`, 60, 15 * 60 * 1000)
    ) {
      return res.status(429).json({ error: 'Terlalu sering mengirim ucapan. Mohon tunggu sebentar.' });
    }
    if (inv.settings?.allowWishes === false) {
      return res.status(403).json({ error: 'Buku tamu untuk undangan ini sedang dinonaktifkan.' });
    }

    const guestName = asString(req.body?.guestName, 120);
    const message = asString(req.body?.message, 600);

    if (!guestName || !message) {
      return res.status(400).json({ error: 'Nama dan ucapan wajib diisi.' });
    }

    const wishCountSnap = await db.collection('wishes').where('invitationId', '==', inv.id).count().get();
    if ((wishCountSnap.data().count || 0) >= 1000) {
      return res.status(403).json({ error: 'Batas maksimal ucapan untuk undangan ini telah tercapai.' });
    }

    const isApproved = !inv.settings?.moderateWishes;
    const wishRef = await db.collection('wishes').add({
      invitationId: inv.id,
      ownerId: inv.ownerId,
      guestName,
      message,
      isApproved,
      createdAt: FieldValue.serverTimestamp(),
    });

    return res.status(201).json({
      ok: true,
      isApproved,
      wish: {
        id: wishRef.id,
        guestName,
        message,
        isApproved,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('POST wishes error:', err);
    return res.status(500).json({ error: 'Gagal mengirim ucapan.' });
  }
});

app.get('/api/media/:mediaId', async (req, res) => {
  try {
    if (!checkRateLimit(`pub-media:${getClientIp(req)}`, 240, 15 * 60 * 1000)) {
      return res.status(429).end();
    }
    const mediaId = asString(req.params.mediaId, 128);
    if (!mediaId || !/^[a-zA-Z0-9_-]{1,128}$/.test(mediaId)) {
      return res.status(404).end();
    }

    const mediaDoc = await db.collection('invitation_media').doc(mediaId).get();
    if (!mediaDoc.exists) return res.status(404).end();
    const media = mediaDoc.data();

    const invDoc = await db.collection('invitations').doc(media.invitationId).get();
    if (
      !invDoc.exists ||
      invDoc.data().status !== 'published' ||
      media.ownerId !== invDoc.data().ownerId ||
      !(await isOwnerActive(invDoc.data().ownerId))
    ) {
      return res.status(404).end();
    }

    const allowedMimes = new Set(['image/webp', 'image/jpeg', 'image/png']);
    const mimeType = allowedMimes.has(media.mimeType) ? media.mimeType : 'image/jpeg';
    const rawBase64 = typeof media.dataBase64 === 'string'
      ? media.dataBase64.replace(/^data:image\/[a-z+]+;base64,/, '')
      : '';
    const buffer = Buffer.from(rawBase64, 'base64');

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    return res.send(buffer);
  } catch (err) {
    console.error('GET /api/media error:', err);
    return res.status(500).end();
  }
});

app.get('/api/og/:slug', async (req, res) => {
  if (!checkRateLimit(`pub-og:${getClientIp(req)}`, 120, 15 * 60 * 1000)) {
    return res.status(429).end();
  }
  const defaultOgPath = path.join(__dirname, 'public', 'og-default.png');
  const sendFallback = () => {
    if (fs.existsSync(defaultOgPath)) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
      return res.sendFile(defaultOgPath);
    }
    return res.status(404).end();
  };

  try {
    const slug = normalizeSlug(req.params.slug);
    if (!isValidSlug(slug)) return sendFallback();
    const inv = await resolveInvitationBySlug(slug);
    if (!inv || inv.status !== 'published' || !inv.coverPhotoUrl || !(await isOwnerActive(inv.ownerId))) {
      return sendFallback();
    }

    const coverUrl = String(inv.coverPhotoUrl);
    if (coverUrl.startsWith('/api/media/')) {
      const mediaId = coverUrl.slice('/api/media/'.length).split('?')[0];
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(mediaId)) return sendFallback();
      const mediaDoc = await db.collection('invitation_media').doc(mediaId).get();
      if (!mediaDoc.exists) return sendFallback();
      const media = mediaDoc.data();
      if (media.ownerId !== inv.ownerId || media.invitationId !== inv.id) {
        return sendFallback();
      }
      const allowedMimes = new Set(['image/webp', 'image/jpeg', 'image/png']);
      const mimeType = allowedMimes.has(media.mimeType) ? media.mimeType : 'image/jpeg';
      const rawBase64 = typeof media.dataBase64 === 'string'
        ? media.dataBase64.replace(/^data:image\/[a-z+]+;base64,/, '')
        : '';
      const buf = Buffer.from(rawBase64, 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
      return res.send(buf);
    }

    // Do not 302-redirect unvalidated external URLs from /api/og/:slug
    return sendFallback();
  } catch (err) {
    console.error('GET /api/og error:', err);
    return sendFallback();
  }
});

// ========================
// AUTHENTICATED USER API
// ========================

app.get('/api/slugs/check', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`slug-check:${req.user.uid}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan pengecekan tautan.' });
    }
    const userSnap = await db.collection('users').doc(req.user.uid).get();
    if (!userSnap.exists || userSnap.data()?.isActive !== true) {
      return res.status(403).json({ error: 'Profil akun belum aktif atau sedang dinonaktifkan.' });
    }

    const raw = asString(req.query.slug, 100);
    const excludeId = asString(req.query.excludeId, 128);
    const slug = normalizeSlug(raw);

    if (!isValidSlug(slug)) {
      return res.json({
        slug,
        available: false,
        reason: RESERVED_SLUGS.has(slug)
          ? 'Nama tautan ini dicadangkan oleh sistem.'
          : 'Gunakan 4–80 karakter huruf kecil, angka, atau tanda hubung (-).',
      });
    }

    const snap = await db.collection('slugs').doc(slug).get();
    if (!snap.exists) {
      return res.json({ slug, available: true });
    }
    const existing = snap.data();
    if (excludeId && existing?.invitationId === excludeId && existing?.ownerId === req.user.uid) {
      return res.json({ slug, available: true });
    }
    return res.json({
      slug,
      available: false,
      reason: 'Tautan ini sudah digunakan oleh undangan lain.',
    });
  } catch (err) {
    console.error('GET /api/slugs/check error:', err);
    return res.status(500).json({ error: 'Gagal memeriksa ketersediaan tautan.' });
  }
});

// Validation helpers for server-enforced writes
const ALLOWED_CATEGORIES = new Set([
  'wedding', 'khitanan', 'tasyakuran', 'halal_bihalal', 'birthday',
  'aqiqah', 'pengajian', 'reunion', 'seminar', 'gathering', 'meeting', 'custom',
]);
const ALLOWED_SECTION_KEYS = new Set([
  'cover', 'hero', 'greeting', 'eventDetails', 'countdown',
  'location', 'story', 'gallery', 'rsvp', 'wishes', 'closing',
]);
const ALLOWED_FONT_KEYS = new Set(['ubuntu', 'jakarta', 'playfair', 'cormorant', 'amiri', 'great-vibes']);
const ALLOWED_ORNAMENT_KEYS = new Set(['none', 'floral', 'islamic-arch', 'geometric-gold', 'batik-frame', 'confetti']);
const ALLOWED_ANIMATION_KEYS = new Set(['none', 'fade', 'fade-up', 'zoom']);
const ALLOWED_LAYOUT_KEYS = new Set(['clean', 'centered', 'framed', 'card']);
const ALLOWED_BG_MODES = new Set(['solid', 'gradient', 'image']);
const EVENT_FIELD_LIMITS = {
  groomName: 120, groomParents: 200, brideName: 120, brideParents: 200,
  akadDate: 30, akadTime: 60, receptionDate: 30, receptionTime: 60,
  childName: 120, childNickname: 60, parentsName: 200, birthInfo: 160,
  familyName: 140, syukuranType: 120, eventPurpose: 800, familyMessage: 800,
  organizerName: 140, theme: 140, agenda: 1000, celebrantName: 120,
  ageTurning: 40, hostName: 140, dressCode: 120, speakerName: 200,
  topic: 160, subtitle: 120, date: 30, time: 60, venueName: 150,
  venueAddress: 400, mapsUrl: 500, story: 1000, quote: 500,
  additionalInfo: 500, greeting: 600, closing: 600,
};
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const HTTPS_URL_RE = /^https:\/\/[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+(:[0-9]{1,5})?(\/.*)?$/;
const GOOGLE_MAPS_RE = /^https:\/\/(((www\.)?google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})\/maps(\/.*|\?.*)?)|(maps\.google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})(\/.*|\?.*)?)|(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+(\?.*)?)|(goo\.gl\/maps\/[A-Za-z0-9_-]+(\?.*)?))$/;

function isHttpsUrl(val) {
  if (typeof val !== 'string' || val.length > 2048 || !HTTPS_URL_RE.test(val)) return false;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' && !u.username && !u.password;
  } catch {
    return false;
  }
}

function isGoogleMapsUrl(val) {
  if (typeof val !== 'string' || val.length > 500 || !GOOGLE_MAPS_RE.test(val)) return false;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port;
  } catch {
    return false;
  }
}

function generateServerGuestCode(existingSet, length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let out = '';
    for (let i = 0; i < length; i += 1) {
      out += chars[randomInt(0, chars.length)];
    }
    if (!existingSet.has(out)) {
      existingSet.add(out);
      return out;
    }
  }
  throw Object.assign(new Error('Gagal menghasilkan kode tamu unik. Silakan coba lagi.'), { status: 500 });
}

function sanitizeEventData(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 30 || !Object.prototype.hasOwnProperty.call(EVENT_FIELD_LIMITS, k)) continue;
    const str = asString(v, EVENT_FIELD_LIMITS[k]);
    if (k === 'mapsUrl' && str && !isGoogleMapsUrl(str)) {
      continue;
    }
    out[k] = str;
    count += 1;
  }
  return out;
}

function sanitizeDesignSettings(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const hex = (v, fb) => (typeof v === 'string' && HEX_COLOR_RE.test(v) ? v : fb);
  const bgUrl = typeof src.backgroundImageUrl === 'string' && isHttpsUrl(src.backgroundImageUrl.trim())
    ? src.backgroundImageUrl.trim()
    : '';
  const musicUrl = typeof src.musicUrl === 'string' && isHttpsUrl(src.musicUrl.trim())
    ? src.musicUrl.trim()
    : '';
  return {
    primaryColor: hex(src.primaryColor, '#e95420'),
    accentColor: hex(src.accentColor, '#77216f'),
    backgroundColor: hex(src.backgroundColor, '#1e1e1e'),
    surfaceColor: hex(src.surfaceColor, '#2c2c2c'),
    textColor: hex(src.textColor, '#f7f7f7'),
    backgroundMode: ALLOWED_BG_MODES.has(src.backgroundMode) ? src.backgroundMode : 'gradient',
    backgroundImageUrl: bgUrl,
    fontHeading: ALLOWED_FONT_KEYS.has(src.fontHeading) ? src.fontHeading : 'ubuntu',
    fontBody: ALLOWED_FONT_KEYS.has(src.fontBody) ? src.fontBody : 'ubuntu',
    fontScale: ['compact', 'normal', 'large'].includes(src.fontScale) ? src.fontScale : 'normal',
    ornament: ALLOWED_ORNAMENT_KEYS.has(src.ornament) ? src.ornament : 'none',
    animation: ALLOWED_ANIMATION_KEYS.has(src.animation) ? src.animation : 'fade-up',
    layoutVariant: ALLOWED_LAYOUT_KEYS.has(src.layoutVariant) ? src.layoutVariant : 'centered',
    musicUrl,
  };
}

function sanitizeSections(raw) {
  const fallback = Array.from(ALLOWED_SECTION_KEYS);
  if (!Array.isArray(raw)) return fallback;
  const filtered = [];
  for (const item of raw) {
    if (typeof item === 'string' && ALLOWED_SECTION_KEYS.has(item) && !filtered.includes(item)) {
      filtered.push(item);
    }
    if (filtered.length >= 11) break;
  }
  return filtered.length > 0 ? filtered : fallback;
}

function sanitizeEnabledSections(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  for (const k of ALLOWED_SECTION_KEYS) {
    out[k] = src[k] !== false;
  }
  return out;
}

function sanitizeSettings(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    allowRsvp: src.allowRsvp !== false,
    allowWishes: src.allowWishes !== false,
    moderateWishes: Boolean(src.moderateWishes),
    showGuestbookPublic: src.showGuestbookPublic !== false,
    whatsappMessage: asString(src.whatsappMessage, 2000),
  };
}

function hasValidImageMagicBytes(buf, mimeType) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return false;
  if (mimeType === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

app.post('/api/invitations', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`inv-create:${req.user.uid}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering membuat undangan. Mohon tunggu sebentar.' });
    }
    await ensureDefaultTemplates();
    const title = asString(req.body?.title, 160);
    const category = asString(req.body?.category, 40);
    const slug = normalizeSlug(asString(req.body?.slug, 100) || title);
    const templateId = asString(req.body?.templateId, 64) || 'tpl-minimalist';
    const status = req.body?.status === 'published' ? 'published' : 'draft';
    const rawCover = asString(req.body?.coverPhotoUrl, 2048);
    const coverPhotoUrl = isHttpsUrl(rawCover) ? rawCover : '';

    if (!title) return res.status(400).json({ error: 'Judul undangan wajib diisi.' });
    if (!ALLOWED_CATEGORIES.has(category)) return res.status(400).json({ error: 'Kategori acara tidak valid.' });
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(templateId)) return res.status(400).json({ error: 'Template tidak valid.' });
    if (!isValidSlug(slug)) {
      return res.status(400).json({
        error: RESERVED_SLUGS.has(slug)
          ? 'Nama tautan ini dicadangkan oleh sistem.'
          : 'Slug harus 4–80 karakter (huruf kecil, angka, dan tanda hubung).',
      });
    }

    const invRef = db.collection('invitations').doc();
    const uid = req.user.uid;

    await db.runTransaction(async (tx) => {
      const userRef = db.collection('users').doc(uid);
      const tplRef = db.collection('templates').doc(templateId);
      const settingsRef = db.collection('platform_settings').doc('general');
      const existingQuery = db.collection('invitations').where('ownerId', '==', uid);
      const slugRef = db.collection('slugs').doc(slug);

      const [userSnap, tplSnap, settingsSnap, existingSnap, slugSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(tplRef),
        tx.get(settingsRef),
        tx.get(existingQuery),
        tx.get(slugRef),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan oleh administrator.'), { status: 403 });
      }
      if (!tplSnap.exists || tplSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Template yang dipilih tidak tersedia atau tidak aktif.'), { status: 400 });
      }

      const cfg = settingsSnap.exists ? settingsSnap.data() : DEFAULT_SETTINGS;
      const disabledCats = Array.isArray(cfg.disabledCategories) ? cfg.disabledCategories : [];
      if (disabledCats.includes(category)) {
        throw Object.assign(new Error('Kategori acara ini sedang dinonaktifkan.'), { status: 403 });
      }
      const maxFree = Number(cfg.maxFreeInvitations) || DEFAULT_SETTINGS.maxFreeInvitations;
      if (existingSnap.size >= maxFree) {
        throw Object.assign(new Error(`Batas maksimal ${maxFree} undangan per akun telah tercapai.`), { status: 403 });
      }
      if (slugSnap.exists) {
        throw Object.assign(new Error('Tautan tersebut sudah digunakan. Silakan pilih nama lain.'), { status: 409 });
      }

      const now = FieldValue.serverTimestamp();
      tx.set(slugRef, {
        invitationId: invRef.id,
        ownerId: uid,
        createdAt: now,
      });
      tx.set(invRef, {
        ownerId: uid,
        title,
        category,
        slug,
        templateId,
        status,
        eventData: sanitizeEventData(req.body?.eventData),
        designSettings: sanitizeDesignSettings(req.body?.designSettings),
        sections: sanitizeSections(req.body?.sections),
        enabledSections: sanitizeEnabledSections(req.body?.enabledSections),
        settings: sanitizeSettings(req.body?.settings),
        coverPhotoUrl,
        viewsCount: 0,
        publishedAt: status === 'published' ? now : null,
        createdAt: now,
        updatedAt: now,
      });
    });

    return res.status(201).json({ ok: true, id: invRef.id, slug });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/invitations error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal membuat undangan.' });
  }
});

app.post('/api/invitations/:id/media', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`media-upload:${req.user.uid}`, 40, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering mengunggah foto. Mohon tunggu sebentar.' });
    }
    const invitationId = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(invitationId)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }

    const kind = ['cover', 'gallery', 'bg'].includes(req.body?.kind) ? req.body.kind : 'gallery';
    const mimeType = ['image/webp', 'image/jpeg', 'image/png'].includes(req.body?.mimeType)
      ? req.body.mimeType
      : '';
    const rawB64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
    const caption = asString(req.body?.caption, 200);
    const sortOrder = Math.max(0, Math.min(1000, Math.floor(Number(req.body?.sortOrder) || 0)));
    const setAsCover = Boolean(req.body?.setAsCover || kind === 'cover');

    if (
      !mimeType ||
      !rawB64 ||
      rawB64.length > 180000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(rawB64)
    ) {
      return res.status(400).json({ error: 'Format atau ukuran foto tidak valid (maks. ~130 KB).' });
    }

    const buf = Buffer.from(rawB64, 'base64');
    if (buf.length === 0 || buf.length > 135000 || !hasValidImageMagicBytes(buf, mimeType)) {
      return res.status(400).json({ error: 'Berkas yang diunggah bukan gambar valid.' });
    }
    const canonicalBase64 = buf.toString('base64');

    const uid = req.user.uid;
    const mediaRef = db.collection('invitation_media').doc();
    const url = `/api/media/${mediaRef.id}`;

    await db.runTransaction(async (tx) => {
      const [userSnap, invSnap, mediaSnap] = await Promise.all([
        tx.get(db.collection('users').doc(uid)),
        tx.get(db.collection('invitations').doc(invitationId)),
        tx.get(db.collection('invitation_media').where('invitationId', '==', invitationId)),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan.'), { status: 403 });
      }
      if (!invSnap.exists || invSnap.data()?.ownerId !== uid) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }
      if (mediaSnap.size >= 20) {
        throw Object.assign(new Error('Batas maksimal 20 foto per undangan telah tercapai.'), { status: 403 });
      }

      const now = FieldValue.serverTimestamp();
      tx.set(mediaRef, {
        invitationId,
        ownerId: uid,
        kind,
        mimeType,
        dataBase64: canonicalBase64,
        caption,
        sortOrder,
        createdAt: now,
      });
      if (setAsCover) {
        tx.update(db.collection('invitations').doc(invitationId), {
          coverPhotoUrl: url,
          updatedAt: now,
        });
      }
    });

    return res.status(201).json({
      ok: true,
      id: mediaRef.id,
      url,
      media: {
        id: mediaRef.id,
        invitationId,
        ownerId: uid,
        kind,
        mimeType,
        dataBase64: canonicalBase64,
        caption,
        sortOrder,
      },
    });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/invitations/:id/media error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal mengunggah foto.' });
  }
});

app.post('/api/invitations/:id/guests', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`guest-add:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering menambahkan tamu. Mohon tunggu sebentar.' });
    }
    const invitationId = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(invitationId)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }

    const rawGuests = req.body?.guests;
    if (!Array.isArray(rawGuests) || rawGuests.length === 0 || rawGuests.length > 150) {
      return res.status(400).json({ error: 'Daftar tamu harus berupa array berisi 1–150 baris.' });
    }

    const cleanGuests = [];
    for (const row of rawGuests) {
      const guestName = asString(row?.guestName, 120);
      if (!guestName) continue;
      cleanGuests.push({
        guestName,
        phone: asString(row?.phone, 30),
        note: asString(row?.note, 200),
      });
    }
    if (cleanGuests.length === 0) {
      return res.status(400).json({ error: 'Tidak ada nama tamu yang valid.' });
    }

    const uid = req.user.uid;
    let addedCount = 0;

    await db.runTransaction(async (tx) => {
      const [userSnap, invSnap, existingGuestsSnap] = await Promise.all([
        tx.get(db.collection('users').doc(uid)),
        tx.get(db.collection('invitations').doc(invitationId)),
        tx.get(db.collection('guests').where('invitationId', '==', invitationId)),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan.'), { status: 403 });
      }
      if (!invSnap.exists || invSnap.data()?.ownerId !== uid) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }
      if (existingGuestsSnap.size + cleanGuests.length > 500) {
        throw Object.assign(new Error('Batas maksimal 500 tamu per undangan telah tercapai.'), { status: 403 });
      }

      const existingCodes = new Set(
        existingGuestsSnap.docs.map((d) => String(d.data()?.guestCode || '').toUpperCase())
      );
      const now = FieldValue.serverTimestamp();
      for (const g of cleanGuests) {
        const guestCode = generateServerGuestCode(existingCodes, 8);
        const ref = db.collection('guests').doc(`${invitationId}_${guestCode}`);
        tx.create(ref, {
          invitationId,
          ownerId: uid,
          guestName: g.guestName,
          guestCode,
          phone: g.phone,
          note: g.note,
          attendanceStatus: 'pending',
          numberOfGuests: 0,
          createdAt: now,
        });
        addedCount += 1;
      }
    });

    return res.status(201).json({ ok: true, addedCount });
  } catch (err) {
    if (err?.code === 6 || /ALREADY_EXISTS/i.test(String(err?.message || ''))) {
      return res.status(409).json({ error: 'Terjadi bentrok kode tamu. Silakan coba lagi.' });
    }
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/invitations/:id/guests error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal menambahkan tamu.' });
  }
});

app.post('/api/slugs/claim', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`slug-claim:${req.user.uid}`, 20, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering mengubah tautan. Mohon tunggu sebentar.' });
    }
    const slug = normalizeSlug(asString(req.body?.slug, 100));
    const invitationId = asString(req.body?.invitationId, 128);

    if (!isValidSlug(slug)) {
      return res.status(400).json({
        error: RESERVED_SLUGS.has(slug)
          ? 'Nama tautan ini dicadangkan oleh sistem.'
          : 'Slug harus 4–80 karakter (huruf kecil, angka, dan tanda hubung).',
      });
    }
    if (!invitationId || !/^[a-zA-Z0-9_-]{1,128}$/.test(invitationId)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }

    await db.runTransaction(async (tx) => {
      const userRef = db.collection('users').doc(req.user.uid);
      const invRef = db.collection('invitations').doc(invitationId);
      const slugRef = db.collection('slugs').doc(slug);

      // All reads MUST execute before any writes in Firestore transactions
      const [userSnap, invSnap, slugSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(invRef),
        tx.get(slugRef),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan.'), { status: 403 });
      }
      if (!invSnap.exists || invSnap.data()?.ownerId !== req.user.uid) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }

      const currentSlug = String(invSnap.data()?.slug || '');
      let prevSnap = null;
      let prevRef = null;
      if (currentSlug && currentSlug !== slug) {
        prevRef = db.collection('slugs').doc(currentSlug);
        prevSnap = await tx.get(prevRef);
      }

      if (slugSnap.exists) {
        const current = slugSnap.data();
        if (current?.invitationId !== invitationId || current?.ownerId !== req.user.uid) {
          throw Object.assign(new Error('Tautan tersebut sudah digunakan. Silakan pilih nama lain.'), { status: 409 });
        }
      }

      const now = FieldValue.serverTimestamp();
      if (!slugSnap.exists) {
        tx.set(slugRef, {
          invitationId,
          ownerId: req.user.uid,
          createdAt: now,
        });
      }
      if (
        prevRef &&
        prevSnap?.exists &&
        prevSnap.data()?.invitationId === invitationId &&
        prevSnap.data()?.ownerId === req.user.uid
      ) {
        tx.delete(prevRef);
      }
      tx.update(invRef, {
        slug,
        updatedAt: now,
      });
    });

    return res.json({ ok: true, slug });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/slugs/claim error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal mengklaim tautan undangan.' });
  }
});

app.delete('/api/invitations/:id/cascade', requireAuth, async (req, res) => {
  try {
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }

    const [userSnap, invSnap] = await Promise.all([
      db.collection('users').doc(req.user.uid).get(),
      db.collection('invitations').doc(id).get(),
    ]);
    if (!userSnap.exists || userSnap.data()?.isActive !== true) {
      return res.status(403).json({ error: 'Profil akun belum aktif atau sedang dinonaktifkan.' });
    }
    if (!invSnap.exists || invSnap.data()?.ownerId !== req.user.uid) {
      return res.status(404).json({ error: 'Undangan tidak ditemukan atau tidak dapat diakses.' });
    }

    await deleteInvitationCascade(id);
    return res.json({ ok: true });
  } catch (err) {
    console.error('DELETE cascade error:', err);
    return res.status(500).json({ error: 'Gagal menghapus undangan beserta datanya.' });
  }
});

app.delete('/api/account', requireAuth, async (req, res) => {
  try {
    const uid = req.user.uid;
    const userRef = db.collection('users').doc(uid);

    await db.runTransaction(async (tx) => {
      const uSnap = await tx.get(userRef);
      if (!uSnap.exists || uSnap.data()?.isActive !== true) {
        throw Object.assign(
          new Error('Akun tidak aktif tidak dapat dihapus secara mandiri. Hubungi administrator platform.'),
          { status: 403 }
        );
      }
      tx.update(userRef, {
        isActive: false,
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    const invSnap = await db.collection('invitations').where('ownerId', '==', uid).get();
    for (const d of invSnap.docs) {
      await deleteInvitationCascade(d.id);
    }
    await Promise.all([
      deleteByField('slugs', 'ownerId', uid),
      deleteByField('invitation_media', 'ownerId', uid),
      deleteByField('guests', 'ownerId', uid),
      deleteByField('rsvps', 'ownerId', uid),
      deleteByField('wishes', 'ownerId', uid),
    ]);
    await userRef.delete();

    let authDeleted = false;
    try {
      await adminAuth.deleteUser(uid);
      authDeleted = true;
    } catch (authErr) {
      console.warn('adminAuth.deleteUser skipped/failed:', authErr?.message || authErr);
    }

    return res.json({ ok: true, authDeleted });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('DELETE /api/account error:', err?.message || err);
    return res.status(status).json({
      error: status < 500 ? err.message : 'Gagal menghapus akun dan seluruh data Anda.',
    });
  }
});

// ========================
// ADMIN API
// ========================

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await Promise.all([ensureDefaultTemplates(), ensurePlatformSettings()]);
    const [usersSnap, invSnap, rsvpsCountSnap, wishesCountSnap, logsSnap] = await Promise.all([
      db.collection('users').select('name', 'email', 'photoURL', 'organization', 'isActive', 'createdAt').get(),
      db.collection('invitations').select('ownerId', 'status', 'viewsCount').get(),
      db.collection('rsvps').count().get(),
      db.collection('wishes').count().get(),
      db.collection('admin_audit_logs').orderBy('createdAt', 'desc').limit(50).get(),
    ]);

    const invCountByUser = {};
    const statusCounts = { draft: 0, published: 0, archived: 0, expired: 0 };
    let totalViews = 0;

    for (const doc of invSnap.docs) {
      const d = doc.data();
      const owner = d.ownerId || 'unknown';
      invCountByUser[owner] = (invCountByUser[owner] || 0) + 1;
      const st = d.status || 'draft';
      if (st in statusCounts) statusCounts[st] += 1;
      totalViews += Number(d.viewsCount) || 0;
    }

    const users = usersSnap.docs
      .map((doc) => {
        const u = doc.data();
        return {
          uid: doc.id,
          name: u.name || 'Pengguna',
          email: u.email || '',
          photoURL: u.photoURL || '',
          organization: u.organization || '',
          isActive: u.isActive !== false,
          invitationsCount: invCountByUser[doc.id] || 0,
          createdAt: toIso(u.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const auditLogs = logsSnap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: toIso(doc.data().createdAt),
    }));

    return res.json({
      stats: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.isActive).length,
        totalInvitations: invSnap.size,
        statusCounts,
        totalViews,
        totalRsvps: rsvpsCountSnap.data().count || 0,
        totalWishes: wishesCountSnap.data().count || 0,
      },
      users,
      auditLogs,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return res.status(500).json({ error: 'Gagal memuat ringkasan platform.' });
  }
});

app.post('/api/admin/users/:uid/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const targetUid = asString(req.params.uid, 128);
    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({ error: 'Field isActive harus berupa boolean.' });
    }
    const isActive = req.body.isActive;
    const reason = asString(req.body?.reason, 300);

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
      return res.status(400).json({ error: 'UID pengguna tidak valid.' });
    }
    if (targetUid === req.user.uid) {
      return res.status(400).json({ error: 'Administrator tidak dapat menonaktifkan akun sendiri.' });
    }

    const userRef = db.collection('users').doc(targetUid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    const batch = db.batch();
    const now = FieldValue.serverTimestamp();
    batch.update(userRef, {
      isActive,
      updatedAt: now,
    });
    batch.set(db.collection('admin_audit_logs').doc(), {
      actorEmail: req.user.email,
      action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      targetType: 'user',
      targetId: targetUid,
      detail: `${isActive ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${userSnap.data()?.email || targetUid}${reason ? ` — ${reason}` : ''}`.slice(0, 500),
      createdAt: now,
    });
    await batch.commit();

    if (!isActive) {
      const userInvSnap = await db.collection('invitations').where('ownerId', '==', targetUid).get();
      const publishedDocs = userInvSnap.docs.filter((d) => d.data()?.status === 'published');
      for (let i = 0; i < publishedDocs.length; i += 400) {
        const invBatch = db.batch();
        for (const d of publishedDocs.slice(i, i + 400)) {
          invBatch.update(d.ref, { status: 'archived', updatedAt: FieldValue.serverTimestamp() });
        }
        await invBatch.commit();
      }
    }

    let authSyncOk = false;
    try {
      await adminAuth.updateUser(targetUid, { disabled: !isActive });
      if (!isActive) {
        await adminAuth.revokeRefreshTokens(targetUid);
      }
      authSyncOk = true;
    } catch (authErr) {
      console.warn('adminAuth.updateUser/revokeRefreshTokens skipped/failed:', authErr?.message || authErr);
    }

    return res.json({ ok: true, uid: targetUid, isActive, authSyncOk });
  } catch (err) {
    console.error('POST /api/admin/users/:uid/status error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui status pengguna.' });
  }
});

app.post('/api/admin/templates', requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = asString(req.body?.name, 80);
    const description = asString(req.body?.description, 300);
    const styleKey = normalizeSlug(asString(req.body?.styleKey, 60) || name).slice(0, 40) || 'custom';
    const id = `tpl-${styleKey}`;
    const rawCats = Array.isArray(req.body?.categories) ? req.body.categories : [];
    const categories = Array.from(
      new Set(rawCats.filter((c) => typeof c === 'string' && ALLOWED_CATEGORIES.has(c)))
    ).slice(0, 20);
    const configuration = sanitizeDesignSettings(req.body?.configuration);

    if (!name) return res.status(400).json({ error: 'Nama template wajib diisi.' });

    const tplRef = db.collection('templates').doc(id);
    if ((await tplRef.get()).exists) {
      return res.status(409).json({ error: 'Template dengan nama/gaya tersebut sudah ada.' });
    }

    const batch = db.batch();
    const now = FieldValue.serverTimestamp();
    batch.create(tplRef, {
      name,
      styleKey,
      description: description || 'Template undangan kustom.',
      categories: categories.length > 0 ? categories : ['wedding', 'custom'],
      configuration,
      isActive: true,
      createdAt: now,
    });
    batch.set(db.collection('admin_audit_logs').doc(), {
      actorEmail: req.user.email,
      action: 'CREATE_TEMPLATE',
      targetType: 'template',
      targetId: id,
      detail: `Menambahkan template baru: ${name}`.slice(0, 500),
      createdAt: now,
    });
    await batch.commit();

    return res.status(201).json({ ok: true, id });
  } catch (err) {
    if (err?.code === 6 || /ALREADY_EXISTS/i.test(String(err?.message || ''))) {
      return res.status(409).json({ error: 'Template dengan nama/gaya tersebut sudah ada.' });
    }
    console.error('POST /api/admin/templates error:', err);
    return res.status(500).json({ error: 'Gagal menambahkan template.' });
  }
});

app.patch('/api/admin/templates/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID template tidak valid.' });
    }
    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({ error: 'Field isActive harus berupa boolean.' });
    }
    const tplRef = db.collection('templates').doc(id);
    const tplSnap = await tplRef.get();
    if (!tplSnap.exists) {
      return res.status(404).json({ error: 'Template tidak ditemukan.' });
    }
    const isActive = req.body.isActive;
    const batch = db.batch();
    batch.update(tplRef, { isActive });
    batch.set(db.collection('admin_audit_logs').doc(), {
      actorEmail: req.user.email,
      action: isActive ? 'ENABLE_TEMPLATE' : 'DISABLE_TEMPLATE',
      targetType: 'template',
      targetId: id,
      detail: `${isActive ? 'Mengaktifkan' : 'Menonaktifkan'} template ${tplSnap.data()?.name || id}`.slice(0, 500),
      createdAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();
    return res.json({ ok: true, id, isActive });
  } catch (err) {
    console.error('PATCH /api/admin/templates/:id error:', err);
    return res.status(500).json({ error: 'Gagal memperbarui template.' });
  }
});

app.put('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const appName = asString(req.body?.appName, 80) || 'e-invitation';
    const tagline = asString(req.body?.tagline, 200);
    const supportText = asString(req.body?.supportText, 400);
    const maxFreeInvitations = Math.max(1, Math.min(1000, Math.floor(Number(req.body?.maxFreeInvitations) || 10)));
    const rawDisabled = Array.isArray(req.body?.disabledCategories) ? req.body.disabledCategories : [];
    const disabledCategories = Array.from(
      new Set(rawDisabled.filter((c) => typeof c === 'string' && ALLOWED_CATEGORIES.has(c)))
    ).slice(0, 20);

    const batch = db.batch();
    const now = FieldValue.serverTimestamp();
    batch.set(db.collection('platform_settings').doc('general'), {
      appName,
      tagline,
      supportText,
      maxFreeInvitations,
      disabledCategories,
      updatedAt: now,
    });
    batch.set(db.collection('admin_audit_logs').doc(), {
      actorEmail: req.user.email,
      action: 'UPDATE_SETTINGS',
      targetType: 'platform_settings',
      targetId: 'general',
      detail: `Memperbarui pengaturan platform (batas undangan: ${maxFreeInvitations}, kategori nonaktif: ${disabledCategories.length})`.slice(0, 500),
      createdAt: now,
    });
    await batch.commit();

    return res.json({ ok: true });
  } catch (err) {
    console.error('PUT /api/admin/settings error:', err);
    return res.status(500).json({ error: 'Gagal menyimpan pengaturan platform.' });
  }
});

// Unknown API routes return JSON 404
app.all('/api/*', (_req, res) => {
  return res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

// ========================
// STATIC FILES & SSR OG
// ========================

const distDir = path.join(__dirname, 'dist');
const publicDir = path.join(__dirname, 'public');

function sendFirstExisting(res, candidates) {
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) return res.sendFile(filePath);
  }
  return res.status(404).end();
}

app.get('/sw.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Service-Worker-Allowed', '/');
  return sendFirstExisting(res, [path.join(distDir, 'sw.js'), path.join(publicDir, 'sw.js')]);
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return sendFirstExisting(res, [
    path.join(distDir, 'manifest.webmanifest'),
    path.join(publicDir, 'manifest.webmanifest'),
  ]);
});

app.get('/robots.txt', (_req, res) => {
  const robots = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /dashboard',
    'Disallow: /dashboard/',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /preview/',
    'Disallow: /login',
    'Disallow: /register',
    '',
    `Sitemap: ${CANONICAL_BASE_URL}/sitemap.xml`,
    '',
  ].join('\n');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.send(robots);
});

app.get('/sitemap.xml', async (req, res) => {
  if (!checkRateLimit(`pub-sitemap:${getClientIp(req)}`, 60, 15 * 60 * 1000)) {
    return res.status(429).send('Too many requests');
  }
  try {
    const invSnap = await db
      .collection('invitations')
      .where('status', '==', 'published')
      .select('slug', 'updatedAt', 'publishedAt', 'ownerId')
      .limit(200)
      .get();

    const uniqueOwnerIds = Array.from(
      new Set(invSnap.docs.map((d) => String(d.data()?.ownerId || '')).filter(Boolean))
    );
    const activeOwners = new Set();
    if (uniqueOwnerIds.length > 0) {
      const ownerRefs = uniqueOwnerIds.map((uid) => db.collection('users').doc(uid));
      const ownerSnaps = await db.getAll(...ownerRefs);
      for (const s of ownerSnaps) {
        if (s.exists && s.data()?.isActive === true) {
          activeOwners.add(s.id);
        }
      }
    }

    const urls = [
      {
        loc: `${CANONICAL_BASE_URL}/`,
        lastmod: new Date().toISOString().slice(0, 10),
        changefreq: 'weekly',
        priority: '1.0',
      },
    ];

    for (const d of invSnap.docs) {
      const data = d.data() || {};
      const slug = normalizeSlug(data.slug || '');
      if (!isValidSlug(slug) || !activeOwners.has(String(data.ownerId || ''))) continue;
      const isoDate = toIso(data.updatedAt) || toIso(data.publishedAt) || '';
      urls.push({
        loc: `${CANONICAL_BASE_URL}/${encodeURIComponent(slug)}`,
        lastmod: isoDate ? isoDate.slice(0, 10) : '',
        changefreq: 'weekly',
        priority: '0.7',
      });
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((u) => {
        const parts = [`  <url>`, `    <loc>${escapeHtml(u.loc)}</loc>`];
        if (u.lastmod) parts.push(`    <lastmod>${escapeHtml(u.lastmod)}</lastmod>`);
        parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
        parts.push(`    <priority>${u.priority}</priority>`);
        parts.push(`  </url>`);
        return parts.join('\n');
      }),
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.send(xml);
  } catch (err) {
    console.error('GET /sitemap.xml error:', err);
    const fallbackXml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      `  <url><loc>${CANONICAL_BASE_URL}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
      '</urlset>',
    ].join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.send(fallbackXml);
  }
});

if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir, { index: false, maxAge: '1h' }));
}
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
}

function readIndexHtml() {
  const distIndex = path.join(distDir, 'index.html');
  if (fs.existsSync(distIndex)) return fs.readFileSync(distIndex, 'utf8');
  const rootIndex = path.join(__dirname, 'index.html');
  if (fs.existsSync(rootIndex)) return fs.readFileSync(rootIndex, 'utf8');
  return '<!doctype html><html><head><title>e-invitation</title></head><body><div id="root"></div></body></html>';
}

function injectOgMeta(html, meta) {
  const robotsValue = meta.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const jsonLdScript = meta.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  const block = [
    '<!-- OG_META_START -->',
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtml(robotsValue)}" />`,
    meta.canonical ? `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />` : '',
    `<meta property="og:site_name" content="e-invitation" />`,
    `<meta property="og:locale" content="id_ID" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    meta.url ? `<meta property="og:url" content="${escapeHtml(meta.url)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
    jsonLdScript,
    '<!-- OG_META_END -->',
  ]
    .filter(Boolean)
    .join('\n    ');

  return html.replace(/<!-- OG_META_START -->[\s\S]*?<!-- OG_META_END -->/, () => block);
}

app.get('/:slug', async (req, res, next) => {
  const rawSlug = req.params.slug || '';
  if (
    !rawSlug ||
    rawSlug.includes('.') ||
    RESERVED_SLUGS.has(rawSlug.toLowerCase())
  ) {
    return next();
  }

  if (!checkRateLimit(`pub-ssr:${getClientIp(req)}`, 120, 15 * 60 * 1000)) {
    return res.status(429).send('Terlalu banyak permintaan. Silakan coba beberapa saat lagi.');
  }

  try {
    const slug = normalizeSlug(rawSlug);
    const inv = isValidSlug(slug) ? await resolveInvitationBySlug(slug) : null;
    const rawHost = String(req.get('host') || '');
    const safeHost = /^[a-zA-Z0-9.-]+(:[0-9]{1,5})?$/.test(rawHost) ? rawHost : '';
    const safeProto = req.protocol === 'http' || req.protocol === 'https' ? req.protocol : 'https';
    const configuredBase = typeof process.env.PUBLIC_BASE_URL === 'string' && isHttpsUrl(process.env.PUBLIC_BASE_URL)
      ? process.env.PUBLIC_BASE_URL.replace(/\/+$/, '')
      : '';
    const origin = configuredBase || (safeHost ? `${safeProto}://${safeHost}` : CANONICAL_BASE_URL);
    const baseHtml = readIndexHtml();

    if (!inv) {
      return res.status(404).send(
        injectOgMeta(baseHtml, {
          title: 'e-invitation | Undangan Tidak Ditemukan',
          description: 'Tautan undangan yang Anda buka tidak tersedia atau belum dipublikasikan.',
          image: origin ? `${origin}/og-default.png` : '/og-default.png',
          url: origin ? `${origin}/${encodeURIComponent(slug)}` : '',
          robots: 'noindex, nofollow',
        })
      );
    }

    if (inv.status === 'archived' || inv.status === 'expired') {
      return res.status(410).send(
        injectOgMeta(baseHtml, {
          title: 'e-invitation | Undangan Tidak Aktif',
          description:
            inv.status === 'archived'
              ? 'Undangan ini telah diarsipkan oleh penyelenggara.'
              : 'Masa aktif undangan ini telah berakhir.',
          image: origin ? `${origin}/og-default.png` : '/og-default.png',
          url: origin ? `${origin}/${encodeURIComponent(slug)}` : '',
          robots: 'noindex, nofollow',
        })
      );
    }

    if (inv.status !== 'published' || !(await isOwnerActive(inv.ownerId))) {
      return res.status(404).send(
        injectOgMeta(baseHtml, {
          title: 'e-invitation | Undangan Tidak Ditemukan',
          description: 'Tautan undangan yang Anda buka tidak tersedia atau belum dipublikasikan.',
          image: origin ? `${origin}/og-default.png` : '/og-default.png',
          url: origin ? `${origin}/${encodeURIComponent(slug)}` : '',
          robots: 'noindex, nofollow',
        })
      );
    }

    const toName = asString(req.query.to, 80);
    const title = toName ? `e-invitation | ${inv.title} (Untuk ${toName})` : `e-invitation | ${inv.title}`;
    const description = buildPublicSummary(inv) || 'Buka undangan digital untuk melihat detail acara, lokasi, dan konfirmasi kehadiran.';
    const ogImage = origin ? `${origin}/api/og/${encodeURIComponent(slug)}` : `/api/og/${encodeURIComponent(slug)}`;
    const canonical = `${CANONICAL_BASE_URL}/${encodeURIComponent(slug)}`;
    const ed = inv.eventData || {};
    const startDate = asString(ed.receptionDate || ed.date || ed.akadDate || '', 40);
    const venueName = asString(ed.venueName || '', 150);
    const venueAddress = asString(ed.venueAddress || '', 400);
    const eventJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: inv.title,
      description,
      url: canonical,
      image: ogImage,
    };
    if (startDate) eventJsonLd.startDate = startDate;
    if (venueName) {
      eventJsonLd.location = {
        '@type': 'Place',
        name: venueName,
        ...(venueAddress ? { address: venueAddress } : {}),
      };
    }

    return res.send(
      injectOgMeta(baseHtml, {
        title,
        description,
        image: ogImage,
        url: canonical,
        canonical,
        robots: 'index, follow, max-image-preview:large',
        jsonLd: eventJsonLd,
      })
    );
  } catch (err) {
    console.error('SSR OG error:', err);
    return next();
  }
});

function getPrivateRouteTitle(reqPath) {
  if (reqPath === '/login') return 'e-invitation | Login';
  if (reqPath === '/register') return 'e-invitation | Daftar';
  if (reqPath === '/dashboard') return 'e-invitation | Dashboard';
  if (reqPath === '/dashboard/invitations') return 'e-invitation | Daftar Undangan';
  if (reqPath === '/dashboard/create') return 'e-invitation | Buat Undangan';
  if (reqPath === '/dashboard/settings') return 'e-invitation | Pengaturan Profil';
  if (/^\/dashboard\/invitations\/[^/]+\/edit$/.test(reqPath)) return 'e-invitation | Edit Undangan';
  if (/^\/dashboard\/invitations\/[^/]+\/guests$/.test(reqPath)) return 'e-invitation | Kelola Tamu';
  if (/^\/dashboard\/invitations\/[^/]+\/rsvp$/.test(reqPath)) return 'e-invitation | RSVP & Ucapan';
  if (reqPath === '/admin') return 'e-invitation | Admin';
  if (reqPath.startsWith('/preview/')) return 'e-invitation | Pratinjau Undangan';
  return 'e-invitation | Undangan Digital';
}

app.get('*', (req, res) => {
  if (req.path === '/') {
    return res.send(readIndexHtml());
  }
  return res.send(
    injectOgMeta(readIndexHtml(), {
      title: getPrivateRouteTitle(req.path),
      description: 'Kelola undangan digital, daftar tamu, RSVP, dan buku tamu Anda di e-invitation.',
      image: `${CANONICAL_BASE_URL}/og-default.png`,
      robots: 'noindex, nofollow',
    })
  );
});

// Startup
ensureDefaultTemplates();
ensurePlatformSettings();

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
