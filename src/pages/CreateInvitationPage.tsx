import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Upload, Sparkles, Globe, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EVENT_CATEGORIES, getCategoryDef } from '../config/categories';
import {
  BUILT_IN_TEMPLATES,
  COLOR_PALETTES,
  DEFAULT_ENABLED_SECTIONS,
  DEFAULT_SECTION_ORDER,
  FONT_OPTIONS,
  getDefaultDesign,
  ORNAMENT_OPTIONS,
} from '../config/templates';
import type {
  AnimationKey,
  DesignSettings,
  EventCategoryId,
  FontKey,
  OrnamentKey,
  TemplateDoc,
} from '../types/invitation';
import { compressImageFile } from '../utils/imageCompress';
import { DEFAULT_WHATSAPP_MESSAGE, slugifyText } from '../utils/whatsapp';
import { InvitationRenderer } from '../components/InvitationRenderer';
import { OrnamentDivider } from '../components/Ornaments';
import { MusicUrlHelp } from '../components/MusicUrlHelp';

export function CreateInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, requireAuth, getIdToken, isDeactivated } = useAuth();
  const { showToast } = useToast();

  const initialCat = (searchParams.get('category') as EventCategoryId) || 'wedding';
  const validInitialCat = EVENT_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : 'wedding';
  const initialTpl = searchParams.get('template') || getCategoryDef(validInitialCat).defaultTemplateId;

  const [step, setStep] = useState(1);
  const [templates, setTemplates] = useState<TemplateDoc[]>(BUILT_IN_TEMPLATES);
  const [disabledCategories, setDisabledCategories] = useState<string[]>([]);

  const [category, setCategory] = useState<EventCategoryId>(validInitialCat);
  const [templateId, setTemplateId] = useState(initialTpl);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'ok' | 'taken'>('idle');
  const [slugHint, setSlugHint] = useState('');
  const [eventData, setEventData] = useState<Record<string, string>>({});
  const [designSettings, setDesignSettings] = useState<DesignSettings>(() => getDefaultDesign(initialTpl));
  const [coverPreview, setCoverPreview] = useState('');
  const [coverMedia, setCoverMedia] = useState<{ mimeType: 'image/webp' | 'image/jpeg'; dataBase64: string } | null>(null);
  const [externalCoverUrl, setExternalCoverUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const catDef = getCategoryDef(category);

  useEffect(() => {
    fetch('/api/public/templates')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.templates?.length) setTemplates(json.templates);
      })
      .catch(() => {});

    fetch('/api/public/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.disabledCategories) setDisabledCategories(json.disabledCategories);
      })
      .catch(() => {});
  }, []);

  const availableCategories = EVENT_CATEGORIES.filter((c) => !disabledCategories.includes(c.id));

  const handleSelectCategory = (id: EventCategoryId) => {
    setCategory(id);
    const def = getCategoryDef(id);
    setTemplateId(def.defaultTemplateId);
    setDesignSettings(getDefaultDesign(def.defaultTemplateId));
  };

  const handleSelectTemplate = (tpl: TemplateDoc) => {
    setTemplateId(tpl.id);
    setDesignSettings({ ...tpl.configuration });
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slug || slug === slugifyText(title)) {
      setSlug(slugifyText(val));
      setSlugStatus('idle');
    }
  };

  const checkSlugAvailability = async (rawSlug: string) => {
    const clean = slugifyText(rawSlug);
    setSlug(clean);
    if (clean.length < 4) {
      setSlugStatus('taken');
      setSlugHint('Minimal 4 karakter.');
      return;
    }
    if (!user) {
      setSlugStatus('idle');
      setSlugHint('Ketersediaan URL akan diverifikasi saat Anda menyimpan undangan.');
      return;
    }
    setSlugStatus('checking');
    try {
      const token = await getIdToken();
      const resp = await fetch(`/api/slugs/check?slug=${encodeURIComponent(clean)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json();
      if (json.available) {
        setSlugStatus('ok');
        setSlugHint(`/${clean} tersedia!`);
      } else {
        setSlugStatus('taken');
        setSlugHint(json.reason || 'Tautan tidak tersedia.');
      }
    } catch {
      setSlugStatus('idle');
      setSlugHint('Gagal memeriksa tautan.');
    }
  };

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, { preferJpeg: true });
      setCoverMedia({ mimeType: compressed.mimeType, dataBase64: compressed.dataBase64 });
      setCoverPreview(compressed.previewUrl);
      setExternalCoverUrl('');
      showToast(`Foto berhasil dikompresi (${compressed.sizeKB} KB).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses foto.', 'error');
    }
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    const cleanTitle = title.trim();
    const cleanSlug = slugifyText(slug || cleanTitle);
    if (!cleanTitle) {
      showToast('Judul undangan wajib diisi.', 'error');
      setStep(3);
      return;
    }
    if (cleanSlug.length < 4) {
      showToast('URL undangan minimal 4 karakter.', 'error');
      setStep(3);
      return;
    }

    const mapsUrl = String(eventData.mapsUrl || '').trim();
    const googleMapsRe =
      /^https:\/\/(((www\.)?google\.(com|co\.id|co\.uk|co\.jp|co\.in|co\.nz|co\.za|co\.kr|co\.th|com\.au|com\.sg|com\.my|com\.ph|com\.br|com\.mx|com\.tr|com\.tw|com\.hk|com\.vn|de|fr|es|it|nl|ca|pl|se|ch|at|be|dk|fi|no|pt|ie)\/maps([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(maps\.google\.(com|co\.id|co\.uk|co\.jp|co\.in|co\.nz|co\.za|co\.kr|co\.th|com\.au|com\.sg|com\.my|com\.ph|com\.br|com\.mx|com\.tr|com\.tw|com\.hk|com\.vn|de|fr|es|it|nl|ca|pl|se|ch|at|be|dk|fi|no|pt|ie)((\/maps([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(\/?([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)))|(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?)|(goo\.gl\/maps\/[A-Za-z0-9_-]+([?][A-Za-z0-9._~:/?#[\]@!$&*+,=%()-]*)?))$/;
    const dotSegmentRe = /(\/|%2f)(\.|%2e){1,2}(\/|%2f|[?#]|$)/i;
    if (mapsUrl && (!googleMapsRe.test(mapsUrl) || dotSegmentRe.test(mapsUrl))) {
      showToast('Tautan Google Maps harus berupa URL https:// Google Maps yang valid.', 'error');
      setStep(3);
      return;
    }
    const hostHttpsRe = /^https:\/\/([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%-]*)?$/;
    const musicUrl = String(designSettings.musicUrl || '').trim();
    const bgUrl = String(designSettings.backgroundImageUrl || '').trim();
    const finalCoverExternal = externalCoverUrl.trim();
    if (musicUrl && !hostHttpsRe.test(musicUrl)) {
      showToast('URL musik latar harus berupa https:// yang valid.', 'error');
      setStep(4);
      return;
    }
    if (bgUrl && !hostHttpsRe.test(bgUrl)) {
      showToast('URL gambar latar harus berupa https:// yang valid.', 'error');
      setStep(4);
      return;
    }
    if (finalCoverExternal && !hostHttpsRe.test(finalCoverExternal)) {
      showToast('URL foto utama eksternal harus berupa https:// yang valid.', 'error');
      setStep(4);
      return;
    }

    setSubmitting(true);
    try {
      const authedUser = await requireAuth();
      if (!authedUser) {
        setSubmitting(false);
        return;
      }
      if (isDeactivated) {
        showToast('Akun Anda sedang dinonaktifkan.', 'error');
        setSubmitting(false);
        return;
      }

      const baseEventData: Record<string, string> = {
        ...eventData,
        mapsUrl,
        greeting: eventData.greeting || catDef.defaultGreeting,
        closing: eventData.closing || catDef.defaultClosing,
      };
      if (category === 'wedding' && baseEventData.receptionDate && !baseEventData.date) {
        baseEventData.date = baseEventData.receptionDate;
      }
      if (category === 'wedding' && baseEventData.receptionTime && !baseEventData.time) {
        baseEventData.time = baseEventData.receptionTime;
      }

      const token = await authedUser.getIdToken();
      const createResp = await fetch('/api/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: cleanTitle.slice(0, 160),
          category,
          slug: cleanSlug,
          templateId,
          status: targetStatus,
          eventData: baseEventData,
          designSettings: { ...designSettings, musicUrl, backgroundImageUrl: bgUrl },
          sections: DEFAULT_SECTION_ORDER,
          enabledSections: DEFAULT_ENABLED_SECTIONS,
          settings: {
            allowRsvp: true,
            allowWishes: true,
            moderateWishes: false,
            showGuestbookPublic: true,
            whatsappMessage: profile?.defaultWhatsappMessage || DEFAULT_WHATSAPP_MESSAGE,
          },
          coverPhotoUrl: finalCoverExternal,
        }),
      });
      const createJson = await createResp.json();
      if (!createResp.ok) {
        if (createResp.status === 409) {
          setSlugStatus('taken');
          setSlugHint(createJson.error || 'Tautan tidak tersedia.');
          setStep(3);
        }
        showToast(createJson.error || 'Gagal menyimpan undangan.', 'error');
        setSubmitting(false);
        return;
      }

      const newInvId: string = createJson.id;
      let coverUploadFailed = false;

      if (coverMedia) {
        try {
          const mediaResp = await fetch(`/api/invitations/${encodeURIComponent(newInvId)}/media`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              kind: 'cover',
              mimeType: coverMedia.mimeType,
              dataBase64: coverMedia.dataBase64,
              caption: 'Foto Utama',
              sortOrder: 0,
              setAsCover: true,
            }),
          });
          if (!mediaResp.ok) {
            coverUploadFailed = true;
            showToast('Undangan tersimpan, namun foto utama gagal diunggah. Anda dapat mengunggahnya di halaman Edit.', 'error');
          }
        } catch {
          coverUploadFailed = true;
          showToast('Undangan tersimpan, namun foto utama gagal diunggah. Anda dapat mengunggahnya di halaman Edit.', 'error');
        }
      }

      if (!coverUploadFailed) {
        showToast(
          targetStatus === 'published' ? 'Undangan berhasil dipublikasikan!' : 'Undangan disimpan sebagai draf!',
          'success'
        );
      }
      navigate(`/dashboard/invitations/${newInvId}/edit`, { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan undangan.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const stepsMeta = [
    { num: 1, label: 'Kategori Acara' },
    { num: 2, label: 'Pilih Template' },
    { num: 3, label: 'Info Acara' },
    { num: 4, label: 'Desain & Simpan' },
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <span className="font-mono-yaru" style={{ fontSize: '0.74rem', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
          Wizard Pembuatan
        </span>
        <h1 style={{ margin: '0.2rem 0 0', fontSize: 'var(--fs-section-title)', fontWeight: 700 }}>
          Buat Undangan Baru
        </h1>
      </div>

      {/* Stepper */}
      <div className="yaru-card" style={{ padding: '0.8rem', marginBottom: '1.35rem', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.45rem' }}>
        {stepsMeta.map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              style={{
                padding: '0.5rem 0.45rem',
                borderRadius: '8px',
                border: active ? '1px solid var(--color-primary)' : '1px solid var(--border-subtle)',
                backgroundColor: active ? 'rgba(233, 84, 32, 0.14)' : 'var(--bg-elevated)',
                color: active ? 'var(--color-primary)' : done ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                fontWeight: active ? 700 : 500,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
              }}
            >
              {done ? <Check size={14} /> : <span className="font-mono-yaru">{s.num}.</span>}
              <span className="hidden sm:inline">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Category */}
      {step === 1 && (
        <div>
          <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.15rem', fontWeight: 700 }}>1. Pilih Kategori Acara</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.85rem' }}>
            {availableCategories.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCategory(c.id)}
                  className="yaru-card"
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: active ? 'var(--color-primary)' : 'var(--border-subtle)',
                    backgroundColor: active ? 'rgba(233, 84, 32, 0.08)' : 'var(--bg-card)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '999px',
                        backgroundColor: c.badgeColor,
                      }}
                    />
                    {active && <Check size={16} style={{ color: 'var(--color-primary)' }} />}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.98rem', marginBottom: '0.25rem' }}>{c.label}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{c.description}</div>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" className="yaru-btn-primary" onClick={() => setStep(2)}>
              Lanjut Pilih Template
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Template */}
      {step === 2 && (
        <div>
          <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.15rem', fontWeight: 700 }}>
            2. Pilih Template untuk {catDef.label}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: '0.85rem' }}>
            {templates.map((tpl) => {
              const active = templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className="yaru-card"
                  style={{
                    padding: 0,
                    overflow: 'hidden',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: active ? 'var(--color-primary)' : 'var(--border-subtle)',
                    boxShadow: active ? '0 0 0 2px var(--color-primary)' : 'var(--shadow-card)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div
                    style={{
                      padding: '1.2rem 1rem',
                      backgroundColor: tpl.configuration.backgroundColor,
                      color: tpl.configuration.textColor,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '1.15rem', color: tpl.configuration.primaryColor }}>
                      {tpl.name}
                    </div>
                    <OrnamentDivider
                      type={tpl.configuration.ornament}
                      color={tpl.configuration.primaryColor}
                      accent={tpl.configuration.accentColor}
                    />
                    <div style={{ fontSize: '0.72rem', opacity: 0.78 }}>{catDef.label}</div>
                  </div>
                  <div style={{ padding: '0.8rem 0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{tpl.name}</strong>
                      {active && <Check size={16} style={{ color: 'var(--color-primary)' }} />}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{tpl.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.25rem' }}>
            <button type="button" className="yaru-btn-secondary" onClick={() => setStep(1)}>
              <ArrowLeft size={16} /> Kembali
            </button>
            <button type="button" className="yaru-btn-primary" onClick={() => setStep(3)}>
              Lanjut Isi Info Acara
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Event Info */}
      {step === 3 && (
        <div className="yaru-card" style={{ padding: '1.35rem' }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 700 }}>
            3. Informasi Acara ({catDef.label})
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.95rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Judul Undangan *
              </label>
              <input
                type="text"
                maxLength={160}
                className="yaru-input"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder={`Mis. ${catDef.demoTitle}`}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                Tautan URL Unik (Slug) *
              </label>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="text"
                  maxLength={80}
                  className="yaru-input font-mono-yaru"
                  value={slug}
                  onChange={(e) => {
                    setSlug(slugifyText(e.target.value));
                    setSlugStatus('idle');
                  }}
                  placeholder="adi-dan-siti-2027"
                />
                <button
                  type="button"
                  className="yaru-btn-secondary"
                  onClick={() => checkSlugAvailability(slug || title)}
                  style={{ flexShrink: 0, fontSize: '0.8rem' }}
                >
                  Cek
                </button>
              </div>
              {slugHint && (
                <div
                  className="font-mono-yaru"
                  style={{
                    fontSize: '0.73rem',
                    marginTop: '0.25rem',
                    color: slugStatus === 'ok' ? 'var(--accent-emerald)' : slugStatus === 'taken' ? 'var(--accent-danger)' : 'var(--text-muted)',
                  }}
                >
                  {slugHint}
                </div>
              )}
            </div>

            {catDef.fields.map((field) => (
              <div
                key={field.key}
                style={{ gridColumn: field.type === 'textarea' ? '1 / -1' : undefined }}
              >
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {field.label} {field.required ? '*' : '(Opsional)'}
                </label>
                {field.type === 'textarea' ? (
                  <textarea
                    rows={3}
                    maxLength={field.maxLength}
                    className="yaru-textarea"
                    value={eventData[field.key] || ''}
                    onChange={(e) => setEventData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                  />
                ) : (
                  <input
                    type={field.type}
                    maxLength={field.maxLength}
                    className="yaru-input"
                    value={eventData[field.key] || ''}
                    onChange={(e) => setEventData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                  />
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.35rem' }}>
            <button type="button" className="yaru-btn-secondary" onClick={() => setStep(2)}>
              <ArrowLeft size={16} /> Kembali
            </button>
            <button
              type="button"
              className="yaru-btn-primary"
              onClick={() => {
                if (!title.trim()) {
                  showToast('Isi judul undangan terlebih dahulu.', 'error');
                  return;
                }
                setStep(4);
              }}
            >
              Lanjut Kustomisasi Desain
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Customize & Save */}
      {step === 4 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
          <div className="yaru-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Sparkles size={17} style={{ color: 'var(--color-primary)' }} />
              4. Kustomisasi Desain &amp; Foto
            </h2>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>Palet Warna Cepat</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {COLOR_PALETTES.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() =>
                      setDesignSettings((d) => ({
                        ...d,
                        primaryColor: p.primary,
                        accentColor: p.accent,
                        backgroundColor: p.bg,
                        surfaceColor: p.surface,
                        textColor: p.text,
                      }))
                    }
                    className="yaru-btn-secondary"
                    style={{ padding: '0.28rem 0.55rem', fontSize: '0.75rem' }}
                  >
                    <span style={{ width: '11px', height: '11px', borderRadius: '999px', backgroundColor: p.primary }} />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem' }}>Warna Utama</label>
                <input
                  type="color"
                  value={designSettings.primaryColor}
                  onChange={(e) => setDesignSettings((d) => ({ ...d, primaryColor: e.target.value }))}
                  style={{ width: '100%', height: '38px', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: 'transparent' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem' }}>Warna Aksen</label>
                <input
                  type="color"
                  value={designSettings.accentColor}
                  onChange={(e) => setDesignSettings((d) => ({ ...d, accentColor: e.target.value }))}
                  style={{ width: '100%', height: '38px', borderRadius: '8px', border: '1px solid var(--border-subtle)', background: 'transparent' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem' }}>Font Judul</label>
                <select
                  className="yaru-select"
                  value={designSettings.fontHeading}
                  onChange={(e) => setDesignSettings((d) => ({ ...d, fontHeading: e.target.value as FontKey }))}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.key} value={f.key}>{f.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem' }}>Font Isi</label>
                <select
                  className="yaru-select"
                  value={designSettings.fontBody}
                  onChange={(e) => setDesignSettings((d) => ({ ...d, fontBody: e.target.value as FontKey }))}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.key} value={f.key}>{f.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem' }}>Ornamen</label>
                <select
                  className="yaru-select"
                  value={designSettings.ornament}
                  onChange={(e) => setDesignSettings((d) => ({ ...d, ornament: e.target.value as OrnamentKey }))}
                >
                  {ORNAMENT_OPTIONS.map((o) => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.25rem' }}>Animasi</label>
                <select
                  className="yaru-select"
                  value={designSettings.animation}
                  onChange={(e) => setDesignSettings((d) => ({ ...d, animation: e.target.value as AnimationKey }))}
                >
                  <option value="fade-up">Fade Up</option>
                  <option value="fade">Fade Lembut</option>
                  <option value="zoom">Zoom Halus</option>
                  <option value="none">Tanpa Animasi</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Foto Utama (Otomatis dikompresi)
              </label>
              <label className="yaru-btn-secondary" style={{ width: '100%', cursor: 'pointer' }}>
                <Upload size={15} />
                {coverPreview ? 'Ganti Foto Utama' : 'Unggah Foto Utama'}
                <input type="file" accept="image/*" onChange={handleCoverFile} hidden />
              </label>
              <input
                type="url"
                className="yaru-input"
                style={{ marginTop: '0.45rem', fontSize: '0.82rem' }}
                value={externalCoverUrl}
                onChange={(e) => {
                  setExternalCoverUrl(e.target.value);
                  if (e.target.value.startsWith('https://')) {
                    setCoverMedia(null);
                    setCoverPreview(e.target.value);
                  }
                }}
                placeholder="Atau tempel URL foto https://..."
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                URL Musik Latar (Opsional, format MP3 https://)
              </label>
              <input
                type="url"
                className="yaru-input"
                value={designSettings.musicUrl || ''}
                onChange={(e) => setDesignSettings((d) => ({ ...d, musicUrl: e.target.value }))}
                placeholder="https://files.catbox.moe/namafile.mp3"
              />
              <MusicUrlHelp url={designSettings.musicUrl} />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" className="yaru-btn-secondary" onClick={() => setStep(3)}>
                <ArrowLeft size={15} /> Kembali
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSave('draft')}
                className="yaru-btn-secondary"
                style={{ flex: 1 }}
              >
                <Save size={15} />
                {submitting ? 'Menyimpan...' : 'Simpan Draft'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSave('published')}
                className="yaru-btn-primary"
                style={{ flex: 1 }}
              >
                <Globe size={15} />
                {submitting ? 'Memproses...' : 'Publikasikan'}
              </button>
            </div>
          </div>

          {/* Live preview frame */}
          <div
            className="yaru-card"
            style={{
              overflow: 'hidden',
              position: 'sticky',
              top: '72px',
              maxHeight: '80vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              className="font-mono-yaru"
              style={{
                padding: '0.55rem 0.9rem',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                fontSize: '0.74rem',
                color: 'var(--text-muted)',
              }}
            >
              Pratinjau Langsung • /{slugifyText(slug || title) || 'tautan-anda'}
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <InvitationRenderer
                mode="preview"
                embedded
                invitation={{
                  title: title || catDef.demoTitle,
                  category,
                  slug: slugifyText(slug || title) || 'preview',
                  eventData: Object.keys(eventData).length > 0 ? eventData : catDef.demoEventData,
                  designSettings,
                  sections: DEFAULT_SECTION_ORDER,
                  enabledSections: DEFAULT_ENABLED_SECTIONS,
                  coverPhotoUrl: coverPreview,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
