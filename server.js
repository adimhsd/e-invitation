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

const BOOTSTRAP_ADMIN_EMAIL = 'pratiwiewie@gmail.com';
const INITIAL_ADMIN_EMAILS = new Set(
  (process.env.INITIAL_ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);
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

const JAKARTA_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function getJakartaDateKey(date = new Date()) {
  const parts = JAKARTA_DATE_FMT.formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value || '1970';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function getRecentJakartaDateKeys(days = 14) {
  const out = [];
  const nowMs = Date.now();
  for (let i = days - 1; i >= 0; i -= 1) {
    out.push(getJakartaDateKey(new Date(nowMs - i * 86400000)));
  }
  return Array.from(new Set(out));
}

const BOT_UA_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|discordbot|pinterest|preview|headless|curl|wget|python-requests|go-http-client|lighthouse|pagespeed|uptime|monitor|pingdom|ahrefs|semrush/i;
function isLikelyBot(req) {
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].trim() : '';
  return !ua || ua.length < 10 || BOT_UA_RE.test(ua);
}

const MAX_AUTH_SESSION_CACHE = 5000;
const recordedAuthSessions = new Map();
function rememberAuthSession(key) {
  recordedAuthSessions.delete(key);
  if (recordedAuthSessions.size >= MAX_AUTH_SESSION_CACHE) {
    const oldest = recordedAuthSessions.keys().next().value;
    if (oldest !== undefined) recordedAuthSessions.delete(oldest);
  }
  recordedAuthSessions.set(key, Date.now());
}

let publicStatsCache = { data: null, fetchedAt: 0 };
const PUBLIC_STATS_TTL_MS = 2 * 60 * 1000;
async function getPublicStats(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && publicStatsCache.data && now - publicStatsCache.fetchedAt < PUBLIC_STATS_TTL_MS) {
    return publicStatsCache.data;
  }
  const [summarySnap, usersCountSnap] = await Promise.all([
    db.collection('site_analytics').doc('summary').get(),
    db.collection('users').count().get(),
  ]);
  const summary = summarySnap.exists ? (summarySnap.data() || {}) : {};
  const data = {
    totalVisits: Math.max(0, Number(summary.totalVisits) || 0),
    totalUsers: Math.max(0, Number(usersCountSnap.data().count) || 0),
  };
  publicStatsCache = { data, fetchedAt: now };
  return data;
}

async function recordUserLoginIfNew(decodedUser) {
  if (!decodedUser || !decodedUser.uid || decodedUser.email_verified !== true) return;
  const uid = String(decodedUser.uid);
  const authTime = Number(decodedUser.auth_time) || 0;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || authTime <= 0) return;
  const sessionKey = `${uid}:${authTime}`;
  if (recordedAuthSessions.has(sessionKey)) return;

  const userRef = db.collection('users').doc(uid);
  const statRef = db.collection('user_login_stats').doc(uid);
  const summaryRef = db.collection('site_analytics').doc('summary');
  const todayKey = getJakartaDateKey();
  const dailyRef = db.collection('site_analytics').doc(`daily_${todayKey}`);

  let isNewUserToday = false;
  let shouldRemember = false;
  await db.runTransaction(async (tx) => {
    const [userSnap, statSnap] = await Promise.all([tx.get(userRef), tx.get(statRef)]);
    if (!userSnap.exists || userSnap.data()?.isActive !== true) {
      return;
    }
    const existing = statSnap.exists ? (statSnap.data() || {}) : null;
    if (existing && Number(existing.lastAuthTime) >= authTime) {
      shouldRemember = true;
      return;
    }
    const userCreatedIso = toIso(userSnap.data()?.createdAt);
    const userCreatedKey = userCreatedIso ? getJakartaDateKey(new Date(userCreatedIso)) : '';
    isNewUserToday = !existing && userCreatedKey === todayKey;

    const now = FieldValue.serverTimestamp();
    if (!existing) {
      tx.set(statRef, {
        uid,
        lastAuthTime: authTime,
        lastLoginAt: now,
        firstLoginAt: now,
        loginCount: 1,
        updatedAt: now,
      });
    } else {
      tx.set(statRef, {
        uid,
        lastAuthTime: authTime,
        lastLoginAt: now,
        firstLoginAt: existing.firstLoginAt || now,
        loginCount: FieldValue.increment(1),
        updatedAt: now,
      }, { merge: true });
    }
    tx.set(summaryRef, {
      totalLogins: FieldValue.increment(1),
      updatedAt: now,
    }, { merge: true });
    tx.set(dailyRef, {
      date: todayKey,
      logins: FieldValue.increment(1),
      ...(isNewUserToday ? { newUsers: FieldValue.increment(1) } : {}),
      updatedAt: now,
    }, { merge: true });
    shouldRemember = true;
  });

  if (shouldRemember) {
    rememberAuthSession(sessionKey);
  }
  if (isNewUserToday) {
    publicStatsCache.fetchedAt = 0;
  }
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

async function deleteInvitationCascade(invitationId, options = {}) {
  const { requireOwnerId = null, blockAdminArchived = false } = options;
  let wasAdminArchived = false;
  await db.runTransaction(async (tx) => {
    const invRef = db.collection('invitations').doc(invitationId);
    const invSnap = await tx.get(invRef);
    if (!invSnap.exists) {
      if (requireOwnerId) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }
      return;
    }
    const invData = invSnap.data() || {};
    if (requireOwnerId && invData.ownerId !== requireOwnerId) {
      throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
    }
    if (blockAdminArchived && invData.archivedByAdmin === true) {
      throw Object.assign(
        new Error('Undangan ini diarsipkan oleh administrator dan tidak dapat dihapus sendiri.'),
        { status: 403 }
      );
    }
    wasAdminArchived = invData.archivedByAdmin === true;
    const currentSlug = invData.slug;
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
  const collections = ['invitation_media', 'guests', 'rsvps', 'wishes'];
  const settled = await Promise.allSettled(
    collections.map((col) => deleteByField(col, 'invitationId', invitationId))
  );
  const failures = settled
    .map((r, idx) => (r.status === 'rejected' ? { collection: collections[idx], error: r.reason?.message || String(r.reason) } : null))
    .filter(Boolean);
  if (failures.length > 0) {
    console.error('ORPHAN_CLEANUP_INCOMPLETE', { invitationId, failures });
  }
  return { cleanupIncomplete: failures.length > 0, wasAdminArchived };
}

function formatDateIdServer(isoDate) {
  if (typeof isoDate !== 'string') return '';
  const clean = isoDate.trim();
  const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return clean;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const monthIdx = Number(m[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return clean;
  return `${Number(m[3])} ${months[monthIdx]} ${m[1]}`;
}

function parseImageDimensions(buf, mimeType) {
  try {
    if (!Buffer.isBuffer(buf) || buf.length < 24) return null;
    if (mimeType === 'image/png') {
      if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
        const width = buf.readUInt32BE(16);
        const height = buf.readUInt32BE(20);
        if (width > 0 && height > 0) return { width, height };
      }
      return null;
    }
    if (mimeType === 'image/jpeg') {
      if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) break;
        const marker = buf[offset + 1];
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
          offset += 2;
          continue;
        }
        const segLen = buf.readUInt16BE(offset + 2);
        if (segLen < 2) break;
        if (
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        ) {
          const height = buf.readUInt16BE(offset + 5);
          const width = buf.readUInt16BE(offset + 7);
          if (width > 0 && height > 0) return { width, height };
          return null;
        }
        offset += 2 + segLen;
      }
      return null;
    }
    if (mimeType === 'image/webp' && buf.length >= 30) {
      if (buf.subarray(0, 4).toString('ascii') !== 'RIFF' || buf.subarray(8, 12).toString('ascii') !== 'WEBP') {
        return null;
      }
      const chunk = buf.subarray(12, 16).toString('ascii');
      if (chunk === 'VP8X') {
        const width = 1 + buf.readUIntLE(24, 3);
        const height = 1 + buf.readUIntLE(27, 3);
        if (width > 0 && height > 0) return { width, height };
      } else if (chunk === 'VP8 ' && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
        const width = buf.readUInt16LE(26) & 0x3fff;
        const height = buf.readUInt16LE(28) & 0x3fff;
        if (width > 0 && height > 0) return { width, height };
      } else if (chunk === 'VP8L' && buf[20] === 0x2f) {
        const b1 = buf[21];
        const b2 = buf[22];
        const b3 = buf[23];
        const b4 = buf[24];
        const width = 1 + (((b2 & 0x3f) << 8) | b1);
        const height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
        if (width > 0 && height > 0) return { width, height };
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveInvitationOgMedia(inv) {
  if (!inv || !inv.id || !inv.ownerId) return null;
  let mediaDoc = null;
  const coverUrl = String(inv.coverPhotoUrl || '').trim();
  if (coverUrl.startsWith('/api/media/')) {
    const mediaId = coverUrl.slice('/api/media/'.length).split('?')[0];
    if (/^[a-zA-Z0-9_-]{1,128}$/.test(mediaId)) {
      const snap = await db.collection('invitation_media').doc(mediaId).get();
      if (snap.exists) {
        const data = snap.data() || {};
        if (data.ownerId === inv.ownerId && data.invitationId === inv.id) {
          mediaDoc = { id: snap.id, ...data };
        }
      }
    }
  }
  if (!mediaDoc) {
    const snap = await db.collection('invitation_media').where('invitationId', '==', inv.id).get();
    const galleryDocs = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() || {}) }))
      .filter((m) => m.ownerId === inv.ownerId && m.kind === 'gallery')
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    if (galleryDocs.length > 0) {
      mediaDoc = galleryDocs[0];
    }
  }
  if (!mediaDoc) return null;

  const allowedMimes = new Set(['image/webp', 'image/jpeg', 'image/png']);
  const mimeType = allowedMimes.has(mediaDoc.mimeType) ? mediaDoc.mimeType : 'image/jpeg';
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const rawBase64 = typeof mediaDoc.dataBase64 === 'string'
    ? mediaDoc.dataBase64.replace(/^data:image\/[a-z+]+;base64,/, '')
    : '';
  if (!rawBase64) return null;
  const buf = Buffer.from(rawBase64, 'base64');
  if (buf.length === 0) return null;
  const dims = parseImageDimensions(buf, mimeType);
  return {
    id: mediaDoc.id,
    mimeType,
    ext,
    buf,
    width: dims?.width || null,
    height: dims?.height || null,
  };
}

