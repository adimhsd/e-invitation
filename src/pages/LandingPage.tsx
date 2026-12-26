import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Eye,
  Users,
  MessageSquareHeart,
  Share2,
  QrCode,
  Palette,
  Layers,
  X,
  CheckCircle2,
} from 'lucide-react';
import { EVENT_CATEGORIES, getCategoryDef } from '../config/categories';
import { BUILT_IN_TEMPLATES, DEFAULT_ENABLED_SECTIONS, DEFAULT_SECTION_ORDER } from '../config/templates';
import type { EventCategoryId, TemplateDoc } from '../types/invitation';
import { InvitationRenderer } from '../components/InvitationRenderer';
import { OrnamentDivider } from '../components/Ornaments';

export function LandingPage() {
  const [templates, setTemplates] = useState<TemplateDoc[]>(BUILT_IN_TEMPLATES);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [demoCategory, setDemoCategory] = useState<EventCategoryId | null>(null);
  const [demoTemplateId, setDemoTemplateId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/public/templates')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.templates && Array.isArray(json.templates) && json.templates.length > 0) {
          setTemplates(json.templates);
        }
      })
      .catch(() => {});
  }, []);

  const filteredTemplates =
    selectedCat === 'all'
      ? templates
      : templates.filter((t) => t.categories.includes(selectedCat as EventCategoryId));

  const openDemo = (catId: EventCategoryId, tplId?: string) => {
    setDemoCategory(catId);
    setDemoTemplateId(tplId || getCategoryDef(catId).defaultTemplateId);
  };

  const activeDemoCat = demoCategory ? getCategoryDef(demoCategory) : null;
  const activeDemoTpl =
    templates.find((t) => t.id === demoTemplateId) ||
    BUILT_IN_TEMPLATES.find((t) => t.id === demoTemplateId) ||
    BUILT_IN_TEMPLATES[0];

  const featuredDemos: EventCategoryId[] = ['wedding', 'khitanan', 'tasyakuran', 'halal_bihalal'];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      {/* Hero */}
      <section
        className="yaru-card"
        style={{
          padding: 'var(--section-pad)',
          background:
            'linear-gradient(135deg, rgba(233, 84, 32, 0.12), rgba(119, 33, 111, 0.16) 55%, var(--bg-card))',
          marginBottom: '2rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ width: '100%', padding: '0.5rem 0' }}>
          <span
            className="yaru-pill"
            style={{
              backgroundColor: 'rgba(233, 84, 32, 0.16)',
              color: 'var(--color-primary)',
              border: '1px solid rgba(233, 84, 32, 0.35)',
              marginBottom: '1rem',
            }}
          >
            <Sparkles size={13} />
            Multi-Event Digital Invitation
          </span>

          <h1
            style={{
              margin: '0 0 0.85rem',
              fontSize: 'clamp(1.7rem, 4vw, 2.75rem)',
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
            }}
          >
            Buat undangan digital{' '}
            <span style={{ color: 'var(--color-primary)' }}>elegan &amp; praktis</span>{' '}
            untuk setiap momen spesial Anda.
          </h1>

          <p
            style={{
              margin: '0 0 1.45rem',
              fontSize: 'clamp(0.92rem, 2vw, 1.06rem)',
              color: 'var(--text-secondary)',
              lineHeight: 1.65,
              width: '100%',
            }}
          >
            Satu akun untuk membuat berbagai undangan: pernikahan, khitanan, tasyakuran, halal bihalal,
            ulang tahun, reuni, seminar, hingga rapat komunitas. Lengkap dengan URL unik, RSVP, buku tamu,
            daftar tamu personal, dan tombol bagikan WhatsApp.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem' }}>
            <Link to="/dashboard/create" className="yaru-btn-primary" style={{ textDecoration: 'none', padding: '0.68rem 1.25rem' }}>
              Buat Undangan Sekarang
              <ArrowRight size={16} />
            </Link>
            <button
              type="button"
              onClick={() => openDemo('wedding')}
              className="yaru-btn-secondary"
              style={{ padding: '0.68rem 1.15rem' }}
            >
              <Eye size={16} />
              Lihat Contoh Undangan
            </button>
          </div>

          <div
            style={{
              marginTop: '1.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.9rem',
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)' }} />
              Tamu buka tanpa login
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)' }} />
              Mobile-first untuk WhatsApp
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)' }} />
              Ekspor RSVP ke CSV
            </span>
          </div>
        </div>
      </section>

      {/* Featured interactive demo switcher */}
      <section style={{ marginBottom: '2.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Kategori Populer
            </span>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
              Contoh Undangan Siap Pakai
            </h2>
          </div>
          <Link to="/dashboard/create" style={{ color: 'var(--color-primary)', fontSize: '0.88rem', fontWeight: 600, textDecoration: 'none' }}>
            Lihat semua 12 kategori →
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.9rem' }}>
          {featuredDemos.map((id) => {
            const cat = getCategoryDef(id);
            const tpl = templates.find((t) => t.id === cat.defaultTemplateId) || BUILT_IN_TEMPLATES[0];
            return (
              <div
                key={id}
                className="yaru-card yaru-card-hover"
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <div
                  style={{
                    padding: '1.35rem 1rem',
                    textAlign: 'center',
                    backgroundColor: tpl.configuration.backgroundColor,
                    color: tpl.configuration.textColor,
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <span
                    className="font-mono-yaru"
                    style={{ fontSize: '0.68rem', color: tpl.configuration.accentColor, letterSpacing: '0.1em', textTransform: 'uppercase' }}
                  >
                    {cat.label} • {tpl.name}
                  </span>
                  <div
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: 700,
                      color: tpl.configuration.primaryColor,
                      marginTop: '0.35rem',
                    }}
                  >
                    {cat.demoTitle}
                  </div>
                  <OrnamentDivider
                    type={tpl.configuration.ornament}
                    color={tpl.configuration.primaryColor}
                    accent={tpl.configuration.accentColor}
                  />
                  <div style={{ fontSize: '0.76rem', opacity: 0.78 }}>{cat.demoEventData.venueName}</div>
                </div>
                <div style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: 1 }}>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1 }}>
                    {cat.description}
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="yaru-btn-secondary"
                      onClick={() => openDemo(id, tpl.id)}
                      style={{ flex: 1, fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}
                    >
                      <Eye size={14} />
                      Lihat Demo
                    </button>
                    <Link
                      to={`/dashboard/create?category=${id}`}
                      className="yaru-btn-primary"
                      style={{ flex: 1, fontSize: '0.82rem', padding: '0.45rem 0.65rem', textDecoration: 'none' }}
                    >
                      Gunakan
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Template Gallery */}
      <section id="templates" style={{ marginBottom: '2.5rem', scrollMarginTop: '84px' }}>
        <div style={{ marginBottom: '1rem' }}>
          <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Kustomisasi Tanpa Coding
          </span>
          <h2 style={{ margin: '0.2rem 0 0.75rem', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
            Pilih Identitas Template
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={selectedCat === 'all' ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', borderRadius: '999px' }}
            >
              Semua ({templates.length})
            </button>
            {EVENT_CATEGORIES.slice(0, 8).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={selectedCat === c.id ? 'yaru-btn-primary' : 'yaru-btn-secondary'}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', borderRadius: '999px' }}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: '0.9rem' }}>
          {filteredTemplates.map((tpl) => {
            const previewCatId: EventCategoryId =
              selectedCat !== 'all'
                ? (selectedCat as EventCategoryId)
                : tpl.categories[0] || 'wedding';
            return (
              <div key={tpl.id} className="yaru-card yaru-card-hover" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    height: '132px',
                    backgroundColor: tpl.configuration.backgroundColor,
                    backgroundImage: `radial-gradient(circle at 20% 20%, ${tpl.configuration.primaryColor}33, transparent 55%), radial-gradient(circle at 80% 80%, ${tpl.configuration.accentColor}38, transparent 55%)`,
                    color: tpl.configuration.textColor,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1rem',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontSize: '1.3rem', fontWeight: 700, color: tpl.configuration.primaryColor }}>
                    {tpl.name}
                  </div>
                  <OrnamentDivider
                    type={tpl.configuration.ornament}
                    color={tpl.configuration.primaryColor}
                    accent={tpl.configuration.accentColor}
                  />
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {[tpl.configuration.primaryColor, tpl.configuration.accentColor, tpl.configuration.surfaceColor].map((col, idx) => (
                      <span
                        key={idx}
                        style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '999px',
                          backgroundColor: col,
                          border: '1px solid rgba(255,255,255,0.35)',
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div style={{ padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{tpl.name}</div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45, flex: 1 }}>
                    {tpl.description}
                  </p>
                  <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.35rem' }}>
                    <button
                      type="button"
                      className="yaru-btn-secondary"
                      onClick={() => openDemo(previewCatId, tpl.id)}
                      style={{ flex: 1, fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                    >
                      Pratinjau
                    </button>
                    <Link
                      to={`/dashboard/create?category=${previewCatId}&template=${tpl.id}`}
                      className="yaru-btn-primary"
                      style={{ flex: 1, fontSize: '0.8rem', padding: '0.4rem 0.6rem', textDecoration: 'none' }}
                    >
                      Pilih
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature Highlights */}
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ marginBottom: '1rem' }}>
          <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Fitur Lengkap
          </span>
          <h2 style={{ margin: '0.2rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
            Semua yang Dibutuhkan Penyelenggara Acara
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.9rem' }}>
          {[
            { icon: Layers, title: '12 Kategori Acara Dinamis', desc: 'Formulir menyesuaikan otomatis untuk pernikahan, khitanan, tasyakuran, halal bihalal, seminar, rapat, hingga acara bebas.' },
            { icon: Palette, title: 'Kustomisasi Desain Mudah', desc: 'Atur warna utama, palet aksen, jenis font, latar belakang, ornamen, animasi, musik opsional, dan urutan bagian.' },
            { icon: Users, title: 'Daftar Tamu Personal & CSV', desc: 'Impor daftar tamu dari CSV dan hasilkan tautan personal (?to=Nama) dengan kode unik otomatis.' },
            { icon: MessageSquareHeart, title: 'RSVP & Buku Tamu Bermoderasi', desc: 'Pantau jumlah tamu hadir, ekspor RSVP ke CSV, aktif/nonaktifkan ucapan, dan moderasi sebelum tampil.' },
            { icon: Share2, title: 'Bagikan ke WhatsApp', desc: 'Format pesan siap kirim langsung ke WhatsApp lengkap dengan judul, deskripsi, dan gambar pratinjau rapi.' },
            { icon: QrCode, title: 'QR Code Siap Pindai', desc: 'Setiap undangan memiliki QR Code kontras tinggi yang mudah disematkan pada pesan atau materi cetak.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="yaru-card" style={{ padding: '1.15rem' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(233, 84, 32, 0.14)',
                    color: 'var(--color-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '0.75rem',
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: 'var(--fs-card-title)', fontWeight: 700 }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 'var(--fs-body)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-step workflow */}
      <section className="yaru-card" style={{ padding: 'var(--section-pad)', marginBottom: '2rem' }}>
        <h2 style={{ margin: '0 0 1rem', fontSize: 'var(--fs-section-title)', fontWeight: 700, textAlign: 'center' }}>
          Cara Membuat Undangan dalam 4 Langkah
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          {[
            { num: '01', title: 'Pilih Kategori & Template', desc: 'Tentukan jenis acara lalu pilih identitas visual yang paling sesuai.' },
            { num: '02', title: 'Isi Informasi & Foto', desc: 'Lengkapi detail acara pada formulir dinamis dan unggah foto utama maupun galeri.' },
            { num: '03', title: 'Sesuaikan & Preview', desc: 'Ubah warna, font, ornamen, atau susunan bagian sambil melihat pratinjau langsung.' },
            { num: '04', title: 'Publikasikan & Bagikan', desc: 'Dapatkan URL unik, bagikan lewat WhatsApp, dan pantau RSVP dari dashboard.' },
          ].map((s) => (
            <div key={s.num} style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
              <span className="font-mono-yaru" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                {s.num}
              </span>
              <h3 style={{ margin: '0.35rem 0 0.3rem', fontSize: '0.96rem', fontWeight: 700 }}>{s.title}</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="yaru-quote-box" style={{ padding: '1.75rem 1.25rem', textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 700 }}>
          Siap membagikan undangan digital Anda?
        </h2>
        <p style={{ margin: '0 auto 1.15rem', maxWidth: '520px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Mulai susun undangan pertama Anda sekarang. Simpan sebagai draf kapan saja dan publikasikan ketika semua detail sudah sempurna.
        </p>
        <Link to="/dashboard/create" className="yaru-btn-primary" style={{ textDecoration: 'none', padding: '0.68rem 1.35rem' }}>
          Mulai Buat Undangan Gratis
          <ArrowRight size={16} />
        </Link>
      </section>

      {/* Interactive Demo Modal */}
      {activeDemoCat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo Undangan Digital"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 85,
            backgroundColor: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.75rem',
          }}
          onClick={() => setDemoCategory(null)}
        >
          <div
            className="yaru-card"
            style={{
              width: '100%',
              maxWidth: '720px',
              height: '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '0.7rem 1rem',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.9rem' }}>Demo: {activeDemoCat.label}</strong>
                <select
                  className="yaru-select"
                  value={activeDemoTpl.id}
                  onChange={(e) => setDemoTemplateId(e.target.value)}
                  style={{ width: 'auto', padding: '0.28rem 0.6rem', fontSize: '0.8rem' }}
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      Template: {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Link
                  to={`/dashboard/create?category=${activeDemoCat.id}&template=${activeDemoTpl.id}`}
                  className="yaru-btn-primary"
                  style={{ padding: '0.35rem 0.72rem', fontSize: '0.8rem', textDecoration: 'none' }}
                >
                  Pakai Template Ini
                </Link>
                <button
                  type="button"
                  onClick={() => setDemoCategory(null)}
                  className="yaru-btn-secondary"
                  aria-label="Tutup demo"
                  style={{ padding: '0.35rem' }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              <InvitationRenderer
                mode="demo"
                invitation={{
                  title: activeDemoCat.demoTitle,
                  category: activeDemoCat.id,
                  slug: activeDemoCat.demoSlug,
                  eventData: activeDemoCat.demoEventData,
                  designSettings: activeDemoTpl.configuration,
                  sections: DEFAULT_SECTION_ORDER,
                  enabledSections: { ...DEFAULT_ENABLED_SECTIONS, cover: false, gallery: false },
                  settings: { allowRsvp: true, allowWishes: true, showGuestbookPublic: true },
                }}
                personalizedGuest={{
                  guestName: 'Bapak Budi Santoso',
                  guestCode: 'DEMO12',
                  attendanceStatus: 'pending',
                  numberOfGuests: 0,
                }}
                wishes={[
                  {
                    id: 'w-demo-1',
                    invitationId: 'demo',
                    guestName: 'Rina & Keluarga',
                    message: 'Selamat berbahagia! Semoga acara berjalan lancar dan penuh keberkahan.',
                    isApproved: true,
                    createdAt: new Date().toISOString(),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
