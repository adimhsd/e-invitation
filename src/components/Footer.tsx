import { useEffect, useState } from 'react';
import { Eye, Users } from 'lucide-react';

interface PublicStats {
  totalVisits: number;
  totalUsers: number;
}

const VISIT_DATE_KEY = 'e_inv_visit_date';
const numFmt = new Intl.NumberFormat('id-ID');

function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function Footer() {
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    let active = true;
    const today = getLocalDateKey();

    const loadStats = async () => {
      try {
        let alreadyRecorded = false;
        try {
          alreadyRecorded = sessionStorage.getItem(VISIT_DATE_KEY) === today;
        } catch {
          alreadyRecorded = false;
        }

        if (!alreadyRecorded) {
          const resp = await fetch('/api/public/visit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });
          if (resp.ok) {
            try {
              sessionStorage.setItem(VISIT_DATE_KEY, today);
            } catch {
              // ignore storage errors
            }
            const json = await resp.json().catch(() => null);
            if (active && json?.stats && typeof json.stats.totalVisits === 'number' && typeof json.stats.totalUsers === 'number') {
              setStats({
                totalVisits: json.stats.totalVisits,
                totalUsers: json.stats.totalUsers,
              });
              return;
            }
          }
        }

        const statsResp = await fetch('/api/public/stats');
        if (!statsResp.ok) return;
        const json = await statsResp.json().catch(() => null);
        if (active && json && typeof json.totalVisits === 'number' && typeof json.totalUsers === 'number') {
          setStats({
            totalVisits: json.totalVisits,
            totalUsers: json.totalUsers,
          });
        }
      } catch {
        // fail silently so footer stays clean
      }
    };

    void loadStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer
      style={{
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-elevated)',
        marginTop: 'auto',
      }}
    >
      <div
        className="font-mono-yaru"
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '1rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem 1rem',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
        }}
      >
        <span>e-invitation — Platform undangan digital multi-acara yang praktis dan elegan.</span>

        {stats && (
          <span
            aria-label="Statistik pengunjung dan pengguna terdaftar"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.18rem 0.6rem',
              borderRadius: '999px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.74rem',
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
              <Eye size={13} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
              <span>{numFmt.format(stats.totalVisits)} kunjungan</span>
            </span>
            <span aria-hidden="true" style={{ color: 'var(--border-subtle)' }}>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
              <Users size={13} style={{ color: 'var(--accent-emerald)' }} aria-hidden="true" />
              <span>{numFmt.format(stats.totalUsers)} pengguna</span>
            </span>
          </span>
        )}

        <span>
          dev by:{' '}
          <a
            href="https://adi-muhamad.my.id"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: 'var(--color-primary)',
              fontWeight: 700,
              textDecoration: 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.textDecoration = 'underline';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.textDecoration = 'none';
            }}
          >
            adi-muhamad.my.id
          </a>
        </span>
      </div>
    </footer>
  );
}