function buildPublicSummary(inv) {
  const ed = inv.eventData || {};
  const cat = inv.category || 'custom';
  if (cat === 'wedding') {
    const groom = ed.groomName || '';
    const bride = ed.brideName || '';
    if (groom && bride) {
      return [
        `Undangan pernikahan ${groom} & ${bride}`,
        formatDateIdServer(ed.receptionDate || ed.date || ''),
        ed.venueName || '',
      ]
        .filter(Boolean)
        .join(' • ')
        .slice(0, 180);
    }
  }
  if (cat === 'khitanan' && ed.childName) {
    return [
      `Undangan khitanan ${ed.childName}`,
      formatDateIdServer(ed.date || ''),
      ed.venueName || '',
    ]
      .filter(Boolean)
      .join(' • ')
      .slice(0, 180);
  }
  const host = ed.hostName || ed.organizerName || ed.familyName || '';
  return [inv.title, host ? `oleh ${host}` : '', formatDateIdServer(ed.date || ''), ed.venueName || '']
    .filter(Boolean)
    .join(' • ')
    .slice(0, 180);
}

// Admin registry & auth middlewares
function isUnclaimedInitialAdmin(emailLower, hasAdminDoc, hasGrantDoc) {
  if (!emailLower || hasAdminDoc || hasGrantDoc) return false;
  return emailLower === BOOTSTRAP_ADMIN_EMAIL || INITIAL_ADMIN_EMAILS.has(emailLower);
}

async function resolveAdminStatus(decodedUser) {
  if (!decodedUser || !decodedUser.uid || decodedUser.email_verified !== true) {
    return false;
  }
  const uid = decodedUser.uid;
  const email = typeof decodedUser.email === 'string' ? decodedUser.email.trim().toLowerCase() : '';
  const userRef = db.collection('users').doc(uid);
  const adminRef = db.collection('admins').doc(uid);
  const grantRef = email ? db.collection('admin_grants').doc(email) : null;

  const [userSnap, adminSnap, grantSnap] = await Promise.all([
    userRef.get(),
    adminRef.get(),
    grantRef ? grantRef.get() : Promise.resolve(null),
  ]);
  if (!userSnap.exists || userSnap.data()?.isActive !== true) {
    return false;
  }
  if (adminSnap.exists) {
    return adminSnap.data()?.isActive === true;
  }
  if (!email || !grantRef) {
    return false;
  }
  if (grantSnap?.exists) {
    if (grantSnap.data()?.status !== 'pending') {
      return false;
    }
  } else if (email !== BOOTSTRAP_ADMIN_EMAIL && !INITIAL_ADMIN_EMAILS.has(email)) {
    return false;
  }

  return db.runTransaction(async (tx) => {
    const [txUserSnap, txAdminSnap, txGrantSnap] = await Promise.all([
      tx.get(userRef),
      tx.get(adminRef),
      tx.get(grantRef),
    ]);
    if (!txUserSnap.exists || txUserSnap.data()?.isActive !== true) {
      return false;
    }
    if (txAdminSnap.exists) {
      return txAdminSnap.data()?.isActive === true;
    }
    const now = FieldValue.serverTimestamp();
    if (txGrantSnap.exists) {
      const grantData = txGrantSnap.data() || {};
      if (grantData.status === 'pending') {
        tx.set(adminRef, {
          uid,
          email,
          isActive: true,
          grantedBy: grantData.grantedBy || 'admin_grant',
          createdAt: now,
          updatedAt: now,
        });
        tx.update(grantRef, {
          status: 'claimed',
          uid,
          updatedAt: now,
        });
        tx.set(db.collection('admin_audit_logs').doc(), {
          actorUid: uid,
          actorEmail: email,
          action: 'CLAIM_ADMIN_GRANT',
          targetType: 'user',
          targetId: uid,
          targetEmail: email.slice(0, 320),
          reason: 'Mengklaim izin administrator yang tertunda.',
          detail: `Mengaktifkan hak administrator melalui grant untuk ${email}`.slice(0, 500),
          createdAt: now,
        });
        return true;
      }
      return false;
    }
    if (email === BOOTSTRAP_ADMIN_EMAIL || INITIAL_ADMIN_EMAILS.has(email)) {
      const grantedBy = email === BOOTSTRAP_ADMIN_EMAIL ? 'bootstrap' : 'env_grant';
      tx.set(grantRef, {
        email,
        status: 'claimed',
        uid,
        grantedBy,
        updatedAt: now,
      });
      tx.set(adminRef, {
        uid,
        email,
        isActive: true,
        grantedBy,
        createdAt: now,
        updatedAt: now,
      });
      tx.set(db.collection('admin_audit_logs').doc(), {
        actorUid: uid,
        actorEmail: email,
        action: 'GRANT_ADMIN',
        targetType: 'user',
        targetId: uid,
        targetEmail: email.slice(0, 320),
        reason: email === BOOTSTRAP_ADMIN_EMAIL ? 'Inisialisasi administrator utama.' : 'Inisialisasi administrator dari konfigurasi awal server.',
        detail: `Memberikan hak administrator (${grantedBy}) kepada ${email}`.slice(0, 500),
        createdAt: now,
      });
      return true;
    }
    return false;
  });
}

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
    // Verify JWT cryptographically without checkRevoked=true, which calls Identity Toolkit
    // accounts:lookup and fails on Starter Tier Cloud Run default SA (missing firebaseauth.users.get).
    // Real-time account deactivation and admin revocation are enforced via Firestore users/{uid}.isActive
    // and admins/{uid}.isActive on every protected route.
    const decoded = await adminAuth.verifyIdToken(token);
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

async function requireAdmin(req, res, next) {
  try {
    const ok = await resolveAdminStatus(req.user);
    if (!ok) {
      return res.status(403).json({ error: 'Akses khusus administrator platform.' });
    }
    return next();
  } catch (err) {
    console.error('requireAdmin error:', err?.message || err);
    return res.status(500).json({ error: 'Gagal memverifikasi hak akses administrator.' });
  }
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
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' https://apis.google.com https://accounts.google.com https://www.gstatic.com https://ssl.gstatic.com https://www.google.com https://*.firebaseapp.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; media-src 'self' https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://apis.google.com https://accounts.google.com https://www.gstatic.com https://www.google.com; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://apis.google.com https://www.google.com; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
  );
  next();
});

// ========================
// AUTH SESSION ENDPOINT
// ========================

app.get('/api/auth/session', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`auth-session:${req.user.uid}`, 120, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' });
    }
    const [isAdmin] = await Promise.all([
      resolveAdminStatus(req.user),
      recordUserLoginIfNew(req.user).catch((err) => {
        console.warn('recordUserLoginIfNew warning:', err?.message || err);
      }),
    ]);
    return res.json({ ok: true, uid: req.user.uid, isAdmin });
  } catch (err) {
    console.error('GET /api/auth/session error:', err?.message || err);
    return res.status(500).json({ error: 'Gagal memeriksa sesi pengguna.' });
  }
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

