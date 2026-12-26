import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GoogleGIcon } from '../components/GoogleGIcon';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  const handleLogin = async () => {
    const signed = await login();
    if (signed) navigate('/dashboard', { replace: true });
  };

  return (
    <div
      style={{
        maxWidth: '460px',
        margin: '3.5rem auto',
        padding: '0 1rem',
      }}
    >
      <div className="yaru-card" style={{ padding: '2rem 1.6rem', textAlign: 'center' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #e95420, #77216f)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            marginBottom: '1rem',
          }}
        >
          <Mail size={24} />
        </div>

        <h1 style={{ margin: '0 0 0.45rem', fontSize: '1.45rem', fontWeight: 700 }}>
          {mode === 'register' ? 'Buat Akun e-invitation' : 'Masuk ke e-invitation'}
        </h1>

        <p style={{ margin: '0 0 1.4rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Gunakan akun Google Anda untuk masuk atau mendaftar otomatis. Satu akun dapat mengelola banyak undangan, daftar tamu, RSVP, dan ucapan.
        </p>

        <button
          type="button"
          onClick={handleLogin}
          className="yaru-btn-secondary"
          style={{ width: '100%', padding: '0.72rem 1rem', fontSize: '0.95rem', fontWeight: 600 }}
        >
          <GoogleGIcon size={18} />
          <span>Login</span>
        </button>

        <div
          className="font-mono-yaru"
          style={{
            marginTop: '1.25rem',
            padding: '0.65rem 0.75rem',
            borderRadius: '8px',
            backgroundColor: 'var(--bg-elevated)',
            fontSize: '0.74rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
          }}
        >
          <ShieldCheck size={14} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
          <span>Data undangan &amp; RSVP Anda hanya dapat diakses oleh akun pemilik.</span>
        </div>
      </div>
    </div>
  );
}
