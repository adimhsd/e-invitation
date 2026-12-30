import { useState } from 'react';
import { Copy, Check, Share2, X, ExternalLink, AlertTriangle } from 'lucide-react';
import { QrCodeBox } from './QrCodeBox';
import { buildWhatsappShareUrl, buildWhatsappText } from '../utils/whatsapp';
import { useToast } from '../context/ToastContext';
import type { InvitationStatus } from '../types/invitation';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  slug: string;
  status?: InvitationStatus;
  whatsappTemplate?: string;
}

export function ShareModal({ open, onClose, title, slug, status, whatsappTemplate }: ShareModalProps) {
  const { showToast } = useToast();
  const [guestName, setGuestName] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  if (!open) return null;

  const baseUrl = `${window.location.origin}/${slug}`;
  const targetUrl = guestName.trim()
    ? `${baseUrl}?to=${encodeURIComponent(guestName.trim())}`
    : baseUrl;
  const waText = buildWhatsappText({
    template: whatsappTemplate,
    link: targetUrl,
    title,
    guestName: guestName.trim(),
  });
  const waUrl = buildWhatsappShareUrl(waText);

  const copyText = async (text: string, which: 'url' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'url') {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1800);
        showToast('Tautan undangan disalin.', 'success');
      } else {
        setCopiedMsg(true);
        setTimeout(() => setCopiedMsg(false), 1800);
        showToast('Pesan WhatsApp disalin.', 'success');
      }
    } catch {
      showToast('Gagal menyalin otomatis. Salin secara manual.', 'error');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bagikan Undangan"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="yaru-card"
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '1.35rem',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Share2 size={18} style={{ color: 'var(--color-primary)' }} />
            Bagikan Undangan
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="yaru-btn-secondary"
            style={{ padding: '0.32rem' }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {status && status !== 'published' && (
            <div
              role="alert"
              style={{
                display: 'flex',
                gap: '0.55rem',
                alignItems: 'flex-start',
                padding: '0.7rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid var(--accent-amber)',
                backgroundColor: 'rgba(245, 194, 17, 0.12)',
                color: 'var(--text-primary)',
                fontSize: '0.82rem',
                lineHeight: 1.45,
              }}
            >
              <AlertTriangle size={16} style={{ color: 'var(--accent-amber)', flexShrink: 0, marginTop: '0.1rem' }} />
              <span>
                Undangan ini masih berstatus{' '}
                <strong>
                  {status === 'draft' ? 'Draft' : status === 'archived' ? 'Diarsipkan' : 'Kedaluwarsa'}
                </strong>
                . Tautan publik akan menampilkan halaman{' '}
                <strong>HTTP {status === 'draft' ? '404' : '410'}</strong> sampai undangan dipublikasikan.
              </span>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
              Nama Tamu Personal (Opsional)
            </label>
            <input
              type="text"
              className="yaru-input"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Mis. Bapak Budi Santoso"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
              Tautan Publik
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input type="text" readOnly value={targetUrl} className="yaru-input font-mono-yaru" style={{ fontSize: '0.82rem' }} />
              <button
                type="button"
                className="yaru-btn-secondary"
                onClick={() => copyText(targetUrl, 'url')}
                style={{ flexShrink: 0 }}
              >
                {copiedUrl ? <Check size={15} /> : <Copy size={15} />}
                {copiedUrl ? 'Disalin' : 'Salin'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', padding: '0.35rem 0' }}>
            <QrCodeBox value={targetUrl} size={136} label={`/${slug}`} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
              Pratinjau Pesan WhatsApp
            </label>
            <textarea
              readOnly
              rows={6}
              className="yaru-textarea"
              value={waText}
              style={{ fontSize: '0.82rem', lineHeight: 1.45 }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="yaru-btn-primary"
              style={{ flex: 1, textDecoration: 'none', minWidth: '170px' }}
            >
              <ExternalLink size={15} />
              Kirim via WhatsApp
            </a>
            <button
              type="button"
              className="yaru-btn-secondary"
              onClick={() => copyText(waText, 'msg')}
              style={{ flex: 1, minWidth: '140px' }}
            >
              {copiedMsg ? <Check size={15} /> : <Copy size={15} />}
              {copiedMsg ? 'Pesan Disalin' : 'Salin Pesan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