app.get('/api/public/stats', async (req, res) => {
  try {
    if (!checkRateLimit(`pub-stats:${getClientIp(req)}`, 180, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' });
    }
    const stats = await getPublicStats();
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.json(stats);
  } catch (err) {
    console.error('GET /api/public/stats error:', err?.message || err);
    return res.json({ totalVisits: 0, totalUsers: 0 });
  }
});

app.post('/api/public/visit', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`pub-visit-ip:${ip}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan.' });
    }
    const fetchSite = typeof req.headers['sec-fetch-site'] === 'string'
      ? req.headers['sec-fetch-site'].toLowerCase()
      : '';
    if (isLikelyBot(req) || (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none')) {
      const stats = await getPublicStats();
      return res.json({ ok: true, counted: false, stats });
    }
    if (
      !checkRateLimit(`visit-dedup:${ip}`, 1, 30 * 60 * 1000) ||
      !checkRateLimit('site-visit-global', 500, 60 * 1000)
    ) {
      const stats = await getPublicStats();
      return res.json({ ok: true, counted: false, deduped: true, stats });
    }

    const todayKey = getJakartaDateKey();
    const now = FieldValue.serverTimestamp();
    const batch = db.batch();
    batch.set(
      db.collection('site_analytics').doc('summary'),
      { totalVisits: FieldValue.increment(1), updatedAt: now },
      { merge: true }
    );
    batch.set(
      db.collection('site_analytics').doc(`daily_${todayKey}`),
      { date: todayKey, visits: FieldValue.increment(1), updatedAt: now },
      { merge: true }
    );
    await batch.commit();

    let stats;
    if (publicStatsCache.data) {
      publicStatsCache.data = {
        ...publicStatsCache.data,
        totalVisits: publicStatsCache.data.totalVisits + 1,
      };
      stats = publicStatsCache.data;
    } else {
      stats = await getPublicStats(true);
    }
    return res.json({ ok: true, counted: true, stats });
  } catch (err) {
    console.error('POST /api/public/visit error:', err?.message || err);
    return res.status(500).json({ error: 'Gagal mencatat kunjungan.' });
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

const MUSIC_CATALOG_URL =
  process.env.MUSIC_CATALOG_URL ||
  'https://raw.githubusercontent.com/adimhsd/e-invitation-music/main/catalog.json';

const DEFAULT_MUSIC_TRACKS = [
  {
    id: 'kenny-g-forever-in-love',
    title: 'Forever in Love',
    artist: 'Kenny G',
    mood: 'Romantis & Hangat',
    categories: ['wedding', 'tasyakuran', 'aqiqah', 'khitanan', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-forever-in-love.mp3',
  },
  {
    id: 'kenny-g-first-love-piano',
    title: 'First Love (Piano Instrumental)',
    artist: 'Kenny G',
    mood: 'Lembut & Elegan',
    categories: ['wedding', 'aqiqah', 'tasyakuran', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-first-love-piano.mp3',
  },
  {
    id: 'enya-kenny-g-relax-musica-romantica',
    title: 'Relax (Musica Romantica)',
    artist: 'Enya & Kenny G',
    mood: 'Tenang & Syahdu',
    categories: ['wedding', 'khitanan', 'tasyakuran', 'pengajian', 'halal_bihalal', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/enya-kenny-g-relax-musica-romantica.mp3',
  },
  {
    id: 'kenny-g-love-songs',
    title: 'Love Songs',
    artist: 'Kenny G',
    mood: 'Romantis Klasik',
    categories: ['wedding', 'reunion', 'gathering', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-love-songs.mp3',
  },
  {
    id: 'kenny-g-paradise',
    title: 'Paradise',
    artist: 'Kenny G',
    mood: 'Ceria & Santai',
    categories: ['birthday', 'gathering', 'reunion', 'wedding', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-paradise.mp3',
  },
  {
    id: 'kenny-g-waiting-for-you',
    title: 'Waiting for You',
    artist: 'Kenny G',
    mood: 'Mellow & Intim',
    categories: ['wedding', 'reunion', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-waiting-for-you.mp3',
  },
  {
    id: 'kenny-g-my-heart-will-go-on-instrumental',
    title: 'My Heart Will Go On (Instrumental)',
    artist: 'Kenny G',
    mood: 'Sakral & Emosional',
    categories: ['wedding', 'tasyakuran', 'custom'],
    url: 'https://cdn.jsdelivr.net/gh/adimhsd/e-invitation-music@main/audio/kenny-g-my-heart-will-go-on-instrumental.mp3',
  },
];

let musicCache = { tracks: DEFAULT_MUSIC_TRACKS, fetchedAt: 0 };
const MUSIC_CACHE_TTL_MS = 5 * 60 * 1000;

async function getCuratedMusicTracks() {
  const now = Date.now();
  if (musicCache.fetchedAt > 0 && now - musicCache.fetchedAt < MUSIC_CACHE_TTL_MS) {
    return musicCache.tracks;
  }
  try {
    const resp = await fetch(MUSIC_CATALOG_URL, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const rawTracks = Array.isArray(data?.tracks) ? data.tracks : [];
    const seen = new Set();
    const sanitized = [];
    for (const item of rawTracks) {
      if (sanitized.length >= 100) break;
      if (!item || typeof item !== 'object') continue;
      const id = asString(item.id, 100);
      const title = asString(item.title, 120);
      const artist = asString(item.artist, 100) || 'Instrumental';
      const mood = asString(item.mood, 80);
      const url = asString(item.url, 500);
      if (!id || !title || !isHttpsUrl(url) || seen.has(id)) continue;
      seen.add(id);
      const categories = Array.isArray(item.categories)
        ? Array.from(new Set(item.categories.filter((c) => typeof c === 'string' && ALLOWED_CATEGORIES.has(c))))
        : [];
      sanitized.push({
        id,
        title,
        artist,
        ...(mood ? { mood } : {}),
        categories,
        url,
      });
    }
    if (sanitized.length > 0) {
      musicCache = { tracks: sanitized, fetchedAt: now };
      return sanitized;
    }
    return musicCache.tracks;
  } catch (err) {
    console.warn('Fetch music catalog fallback:', err?.message || err);
    return musicCache.tracks;
  }
}

app.get('/api/public/music', async (req, res) => {
  try {
    if (!checkRateLimit(`pub-music:${getClientIp(req)}`, 180, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' });
    }
    const tracks = await getCuratedMusicTracks();
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.json({ tracks });
  } catch (err) {
    console.error('GET /api/public/music error:', err);
    return res.json({ tracks: DEFAULT_MUSIC_TRACKS });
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
    if (inv.status === 'archived' || inv.archivedByAdmin === true) {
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
    if (!inv || inv.status !== 'published' || inv.archivedByAdmin === true || !(await isOwnerActive(inv.ownerId))) {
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
    if (!inv || inv.status !== 'published' || inv.archivedByAdmin === true || !(await isOwnerActive(inv.ownerId))) {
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
    if (!inv || inv.status !== 'published' || inv.archivedByAdmin === true || !(await isOwnerActive(inv.ownerId))) {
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
      invDoc.data().archivedByAdmin === true ||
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
    const rawSlugParam = String(req.params.slug || '').replace(/\.(jpe?g|png|webp)$/i, '');
    const slug = normalizeSlug(rawSlugParam);
    if (!isValidSlug(slug)) return sendFallback();
    const inv = await resolveInvitationBySlug(slug);
    if (!inv || inv.status !== 'published' || inv.archivedByAdmin === true || !(await isOwnerActive(inv.ownerId))) {
      return sendFallback();
    }

    const ogMedia = await resolveInvitationOgMedia(inv);
    if (ogMedia) {
      const isImmutable = typeof req.query.v === 'string' && req.query.v === ogMedia.id;
      res.setHeader('Content-Type', ogMedia.mimeType);
      res.setHeader('Content-Length', String(ogMedia.buf.length));
      res.setHeader(
        'Cache-Control',
        isImmutable ? 'public, max-age=86400, immutable' : 'public, max-age=300, must-revalidate'
      );
      return res.send(ogMedia.buf);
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

const HTTPS_URL_RE = /^https:\/\/([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%-]*)?$/;
const GOOGLE_MAPS_RE = /^https:\/\/(((www\.)?google\.(com|co\.id|co\.uk|co\.jp|co\.in|co\.nz|co\.za|co\.kr|co\.th|com\.au|com\.sg|com\.my|com\.ph|com\.br|com\.mx|com\.tr|com\.tw|com\.hk|com\.vn|de|fr|es|it|nl|ca|pl|se|ch|at|be|dk|fi|no|pt|ie)\/maps([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(maps\.google\.(com|co\.id|co\.uk|co\.jp|co\.in|co\.nz|co\.za|co\.kr|co\.th|com\.au|com\.sg|com\.my|com\.ph|com\.br|com\.mx|com\.tr|com\.tw|com\.hk|com\.vn|de|fr|es|it|nl|ca|pl|se|ch|at|be|dk|fi|no|pt|ie)((\/maps([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(\/?([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)))|(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(goo\.gl\/maps\/[A-Za-z0-9_-]+([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?))$/;
const DOT_SEGMENT_RE = /(\/|%2f)(\.|%2e){1,2}(\/|%2f|[?#]|$)/i;

function isHttpsUrl(val) {
  if (typeof val !== 'string' || val.length > 2048 || !HTTPS_URL_RE.test(val)) return false;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port;
  } catch {
    return false;
  }
}

function isGoogleMapsUrl(val) {
  if (typeof val !== 'string' || val.length > 500 || !GOOGLE_MAPS_RE.test(val) || DOT_SEGMENT_RE.test(val)) {
    return false;
  }
  try {
    const u = new URL(val);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    let decodedPath = '';
    try {
      decodedPath = decodeURIComponent(u.pathname);
    } catch {
      return false;
    }
    const normPath = decodedPath.replace(/\/+/g, '/').toLowerCase();
    const host = u.hostname.toLowerCase();
    if (host === 'maps.app.goo.gl') return /^\/[a-z0-9_-]+$/i.test(normPath);
    if (host === 'goo.gl') return /^\/maps\/[a-z0-9_-]+$/i.test(normPath);
    if (host.startsWith('maps.google.')) return normPath === '/' || normPath === '/maps' || normPath.startsWith('/maps/');
    return normPath === '/maps' || normPath.startsWith('/maps/');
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
        archivedByAdmin: false,
        archivedReason: '',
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

app.patch('/api/invitations/:id', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`inv-update:${req.user.uid}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering memperbarui undangan. Mohon tunggu sebentar.' });
    }
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const ALLOWED_STATUSES = new Set(['draft', 'published', 'archived', 'expired']);
    const pendingUpdates = {};
    let nextStatus = null;
    let coverMediaId = null;

    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
      const cleanTitle = asString(body.title, 160);
      if (!cleanTitle) {
        return res.status(400).json({ error: 'Judul undangan wajib diisi.' });
      }
      pendingUpdates.title = cleanTitle;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
      const rawStatus = asString(body.status, 30);
      if (!ALLOWED_STATUSES.has(rawStatus)) {
        return res.status(400).json({ error: 'Status undangan tidak valid.' });
      }
      nextStatus = rawStatus;
      pendingUpdates.status = rawStatus;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'eventData')) {
      const rawEvent = body.eventData && typeof body.eventData === 'object' && !Array.isArray(body.eventData)
        ? body.eventData
        : null;
      if (!rawEvent) {
        return res.status(400).json({ error: 'Data acara tidak valid.' });
      }
      if (typeof rawEvent.mapsUrl === 'string') {
        const cleanMapsUrl = rawEvent.mapsUrl.trim();
        if (cleanMapsUrl && !isGoogleMapsUrl(cleanMapsUrl)) {
          return res.status(400).json({ error: 'Tautan Google Maps harus berupa URL https:// Google Maps yang valid.' });
        }
      }
      pendingUpdates.eventData = sanitizeEventData(rawEvent);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'designSettings')) {
      const rawDesign = body.designSettings && typeof body.designSettings === 'object' && !Array.isArray(body.designSettings)
        ? body.designSettings
        : null;
      if (!rawDesign) {
        return res.status(400).json({ error: 'Pengaturan desain tidak valid.' });
      }
      if (typeof rawDesign.musicUrl === 'string') {
        const cleanMusicUrl = rawDesign.musicUrl.trim();
        if (cleanMusicUrl && !isHttpsUrl(cleanMusicUrl)) {
          return res.status(400).json({ error: 'URL musik latar harus berupa https:// yang valid.' });
        }
      }
      if (typeof rawDesign.backgroundImageUrl === 'string') {
        const cleanBgUrl = rawDesign.backgroundImageUrl.trim();
        if (cleanBgUrl && !isHttpsUrl(cleanBgUrl)) {
          return res.status(400).json({ error: 'URL gambar latar harus berupa https:// yang valid.' });
        }
      }
      pendingUpdates.designSettings = sanitizeDesignSettings(rawDesign);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'sections')) {
      pendingUpdates.sections = sanitizeSections(body.sections);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'enabledSections')) {
      pendingUpdates.enabledSections = sanitizeEnabledSections(body.enabledSections);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'settings')) {
      pendingUpdates.settings = sanitizeSettings(body.settings);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'coverPhotoUrl')) {
      const rawCover = asString(body.coverPhotoUrl, 2048);
      if (rawCover === '') {
        pendingUpdates.coverPhotoUrl = '';
      } else if (isHttpsUrl(rawCover)) {
        pendingUpdates.coverPhotoUrl = rawCover;
      } else {
        const mediaMatch = rawCover.match(/^\/api\/media\/([a-zA-Z0-9_-]{1,128})$/);
        if (!mediaMatch) {
          return res.status(400).json({ error: 'URL foto utama harus berupa tautan https:// atau foto yang diunggah.' });
        }
        coverMediaId = mediaMatch[1];
        pendingUpdates.coverPhotoUrl = rawCover;
      }
    }

    if (Object.keys(pendingUpdates).length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan yang dikirim.' });
    }

    const uid = req.user.uid;
    let finalStatus = nextStatus;
    let publishedAtIso = null;

    await db.runTransaction(async (tx) => {
      const userRef = db.collection('users').doc(uid);
      const invRef = db.collection('invitations').doc(id);
      const mediaRef = coverMediaId ? db.collection('invitation_media').doc(coverMediaId) : null;

      const [userSnap, invSnap, mediaSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(invRef),
        mediaRef ? tx.get(mediaRef) : Promise.resolve(null),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan oleh administrator.'), { status: 403 });
      }
      if (!invSnap.exists || invSnap.data()?.ownerId !== uid) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }
      const invData = invSnap.data() || {};
      if (invData.archivedByAdmin === true) {
        throw Object.assign(new Error('Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'), { status: 403 });
      }
      if (invData.status === 'archived' || invData.status === 'expired') {
        throw Object.assign(new Error('Undangan yang sudah diarsipkan atau kedaluwarsa tidak dapat diubah.'), { status: 403 });
      }
      if (
        coverMediaId &&
        (!mediaSnap?.exists || mediaSnap.data()?.ownerId !== uid || mediaSnap.data()?.invitationId !== id)
      ) {
        throw Object.assign(new Error('Foto utama tidak valid atau bukan milik undangan ini.'), { status: 400 });
      }

      const now = FieldValue.serverTimestamp();
      const updateFields = {
        ...pendingUpdates,
        updatedAt: now,
      };
      if (nextStatus === 'published' && !invData.publishedAt) {
        updateFields.publishedAt = now;
        publishedAtIso = new Date().toISOString();
      } else {
        publishedAtIso = toIso(invData.publishedAt);
      }
      finalStatus = nextStatus || invData.status || 'draft';

      tx.update(invRef, updateFields);
    });

    return res.json({ ok: true, id, status: finalStatus, publishedAt: publishedAtIso });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('PATCH /api/invitations/:id error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal memperbarui undangan.' });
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
        tx.get(db.collection('invitation_media').where('invitationId', '==', invitationId).select('kind')),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan.'), { status: 403 });
      }
      if (!invSnap.exists || invSnap.data()?.ownerId !== uid) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }
      const invData = invSnap.data() || {};
      if (invData.archivedByAdmin === true) {
        throw Object.assign(new Error('Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'), { status: 403 });
      }
      if (invData.status === 'archived' || invData.status === 'expired') {
        throw Object.assign(new Error('Undangan yang sudah diarsipkan atau kedaluwarsa tidak dapat diubah.'), { status: 403 });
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
        tx.get(db.collection('guests').where('invitationId', '==', invitationId).select('guestCode')),
      ]);

      if (!userSnap.exists || userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Profil akun belum aktif atau sedang dinonaktifkan.'), { status: 403 });
      }
      if (!invSnap.exists || invSnap.data()?.ownerId !== uid) {
        throw Object.assign(new Error('Undangan tidak ditemukan atau tidak dapat diakses.'), { status: 404 });
      }
      const invData = invSnap.data() || {};
      if (invData.archivedByAdmin === true) {
        throw Object.assign(new Error('Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'), { status: 403 });
      }
      if (invData.status === 'archived' || invData.status === 'expired') {
        throw Object.assign(new Error('Undangan yang sudah diarsipkan atau kedaluwarsa tidak dapat diubah.'), { status: 403 });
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
      const invData = invSnap.data() || {};
      if (invData.archivedByAdmin === true) {
        throw Object.assign(new Error('Undangan ini diarsipkan oleh administrator dan tidak dapat diubah.'), { status: 403 });
      }
      if (invData.status === 'archived' || invData.status === 'expired') {
        throw Object.assign(new Error('Undangan yang sudah diarsipkan atau kedaluwarsa tidak dapat diubah.'), { status: 403 });
      }

      const currentSlug = String(invData.slug || '');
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
    if (!checkRateLimit(`inv-delete:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu sering menghapus undangan. Mohon tunggu sebentar.' });
    }
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }

    const userSnap = await db.collection('users').doc(req.user.uid).get();
    if (!userSnap.exists || userSnap.data()?.isActive !== true) {
      return res.status(403).json({ error: 'Profil akun belum aktif atau sedang dinonaktifkan.' });
    }

    const { cleanupIncomplete } = await deleteInvitationCascade(id, {
      requireOwnerId: req.user.uid,
      blockAdminArchived: true,
    });
    return res.json({ ok: true, cleanupIncomplete });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('DELETE cascade error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal menghapus undangan beserta datanya.' });
  }
});

app.delete('/api/account', requireAuth, async (req, res) => {
  try {
    if (!checkRateLimit(`account-delete:${req.user.uid}`, 5, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan penghapusan akun. Mohon tunggu sebentar.' });
    }
    const uid = req.user.uid;
    const email = typeof req.user.email === 'string' ? req.user.email.trim().toLowerCase() : '';
    const userRef = db.collection('users').doc(uid);
    const adminRef = db.collection('admins').doc(uid);
    const grantRef = email ? db.collection('admin_grants').doc(email) : null;

    await db.runTransaction(async (tx) => {
      const [uSnap, aSnap, gSnap, invTxSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(adminRef),
        grantRef ? tx.get(grantRef) : Promise.resolve(null),
        tx.get(db.collection('invitations').where('ownerId', '==', uid).select('archivedByAdmin')),
      ]);
      if (!uSnap.exists || uSnap.data()?.isActive !== true) {
        throw Object.assign(
          new Error('Akun tidak aktif tidak dapat dihapus secara mandiri. Hubungi administrator platform.'),
          { status: 403 }
        );
      }
      const isCurrentlyAdmin =
        (aSnap.exists && aSnap.data()?.isActive === true) ||
        isUnclaimedInitialAdmin(email, aSnap.exists, Boolean(gSnap?.exists));
      if (isCurrentlyAdmin) {
        throw Object.assign(
          new Error('Akun administrator aktif tidak dapat dihapus sendiri. Cabut hak administrator terlebih dahulu.'),
          { status: 403 }
        );
      }
      if (invTxSnap.docs.some((d) => d.data()?.archivedByAdmin === true)) {
        throw Object.assign(
          new Error('Akun tidak dapat dihapus saat masih memiliki undangan yang diarsipkan oleh administrator. Hubungi administrator platform.'),
          { status: 403 }
        );
      }
      // Never delete admins/{uid} so revoked tombstones persist across account re-creation
      tx.update(userRef, {
        isActive: false,
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    const invSnap = await db.collection('invitations').where('ownerId', '==', uid).select('archivedByAdmin').get();
    let cleanupIncomplete = false;
    for (const d of invSnap.docs) {
      try {
        const r = await deleteInvitationCascade(d.id, {
          requireOwnerId: uid,
          blockAdminArchived: true,
        });
        if (r.cleanupIncomplete) cleanupIncomplete = true;
      } catch (cascadeErr) {
        if (cascadeErr?.status === 403) {
          return res.status(409).json({
            error: 'Salah satu undangan Anda baru saja diarsipkan oleh administrator. Hubungi administrator platform.',
          });
        }
        throw cascadeErr;
      }
    }
    const residualCols = ['slugs', 'invitation_media', 'guests', 'rsvps', 'wishes'];
    const settledResidual = await Promise.allSettled([
      ...residualCols.map((col) => deleteByField(col, 'ownerId', uid)),
      db.collection('user_login_stats').doc(uid).delete(),
    ]);
    const residualFailures = settledResidual
      .map((r, idx) => (r.status === 'rejected' ? { collection: residualCols[idx] || 'user_login_stats', error: r.reason?.message || String(r.reason) } : null))
      .filter(Boolean);
    if (residualFailures.length > 0) {
      cleanupIncomplete = true;
      console.error('ACCOUNT_RESIDUAL_CLEANUP_INCOMPLETE', { uid, failures: residualFailures });
    }
    await userRef.delete();

    let authRevoked = false;
    let authDeleted = false;
    try {
      await adminAuth.revokeRefreshTokens(uid);
      authRevoked = true;
    } catch (revErr) {
      console.error('adminAuth.revokeRefreshTokens failed:', { uid, error: revErr?.message || revErr });
    }
    try {
      await adminAuth.deleteUser(uid);
      authDeleted = true;
    } catch (authErr) {
      console.error('adminAuth.deleteUser failed:', { uid, error: authErr?.message || authErr });
    }

    return res.json({ ok: true, authRevoked, authDeleted, cleanupIncomplete });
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

async function fetchOwnerMapByIds(ownerIds) {
  const uniqueIds = Array.from(
    new Set(
      ownerIds.filter((uid) => typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid))
    )
  );
  const userMap = new Map();
  for (let i = 0; i < uniqueIds.length; i += 100) {
    const chunk = uniqueIds.slice(i, i + 100);
    const refs = chunk.map((uid) => db.collection('users').doc(uid));
    const snaps = await db.getAll(...refs);
    for (const s of snaps) {
      if (s.exists) {
        const u = s.data() || {};
        userMap.set(s.id, { name: u.name || 'Pengguna', email: u.email || '' });
      }
    }
  }
  return userMap;
}

app.get('/api/admin/overview', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-read:${req.user.uid}`, 120, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Mohon tunggu sebentar.' });
    }
    await Promise.all([ensureDefaultTemplates(), ensurePlatformSettings()]);
    const recentDates = getRecentJakartaDateKeys(14);
    const dailyRefs = recentDates.map((d) => db.collection('site_analytics').doc(`daily_${d}`));
    const [
      usersSnap,
      adminsSnap,
      grantsSnap,
      invSnap,
      rsvpsCountSnap,
      wishesCountSnap,
      logsSnap,
      analyticsSummarySnap,
      dailySnaps,
      loginStatsSnap,
    ] = await Promise.all([
      db.collection('users').select('name', 'email', 'photoURL', 'organization', 'isActive', 'createdAt').get(),
      db.collection('admins').get(),
      db.collection('admin_grants').select('status').get(),
      db.collection('invitations').select('ownerId', 'title', 'category', 'slug', 'status', 'viewsCount', 'archivedByAdmin', 'archivedReason', 'previousStatus', 'publishedAt', 'createdAt', 'updatedAt').get(),
      db.collection('rsvps').count().get(),
      db.collection('wishes').count().get(),
      db.collection('admin_audit_logs').orderBy('createdAt', 'desc').limit(51).get(),
      db.collection('site_analytics').doc('summary').get(),
      db.getAll(...dailyRefs),
      db.collection('user_login_stats').select('lastLoginAt', 'loginCount').get(),
    ]);

    const activeAdminUids = new Set();
    const allAdminDocUids = new Set();
    for (const d of adminsSnap.docs) {
      allAdminDocUids.add(d.id);
      if (d.data()?.isActive === true) activeAdminUids.add(d.id);
    }
    const allGrantEmails = new Set(grantsSnap.docs.map((d) => d.id.toLowerCase()));

    const loginStatsMap = new Map();
    for (const d of loginStatsSnap.docs) {
      const s = d.data() || {};
      loginStatsMap.set(d.id, {
        lastLoginAt: toIso(s.lastLoginAt),
        loginCount: Math.max(0, Number(s.loginCount) || 0),
      });
    }

    const userMap = new Map();
    const usersCreatedByDate = {};
    for (const doc of usersSnap.docs) {
      const u = doc.data();
      userMap.set(doc.id, {
        name: u.name || 'Pengguna',
        email: u.email || '',
      });
      const createdIso = toIso(u.createdAt);
      if (createdIso) {
        const dk = getJakartaDateKey(new Date(createdIso));
        usersCreatedByDate[dk] = (usersCreatedByDate[dk] || 0) + 1;
      }
    }

    const analyticsSummary = analyticsSummarySnap.exists ? (analyticsSummarySnap.data() || {}) : {};
    const dailyTrends = recentDates.map((date, idx) => {
      const snap = dailySnaps[idx];
      const d = snap?.exists ? (snap.data() || {}) : {};
      return {
        date,
        visits: Math.max(0, Number(d.visits) || 0),
        logins: Math.max(0, Number(d.logins) || 0),
        newUsers: Math.max(0, Number(d.newUsers) || 0, usersCreatedByDate[date] || 0),
      };
    });
    const todayTrend = dailyTrends[dailyTrends.length - 1] || { visits: 0, logins: 0, newUsers: 0 };

    const invCountByUser = {};
    const statusCounts = { draft: 0, published: 0, archived: 0, expired: 0 };
    let totalViews = 0;

    const allInvitations = invSnap.docs
      .map((doc) => {
        const d = doc.data();
        const owner = d.ownerId || 'unknown';
        invCountByUser[owner] = (invCountByUser[owner] || 0) + 1;
        const st = d.status || 'draft';
        if (st in statusCounts) statusCounts[st] += 1;
        const viewsCount = Number(d.viewsCount) || 0;
        totalViews += viewsCount;
        const ownerInfo = userMap.get(owner);
        return {
          id: doc.id,
          title: d.title || '(Tanpa Judul)',
          ownerId: owner,
          ownerName: ownerInfo?.name || 'Pengguna',
          ownerEmail: ownerInfo?.email || '',
          category: d.category || 'custom',
          slug: d.slug || '',
          status: st,
          previousStatus: typeof d.previousStatus === 'string' ? d.previousStatus : '',
          archivedByAdmin: Boolean(d.archivedByAdmin),
          archivedReason: typeof d.archivedReason === 'string' ? d.archivedReason : '',
          viewsCount,
          publishedAt: toIso(d.publishedAt),
          createdAt: toIso(d.createdAt),
          updatedAt: toIso(d.updatedAt),
        };
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

    const invitations = allInvitations.slice(0, 100);
    const invitationsHasMore = allInvitations.length > 100;

    const users = usersSnap.docs
      .map((doc) => {
        const u = doc.data();
        const emailLower = String(u.email || '').trim().toLowerCase();
        const isUserAdmin =
          activeAdminUids.has(doc.id) ||
          isUnclaimedInitialAdmin(emailLower, allAdminDocUids.has(doc.id), allGrantEmails.has(emailLower));
        const loginStat = loginStatsMap.get(doc.id);
        return {
          uid: doc.id,
          name: u.name || 'Pengguna',
          email: u.email || '',
          photoURL: u.photoURL || '',
          organization: u.organization || '',
          isActive: u.isActive !== false,
          isAdmin: isUserAdmin,
          invitationsCount: invCountByUser[doc.id] || 0,
          lastLoginAt: loginStat?.lastLoginAt || null,
          loginCount: loginStat?.loginCount || 0,
          createdAt: toIso(u.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const auditLogsHasMore = logsSnap.size > 50;
    const logDocs = logsSnap.docs.slice(0, 50);
    const auditLogs = logDocs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: toIso(doc.data().createdAt),
    }));

    return res.json({
      stats: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.isActive).length,
        newUsersToday: todayTrend.newUsers,
        totalSiteVisits: Math.max(0, Number(analyticsSummary.totalVisits) || 0),
        todaySiteVisits: todayTrend.visits,
        totalLogins: Math.max(0, Number(analyticsSummary.totalLogins) || 0),
        todayLogins: todayTrend.logins,
        totalInvitations: invSnap.size,
        statusCounts,
        totalViews,
        totalRsvps: rsvpsCountSnap.data().count || 0,
        totalWishes: wishesCountSnap.data().count || 0,
      },
      dailyTrends,
      users,
      invitations,
      invitationsTotal: allInvitations.length,
      invitationsHasMore,
      invitationsNextCursor: invitationsHasMore ? (invitations[invitations.length - 1]?.id || null) : null,
      invitationsNextOffset: invitationsHasMore ? 100 : null,
      auditLogs,
      auditLogsHasMore,
      auditLogsNextCursor: auditLogsHasMore ? (logDocs[logDocs.length - 1]?.id || null) : null,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return res.status(500).json({ error: 'Gagal memuat ringkasan platform.' });
  }
});

app.get('/api/admin/invitations', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-read:${req.user.uid}`, 120, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Mohon tunggu sebentar.' });
    }
    const rawOffset = Number(req.query.offset ?? 0);
    const rawLimit = Number(req.query.limit ?? 100);
    const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(200, Math.floor(rawLimit)) : 100;
    const afterId = asString(req.query.afterId, 128);
    const statusFilter = asString(req.query.status, 32).toLowerCase();
    const q = asString(req.query.q, 120).toLowerCase();

    const validStatuses = new Set(['draft', 'published', 'archived', 'expired']);
    if (statusFilter && statusFilter !== 'all' && !validStatuses.has(statusFilter)) {
      return res.status(400).json({ error: 'Filter status tidak valid.' });
    }
    if (afterId && !/^[a-zA-Z0-9_-]{1,128}$/.test(afterId)) {
      return res.status(400).json({ error: 'Cursor undangan tidak valid.' });
    }

    const selectFields = [
      'ownerId', 'title', 'category', 'slug', 'status', 'viewsCount',
      'archivedByAdmin', 'archivedReason', 'previousStatus', 'publishedAt', 'createdAt', 'updatedAt',
    ];
    const formatInvRow = (doc, userMap) => {
      const d = doc.data() || {};
      const owner = d.ownerId || 'unknown';
      const ownerInfo = userMap.get(owner);
      return {
        id: doc.id,
        title: d.title || '(Tanpa Judul)',
        ownerId: owner,
        ownerName: ownerInfo?.name || 'Pengguna',
        ownerEmail: ownerInfo?.email || '',
        category: d.category || 'custom',
        slug: d.slug || '',
        status: d.status || 'draft',
        previousStatus: typeof d.previousStatus === 'string' ? d.previousStatus : '',
        archivedByAdmin: Boolean(d.archivedByAdmin),
        archivedReason: typeof d.archivedReason === 'string' ? d.archivedReason : '',
        viewsCount: Number(d.viewsCount) || 0,
        publishedAt: toIso(d.publishedAt),
        createdAt: toIso(d.createdAt),
        updatedAt: toIso(d.updatedAt),
      };
    };

    // Fast path: cursor-based pagination without status/search filters
    if (!q && (!statusFilter || statusFilter === 'all') && (!offset || afterId)) {
      let query = db.collection('invitations').orderBy('updatedAt', 'desc').select(...selectFields);
      if (afterId) {
        const cursorSnap = await db.collection('invitations').doc(afterId).get();
        if (!cursorSnap.exists) {
          const totalSnap = await db.collection('invitations').count().get();
          return res.json({
            invitations: [],
            total: totalSnap.data().count || 0,
            hasMore: false,
            nextCursor: null,
            nextOffset: null,
          });
        }
        query = query.startAfter(cursorSnap);
      }
      const [pageSnap, totalSnap] = await Promise.all([
        query.limit(limit + 1).get(),
        db.collection('invitations').count().get(),
      ]);
      const hasMore = pageSnap.size > limit;
      const docs = pageSnap.docs.slice(0, limit);
      const userMap = await fetchOwnerMapByIds(docs.map((d) => String(d.data()?.ownerId || '')));
      return res.json({
        invitations: docs.map((d) => formatInvRow(d, userMap)),
        total: totalSnap.data().count || 0,
        hasMore,
        nextCursor: hasMore ? (docs[docs.length - 1]?.id || null) : null,
        nextOffset: null,
      });
    }

    // Filtered path: scoped owner lookup via db.getAll()
    const baseQuery = statusFilter && statusFilter !== 'all'
      ? db.collection('invitations').where('status', '==', statusFilter).select(...selectFields)
      : db.collection('invitations').select(...selectFields);
    const invSnap = await baseQuery.get();

    if (!q) {
      const sortedDocs = [...invSnap.docs].sort((a, b) => {
        const ta = toIso(a.data()?.updatedAt) || toIso(a.data()?.createdAt) || '';
        const tb = toIso(b.data()?.updatedAt) || toIso(b.data()?.createdAt) || '';
        return tb.localeCompare(ta);
      });
      const pageDocs = sortedDocs.slice(offset, offset + limit);
      const userMap = await fetchOwnerMapByIds(pageDocs.map((d) => String(d.data()?.ownerId || '')));
      const hasMore = offset + pageDocs.length < sortedDocs.length;
      return res.json({
        invitations: pageDocs.map((d) => formatInvRow(d, userMap)),
        total: sortedDocs.length,
        hasMore,
        nextCursor: null,
        nextOffset: hasMore ? offset + pageDocs.length : null,
      });
    }

    const userMap = await fetchOwnerMapByIds(invSnap.docs.map((d) => String(d.data()?.ownerId || '')));
    const filtered = invSnap.docs
      .map((d) => formatInvRow(d, userMap))
      .filter((inv) => (
        inv.title.toLowerCase().includes(q) ||
        inv.slug.toLowerCase().includes(q) ||
        inv.ownerName.toLowerCase().includes(q) ||
        inv.ownerEmail.toLowerCase().includes(q) ||
        inv.category.toLowerCase().includes(q)
      ))
      .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));

    const page = filtered.slice(offset, offset + limit);
    const hasMore = offset + page.length < filtered.length;
    return res.json({
      invitations: page,
      total: filtered.length,
      hasMore,
      nextCursor: null,
      nextOffset: hasMore ? offset + page.length : null,
    });
  } catch (err) {
    console.error('GET /api/admin/invitations error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar undangan.' });
  }
});

app.get('/api/admin/audit-logs', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-read:${req.user.uid}`, 120, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Mohon tunggu sebentar.' });
    }
    const rawLimit = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 50;
    const afterId = asString(req.query.afterId, 128);

    let query = db.collection('admin_audit_logs').orderBy('createdAt', 'desc');
    if (afterId) {
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(afterId)) {
        return res.status(400).json({ error: 'Cursor log tidak valid.' });
      }
      const cursorSnap = await db.collection('admin_audit_logs').doc(afterId).get();
      if (!cursorSnap.exists) {
        return res.json({ auditLogs: [], hasMore: false, nextCursor: null });
      }
      query = query.startAfter(cursorSnap);
    }

    const snap = await query.limit(limit + 1).get();
    const hasMore = snap.size > limit;
    const docs = snap.docs.slice(0, limit);
    return res.json({
      auditLogs: docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: toIso(d.data().createdAt),
      })),
      hasMore,
      nextCursor: hasMore ? (docs[docs.length - 1]?.id || null) : null,
    });
  } catch (err) {
    console.error('GET /api/admin/audit-logs error:', err);
    return res.status(500).json({ error: 'Gagal memuat log aktivitas.' });
  }
});

