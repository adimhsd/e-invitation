import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Menu, X, ShieldCheck, ExternalLink, LayoutDashboard, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GoogleGIcon } from './GoogleGIcon';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function Navbar() {
  const { user, cachedNavUser, isAdmin, loading, adminLoading, login, popupFallbackUrl, clearPopupFallback, isDeactivated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [mobileOpen]);

  const navUser = user
    ? {
        displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna',
        photoURL: user.photoURL || '',
      }
    : loading
      ? cachedNavUser
      : null;
  const navIsAdmin = isAdmin || ((loading || adminLoading) && Boolean(cachedNavUser?.isAdmin));

  useEffect(() => {
    const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
    if (isStandalone) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } catch {
      // ignore dismissed/aborted prompt errors
    }
    setDeferredPrompt(null);
    setMobileOpen(false);
  };

  const handleHomeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (location.hash) {
        navigate('/', { replace: true });
      }
    }
  };

  const handleTemplatesClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      const el = document.getElementById('templates');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (location.hash !== '#templates') {
        navigate('/#templates', { replace: true });
      }
    }
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' && location.hash !== '#templates';
    return location.pathname.startsWith(path);
  };

  const isTemplatesActive = location.pathname === '/' && location.hash === '#templates';

  const navLinkStyle = (active: boolean): React.CSSProperties => ({
    padding: '0.4rem 0.72rem',
    borderRadius: '8px',
    fontSize: '0.88rem',
    fontWeight: active ? 600 : 500,
    color: active ? 'var(--color-primary)' : 'var(--text-secondary)',
    backgroundColor: active ? 'rgba(233, 84, 32, 0.1)' : 'transparent',
    textDecoration: 'none',
    transition: 'background-color 0.15s ease, color 0.15s ease',
  });

  return (
    <>
      <header ref={headerRef} className="yaru-navbar">
        <div
          style={{
            maxWidth: '1200px',
            minHeight: '56px',
            margin: '0 auto',
            padding: '0.65rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', minWidth: 0 }}>
            <Link
              to="/"
              onClick={handleHomeClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                textDecoration: 'none',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '1.08rem',
                letterSpacing: '-0.01em',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #e95420, #77216f)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                }}
              >
                <Mail size={16} />
              </span>
              <span>e-invitation</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi utama">
              <Link to="/" onClick={handleHomeClick} style={navLinkStyle(isActive('/'))}>
                Beranda
              </Link>
              <Link to="/#templates" onClick={handleTemplatesClick} style={navLinkStyle(isTemplatesActive)}>
                Template
              </Link>
              <Link to="/dashboard/create" style={navLinkStyle(isActive('/dashboard/create'))}>
                Buat Undangan
              </Link>
              {navUser && (
                <Link to="/dashboard" style={navLinkStyle(isActive('/dashboard') && !isActive('/dashboard/create'))}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <LayoutDashboard size={15} />
                    Dashboard
                  </span>
                </Link>
              )}
              {navIsAdmin && (
                <Link to="/admin" style={navLinkStyle(isActive('/admin'))}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <ShieldCheck size={15} />
                    Admin
                  </span>
                </Link>
              )}
              {deferredPrompt && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  style={{
                    ...navLinkStyle(false),
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    border: '1px solid var(--border-highlight)',
                    backgroundColor: 'rgba(233, 84, 32, 0.1)',
                    color: 'var(--color-primary)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  <Download size={14} />
                  <span>Install</span>
                </button>
              )}
            </nav>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexShrink: 0 }}>
            {/* Theme toggle MUST remain outside #auth-area */}
            <button
              type="button"
              onClick={toggleTheme}
              className="yaru-theme-toggle"
              aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              title={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            <div id="auth-area" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {navUser ? (
                <>
                  <Link
                    to="/dashboard/settings"
                    title="Pengaturan Profil"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.2rem 0.65rem 0.2rem 0.22rem',
                      borderRadius: '999px',
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      textDecoration: 'none',
                      fontSize: '0.82rem',
                      maxWidth: '185px',
                    }}
                  >
                    {navUser.photoURL ? (
                      <img
                        src={navUser.photoURL}
                        alt={navUser.displayName || 'Profil'}
                        style={{ width: '26px', height: '26px', borderRadius: '999px', objectFit: 'cover', flexShrink: 0 }}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--color-primary)',
                          color: '#fff',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {(navUser.displayName || 'U')[0].toUpperCase()}
                      </span>
                    )}
                    <span
                      className="yaru-user-name"
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {navUser.displayName}
                    </span>
                  </Link>
                </>
              ) : loading ? (
                <div
                  aria-hidden="true"
                  style={{
                    width: '84px',
                    height: '34px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    opacity: 0.6,
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={login}
                  className="yaru-btn-secondary"
                  style={{ padding: '0.4rem 0.82rem', fontSize: '0.84rem' }}
                >
                  <GoogleGIcon size={15} />
                  <span>Login</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="yaru-btn-secondary"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              aria-controls="yaru-nav-menu"
              style={{ padding: '0.38rem 0.5rem' }}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            id="yaru-nav-menu"
            className="yaru-nav-dropdown"
            aria-label="Menu navigasi"
          >
            <Link to="/" onClick={handleHomeClick} style={navLinkStyle(isActive('/'))}>
              Beranda
            </Link>
            <Link to="/#templates" onClick={handleTemplatesClick} style={navLinkStyle(isTemplatesActive)}>
              Template
            </Link>
            <Link to="/dashboard/create" onClick={() => setMobileOpen(false)} style={navLinkStyle(isActive('/dashboard/create'))}>
              Buat Undangan
            </Link>
            {navUser && (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} style={navLinkStyle(location.pathname === '/dashboard')}>
                  Dashboard
                </Link>
                <Link to="/dashboard/invitations" onClick={() => setMobileOpen(false)} style={navLinkStyle(isActive('/dashboard/invitations'))}>
                  Daftar Undangan
                </Link>
                <Link to="/dashboard/settings" onClick={() => setMobileOpen(false)} style={navLinkStyle(isActive('/dashboard/settings'))}>
                  Pengaturan Profil
                </Link>
              </>
            )}
            {navIsAdmin && (
              <Link to="/admin" onClick={() => setMobileOpen(false)} style={navLinkStyle(isActive('/admin'))}>
                Admin Dashboard
              </Link>
            )}
            {deferredPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                style={{
                  ...navLinkStyle(false),
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  border: '1px solid var(--border-highlight)',
                  backgroundColor: 'rgba(233, 84, 32, 0.1)',
                  color: 'var(--color-primary)',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                }}
              >
                <Download size={15} />
                <span>Install</span>
              </button>
            )}
          </nav>
        )}
      </header>

      {popupFallbackUrl && !user && (
        <div
          role="alert"
          style={{
            backgroundColor: 'rgba(233, 84, 32, 0.14)',
            borderBottom: '1px solid rgba(233, 84, 32, 0.4)',
            padding: '0.55rem 1rem',
            fontSize: '0.84rem',
            color: 'var(--text-primary)',
          }}
        >
          <div
            style={{
              maxWidth: '1200px',
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <span>Jika jendela login Google tidak terbuka di pratinjau ini, buka langsung di tab browser.</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <a
                href={popupFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="yaru-btn-primary"
                style={{ padding: '0.32rem 0.72rem', fontSize: '0.8rem', textDecoration: 'none' }}
              >
                <ExternalLink size={13} />
                Open in Browser to Sign In
              </a>
              <button
                type="button"
                onClick={clearPopupFallback}
                aria-label="Tutup pemberitahuan"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {isDeactivated && user && (
        <div
          role="alert"
          style={{
            backgroundColor: 'rgba(224, 27, 36, 0.14)',
            borderBottom: '1px solid var(--accent-danger)',
            padding: '0.6rem 1rem',
            fontSize: '0.84rem',
            color: 'var(--text-primary)',
            textAlign: 'center',
          }}
        >
          Akun Anda sedang dinonaktifkan oleh administrator platform. Hubungi pengelola untuk mengaktifkan kembali.
        </div>
      )}
    </>
  );
}