app.post('/api/admin/users/:uid/admin', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-role:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak perubahan hak akses. Mohon tunggu sebentar.' });
    }
    const targetUid = asString(req.params.uid, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
      return res.status(400).json({ error: 'UID pengguna tidak valid.' });
    }
    if (typeof req.body?.isAdmin !== 'boolean') {
      return res.status(400).json({ error: 'Field isAdmin harus berupa boolean.' });
    }
    const grantAdmin = req.body.isAdmin;
    const reason = asString(req.body?.reason, 300);
    if (reason.length < 5) {
      return res.status(400).json({ error: 'Alasan wajib diisi (minimal 5 karakter).' });
    }
    if (targetUid === req.user.uid && !grantAdmin) {
      return res.status(400).json({ error: 'Administrator tidak dapat mencabut hak akses akun sendiri.' });
    }

    await db.runTransaction(async (tx) => {
      const userRef = db.collection('users').doc(targetUid);
      const adminRef = db.collection('admins').doc(targetUid);
      const [userSnap, adminSnap] = await Promise.all([tx.get(userRef), tx.get(adminRef)]);
      if (!userSnap.exists) {
        throw Object.assign(new Error('Pengguna tidak ditemukan.'), { status: 404 });
      }
      if (grantAdmin && userSnap.data()?.isActive !== true) {
        throw Object.assign(new Error('Tidak dapat memberikan hak admin kepada akun yang sedang dinonaktifkan.'), { status: 400 });
      }
      const targetEmail = String(userSnap.data()?.email || '').trim().toLowerCase();
      if (!targetEmail) {
        throw Object.assign(new Error('Email pengguna tidak ditemukan.'), { status: 400 });
      }
      const grantRef = db.collection('admin_grants').doc(targetEmail);
      const now = FieldValue.serverTimestamp();
      tx.set(
        adminRef,
        {
          uid: targetUid,
          email: targetEmail,
          isActive: grantAdmin,
          grantedBy: grantAdmin ? req.user.uid : (adminSnap.exists ? (adminSnap.data()?.grantedBy || req.user.uid) : req.user.uid),
          createdAt: adminSnap.exists ? (adminSnap.data()?.createdAt || now) : now,
          updatedAt: now,
        },
        { merge: true }
      );
      tx.set(
        grantRef,
        {
          email: targetEmail,
          status: grantAdmin ? 'claimed' : 'revoked',
          uid: targetUid,
          ...(grantAdmin ? { grantedBy: req.user.uid } : {}),
          updatedAt: now,
        },
        { merge: true }
      );
      tx.set(db.collection('admin_audit_logs').doc(), {
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: grantAdmin ? 'GRANT_ADMIN' : 'REVOKE_ADMIN',
        targetType: 'user',
        targetId: targetUid,
        targetEmail: targetEmail.slice(0, 320),
        reason,
        detail: `${grantAdmin ? 'Memberikan' : 'Mencabut'} hak administrator untuk ${targetEmail}`.slice(0, 500),
        createdAt: now,
      });
    });

    return res.json({ ok: true, uid: targetUid, isAdmin: grantAdmin });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/admin/users/:uid/admin error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal memperbarui hak administrator.' });
  }
});

app.post('/api/admin/users/:uid/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-user-status:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak perubahan status pengguna. Mohon tunggu sebentar.' });
    }
    const targetUid = asString(req.params.uid, 128);
    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({ error: 'Field isActive harus berupa boolean.' });
    }
    const isActive = req.body.isActive;
    const reason = asString(req.body?.reason, 300);

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
      return res.status(400).json({ error: 'UID pengguna tidak valid.' });
    }
    if (!isActive && reason.length < 5) {
      return res.status(400).json({ error: 'Alasan penonaktifan wajib diisi (minimal 5 karakter).' });
    }
    if (targetUid === req.user.uid) {
      return res.status(400).json({ error: 'Administrator tidak dapat menonaktifkan akun sendiri.' });
    }

    let targetEmail = '';
    await db.runTransaction(async (tx) => {
      const userRef = db.collection('users').doc(targetUid);
      const adminRef = db.collection('admins').doc(targetUid);
      const [userSnap, adminSnap] = await Promise.all([tx.get(userRef), tx.get(adminRef)]);
      if (!userSnap.exists) {
        throw Object.assign(new Error('Pengguna tidak ditemukan.'), { status: 404 });
      }
      targetEmail = String(userSnap.data()?.email || '');
      const emailLower = targetEmail.trim().toLowerCase();
      const grantSnap = emailLower ? await tx.get(db.collection('admin_grants').doc(emailLower)) : null;
      const targetIsAdmin =
        (adminSnap.exists && adminSnap.data()?.isActive === true) ||
        isUnclaimedInitialAdmin(emailLower, adminSnap.exists, Boolean(grantSnap?.exists));
      if (!isActive && targetIsAdmin) {
        throw Object.assign(
          new Error('Akun administrator aktif tidak dapat dinonaktifkan. Cabut hak admin terlebih dahulu.'),
          { status: 400 }
        );
      }
      const now = FieldValue.serverTimestamp();
      tx.update(userRef, {
        isActive,
        updatedAt: now,
      });
      tx.set(db.collection('admin_audit_logs').doc(), {
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
        targetType: 'user',
        targetId: targetUid,
        targetEmail: targetEmail.slice(0, 320),
        reason,
        detail: `${isActive ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${targetEmail || targetUid}`.slice(0, 500),
        createdAt: now,
      });
    });

    let archivedInvitationsCount = 0;
    let invitationsArchiveOk = true;
    if (!isActive) {
      try {
        const invQuerySnap = await db.collection('invitations').where('ownerId', '==', targetUid).select('status').get();
        const publishedDocs = invQuerySnap.docs.filter((d) => d.data()?.status === 'published');
        for (let i = 0; i < publishedDocs.length; i += 100) {
          const chunk = publishedDocs.slice(i, i + 100);
          const chunkIds = chunk.map((d) => d.id);
          const chunkNow = FieldValue.serverTimestamp();
          const invBatch = db.batch();
          for (const d of chunk) {
            invBatch.update(d.ref, {
              status: 'archived',
              previousStatus: 'published',
              archivedByAdmin: true,
              archivedReason: reason,
              updatedAt: chunkNow,
            });
          }
          invBatch.set(db.collection('admin_audit_logs').doc(), {
            actorUid: req.user.uid,
            actorEmail: req.user.email,
            action: 'DEACTIVATE_ARCHIVE_INVITATIONS',
            targetType: 'user',
            targetId: targetUid,
            targetEmail: targetEmail.slice(0, 320),
            archivedInvitationIds: chunkIds,
            archivedInvitationsCount: chunkIds.length,
            reason,
            detail: `Mengarsipkan ${chunkIds.length} undangan Published milik ${targetEmail || targetUid}`.slice(0, 500),
            createdAt: chunkNow,
          });
          await invBatch.commit();
          archivedInvitationsCount += chunkIds.length;
        }
      } catch (archErr) {
        invitationsArchiveOk = false;
        console.error('DEACTIVATE_INVITATION_ARCHIVE_FAILED', { targetUid, error: archErr?.message || archErr });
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

    return res.json({
      ok: true,
      uid: targetUid,
      isActive,
      authSyncOk,
      archivedInvitationsCount,
      invitationsArchiveOk,
    });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/admin/users/:uid/status error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal memperbarui status pengguna.' });
  }
});

app.post('/api/admin/invitations/:id/archive', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-inv-mod:${req.user.uid}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak tindakan moderasi. Mohon tunggu sebentar.' });
    }
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }
    const reason = asString(req.body?.reason, 300);
    if (reason.length < 5) {
      return res.status(400).json({ error: 'Alasan pengarsipan wajib diisi (minimal 5 karakter).' });
    }

    await db.runTransaction(async (tx) => {
      const invRef = db.collection('invitations').doc(id);
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists) {
        throw Object.assign(new Error('Undangan tidak ditemukan.'), { status: 404 });
      }
      const inv = invSnap.data() || {};
      if (inv.status === 'archived' && inv.archivedByAdmin === true) {
        throw Object.assign(new Error('Undangan ini sudah diarsipkan oleh administrator.'), { status: 400 });
      }
      const prevStatus = inv.status === 'archived'
        ? (['draft', 'published', 'expired'].includes(inv.previousStatus) ? inv.previousStatus : 'draft')
        : (['draft', 'published', 'expired'].includes(inv.status) ? inv.status : 'draft');
      const now = FieldValue.serverTimestamp();
      tx.update(invRef, {
        status: 'archived',
        previousStatus: prevStatus,
        archivedByAdmin: true,
        archivedReason: reason,
        updatedAt: now,
      });
      tx.set(db.collection('admin_audit_logs').doc(), {
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'ARCHIVE_INVITATION',
        targetType: 'invitation',
        targetId: id,
        targetTitle: String(inv.title || '').slice(0, 160),
        targetSlug: String(inv.slug || '').slice(0, 80),
        targetOwnerId: String(inv.ownerId || '').slice(0, 128),
        reason,
        detail: `Mengarsipkan undangan "${String(inv.title || id).slice(0, 120)}" (/${String(inv.slug || '-').slice(0, 80)})`.slice(0, 500),
        createdAt: now,
      });
    });

    return res.json({ ok: true, id, status: 'archived' });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/admin/invitations/:id/archive error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal mengarsipkan undangan.' });
  }
});

app.post('/api/admin/invitations/:id/unarchive', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-inv-mod:${req.user.uid}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak tindakan moderasi. Mohon tunggu sebentar.' });
    }
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }
    const reason = asString(req.body?.reason, 300);
    if (reason.length < 5) {
      return res.status(400).json({ error: 'Alasan pemulihan wajib diisi (minimal 5 karakter).' });
    }

    let restoredStatus = 'draft';
    await db.runTransaction(async (tx) => {
      const invRef = db.collection('invitations').doc(id);
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists) {
        throw Object.assign(new Error('Undangan tidak ditemukan.'), { status: 404 });
      }
      const inv = invSnap.data() || {};
      if (inv.status !== 'archived') {
        throw Object.assign(new Error('Hanya undangan berstatus diarsipkan yang dapat dipulihkan.'), { status: 400 });
      }
      restoredStatus = inv.previousStatus === 'expired' ? 'expired' : 'draft';
      const now = FieldValue.serverTimestamp();
      tx.update(invRef, {
        status: restoredStatus,
        previousStatus: FieldValue.delete(),
        archivedByAdmin: false,
        archivedReason: '',
        updatedAt: now,
      });
      tx.set(db.collection('admin_audit_logs').doc(), {
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'UNARCHIVE_INVITATION',
        targetType: 'invitation',
        targetId: id,
        targetTitle: String(inv.title || '').slice(0, 160),
        targetSlug: String(inv.slug || '').slice(0, 80),
        targetOwnerId: String(inv.ownerId || '').slice(0, 128),
        reason,
        detail: `Memulihkan undangan "${String(inv.title || id).slice(0, 120)}" (/${String(inv.slug || '-').slice(0, 80)}) ke ${restoredStatus}`.slice(0, 500),
        createdAt: now,
      });
    });

    return res.json({ ok: true, id, status: restoredStatus });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('POST /api/admin/invitations/:id/unarchive error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal memulihkan undangan.' });
  }
});

app.delete('/api/admin/invitations/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-inv-mod:${req.user.uid}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak tindakan moderasi. Mohon tunggu sebentar.' });
    }
    const id = asString(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return res.status(400).json({ error: 'ID undangan tidak valid.' });
    }
    const reason = asString(req.body?.reason, 300);
    if (reason.length < 5) {
      return res.status(400).json({ error: 'Alasan penghapusan permanen wajib diisi (minimal 5 karakter).' });
    }

    await db.runTransaction(async (tx) => {
      const invRef = db.collection('invitations').doc(id);
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists) {
        throw Object.assign(new Error('Undangan tidak ditemukan.'), { status: 404 });
      }
      const inv = invSnap.data() || {};
      const currentSlug = inv.slug;
      let slugRef = null;
      let slugSnap = null;
      if (typeof currentSlug === 'string' && currentSlug) {
        slugRef = db.collection('slugs').doc(currentSlug);
        slugSnap = await tx.get(slugRef);
      }
      if (slugRef && slugSnap?.exists && slugSnap.data()?.invitationId === id) {
        tx.delete(slugRef);
      }
      tx.delete(invRef);
      tx.set(db.collection('admin_audit_logs').doc(), {
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'DELETE_INVITATION',
        targetType: 'invitation',
        targetId: id,
        targetTitle: String(inv.title || '').slice(0, 160),
        targetSlug: String(inv.slug || '').slice(0, 80),
        targetOwnerId: String(inv.ownerId || '').slice(0, 128),
        reason,
        detail: `Menghapus permanen undangan "${String(inv.title || id).slice(0, 120)}" (/${String(inv.slug || '-').slice(0, 80)})`.slice(0, 500),
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    const collections = ['invitation_media', 'guests', 'rsvps', 'wishes'];
    const settled = await Promise.allSettled(
      collections.map((col) => deleteByField(col, 'invitationId', id))
    );
    const failures = settled
      .map((r, idx) => (r.status === 'rejected' ? { collection: collections[idx], error: r.reason?.message || String(r.reason) } : null))
      .filter(Boolean);
    if (failures.length > 0) {
      console.error('ORPHAN_CLEANUP_INCOMPLETE', { invitationId: id, failures });
    }

    return res.json({ ok: true, id, cleanupIncomplete: failures.length > 0 });
  } catch (err) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500;
    console.error('DELETE /api/admin/invitations/:id error:', err?.message || err);
    return res.status(status).json({ error: status < 500 ? err.message : 'Gagal menghapus undangan.' });
  }
});

app.post('/api/admin/templates', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!checkRateLimit(`admin-tpl-write:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak perubahan template. Mohon tunggu sebentar.' });
    }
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
      actorUid: req.user.uid,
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
    if (!checkRateLimit(`admin-tpl-write:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak perubahan template. Mohon tunggu sebentar.' });
    }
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
      actorUid: req.user.uid,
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
    if (!checkRateLimit(`admin-settings-write:${req.user.uid}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak perubahan pengaturan. Mohon tunggu sebentar.' });
    }
    const appName = asString(req.body?.appName, 80) || 'e-invitation';
    const tagline = asString(req.body?.tagline, 200);
    const supportText = asString(req.body?.supportText, 400);
    const rawMax = req.body?.maxFreeInvitations;
    const parsedMax = Number(rawMax);
    if (rawMax === '' || rawMax === null || rawMax === undefined || !Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1000) {
      return res.status(400).json({ error: 'Batas maksimal undangan harus berupa bilangan bulat antara 1 dan 1000.' });
    }
    const maxFreeInvitations = parsedMax;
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
      actorUid: req.user.uid,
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
      .select('slug', 'updatedAt', 'publishedAt', 'ownerId', 'archivedByAdmin')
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
      if (data.archivedByAdmin === true || !isValidSlug(slug) || !activeOwners.has(String(data.ownerId || ''))) continue;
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

const distAssetsDir = path.join(distDir, 'assets');
if (fs.existsSync(distAssetsDir)) {
  app.use('/assets', express.static(distAssetsDir, { index: false, maxAge: '1y', immutable: true }));
}
app.get('/assets/*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(404).type('text/plain').send('Asset not found');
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
  const ogTitle = meta.ogTitle || meta.title;
  const imageUrl = String(meta.image || '');
  const isSecureImage = imageUrl.startsWith('https://');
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
    `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    isSecureImage ? `<meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />` : '',
    meta.imageType ? `<meta property="og:image:type" content="${escapeHtml(meta.imageType)}" />` : '',
    meta.imageWidth ? `<meta property="og:image:width" content="${escapeHtml(String(meta.imageWidth))}" />` : '',
    meta.imageHeight ? `<meta property="og:image:height" content="${escapeHtml(String(meta.imageHeight))}" />` : '',
    meta.imageAlt ? `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}" />` : '',
    meta.url ? `<meta property="og:url" content="${escapeHtml(meta.url)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    meta.imageAlt ? `<meta name="twitter:image:alt" content="${escapeHtml(meta.imageAlt)}" />` : '',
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
    const configuredBase = typeof process.env.PUBLIC_BASE_URL === 'string' && isHttpsUrl(process.env.PUBLIC_BASE_URL)
      ? process.env.PUBLIC_BASE_URL.replace(/\/+$/, '')
      : '';
    const origin = configuredBase || CANONICAL_BASE_URL;
    const baseHtml = readIndexHtml();

    if (!inv) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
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

    if (inv.status === 'archived' || inv.archivedByAdmin === true || inv.status === 'expired') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.status(410).send(
        injectOgMeta(baseHtml, {
          title: 'e-invitation | Undangan Tidak Aktif',
          description:
            inv.status === 'archived' || inv.archivedByAdmin === true
              ? 'Undangan ini telah diarsipkan oleh penyelenggara.'
              : 'Masa aktif undangan ini telah berakhir.',
          image: origin ? `${origin}/og-default.png` : '/og-default.png',
          url: origin ? `${origin}/${encodeURIComponent(slug)}` : '',
          robots: 'noindex, nofollow',
        })
      );
    }

    if (inv.status !== 'published' || !(await isOwnerActive(inv.ownerId))) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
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

    let guestName = asString(req.query.to, 80);
    if (!guestName) {
      const rawCode = asString(req.query.code, 32);
      if (rawCode && /^[A-Za-z0-9_-]{3,32}$/.test(rawCode)) {
        const gDoc = await db.collection('guests').doc(`${inv.id}_${rawCode.toUpperCase()}`).get();
        if (gDoc.exists && gDoc.data()?.invitationId === inv.id) {
          guestName = asString(gDoc.data()?.guestName, 80);
        }
      }
    }

    const title = guestName ? `e-invitation | ${inv.title} (Untuk ${guestName})` : `e-invitation | ${inv.title}`;
    const ogTitle = guestName ? `${inv.title} — Untuk ${guestName}` : inv.title;
    const description = buildPublicSummary(inv) || 'Buka undangan digital untuk melihat detail acara, lokasi, dan konfirmasi kehadiran.';
    const ogMedia = await resolveInvitationOgMedia(inv);
    let ogImage = `${origin}/og-default.png`;
    let imageType = 'image/png';
    let imageWidth = 1200;
    let imageHeight = 630;
    if (ogMedia) {
      ogImage = `${origin}/api/og/${encodeURIComponent(slug)}.${ogMedia.ext}?v=${encodeURIComponent(ogMedia.id)}`;
      imageType = ogMedia.mimeType;
      imageWidth = ogMedia.width;
      imageHeight = ogMedia.height;
    } else if (inv.coverPhotoUrl && isHttpsUrl(inv.coverPhotoUrl)) {
      ogImage = inv.coverPhotoUrl;
      imageType = '';
      imageWidth = null;
      imageHeight = null;
    }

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

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.send(
      injectOgMeta(baseHtml, {
        title,
        ogTitle,
        description,
        image: ogImage,
        imageType,
        imageWidth,
        imageHeight,
        imageAlt: inv.title,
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
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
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
