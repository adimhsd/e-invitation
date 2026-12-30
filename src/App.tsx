import { Component, lazy, Suspense, useEffect, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';

const CHUNK_RELOAD_KEY = 'e_inv_chunk_reload_at';

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(() =>
    factory().catch((err) => {
      try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (Date.now() - last > 15000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
          return new Promise<{ default: T }>(() => {});
        }
      } catch {
        // fallback to rethrow so ErrorBoundary displays recovery UI
      }
      throw err;
    })
  );
}

interface RouteErrorBoundaryProps {
  children: ReactNode;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Route error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ maxWidth: '500px', margin: '3.5rem auto', padding: '0 1rem' }}>
          <div className="yaru-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              Terjadi Gangguan Memuat Halaman
            </h1>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              Aplikasi mungkin baru saja diperbarui. Muat ulang halaman untuk mengambil versi terbaru.
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="yaru-btn-primary"
                onClick={() => window.location.reload()}
              >
                Muat Ulang Halaman
              </button>
              <a href="/" className="yaru-btn-secondary" style={{ textDecoration: 'none' }}>
                Kembali ke Beranda
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AuthPage = lazyWithRetry(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazyWithRetry(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const InvitationsListPage = lazyWithRetry(() => import('./pages/InvitationsListPage').then((m) => ({ default: m.InvitationsListPage })));
const CreateInvitationPage = lazyWithRetry(() => import('./pages/CreateInvitationPage').then((m) => ({ default: m.CreateInvitationPage })));
const EditInvitationPage = lazyWithRetry(() => import('./pages/EditInvitationPage').then((m) => ({ default: m.EditInvitationPage })));
const GuestsPage = lazyWithRetry(() => import('./pages/GuestsPage').then((m) => ({ default: m.GuestsPage })));
const RsvpWishesPage = lazyWithRetry(() => import('./pages/RsvpWishesPage').then((m) => ({ default: m.RsvpWishesPage })));
const SettingsPage = lazyWithRetry(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const PreviewInvitationPage = lazyWithRetry(() => import('./pages/PreviewInvitationPage').then((m) => ({ default: m.PreviewInvitationPage })));
const PublicInvitationPage = lazyWithRetry(() => import('./pages/PublicInvitationPage').then((m) => ({ default: m.PublicInvitationPage })));
const AdminDashboardPage = lazyWithRetry(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));

const PageFallback = (
  <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
    Memuat halaman...
  </div>
);

function getPageTitle(pathname: string, hash: string): string {
  if (pathname === '/' && hash === '#templates') return 'e-invitation | Template';
  if (pathname === '/') return 'e-invitation | Beranda';
  if (pathname === '/login') return 'e-invitation | Login';
  if (pathname === '/register') return 'e-invitation | Daftar';
  if (pathname === '/dashboard') return 'e-invitation | Dashboard';
  if (pathname === '/dashboard/invitations') return 'e-invitation | Daftar Undangan';
  if (pathname === '/dashboard/create') return 'e-invitation | Buat Undangan';
  if (pathname === '/dashboard/settings') return 'e-invitation | Pengaturan Profil';
  if (/^\/dashboard\/invitations\/[^/]+\/edit$/.test(pathname)) return 'e-invitation | Edit Undangan';
  if (/^\/dashboard\/invitations\/[^/]+\/guests$/.test(pathname)) return 'e-invitation | Kelola Tamu';
  if (/^\/dashboard\/invitations\/[^/]+\/rsvp$/.test(pathname)) return 'e-invitation | RSVP & Ucapan';
  if (pathname === '/admin') return 'e-invitation | Admin';
  if (pathname.startsWith('/preview/')) return 'e-invitation | Pratinjau Undangan';
  return 'e-invitation | Undangan Digital';
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    document.title = getPageTitle(pathname, hash);

    if (hash) {
      const targetId = hash.slice(1);
      let attempts = 0;
      let timerId: number | undefined;
      let rafId: number | undefined;

      const tryScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        attempts += 1;
        if (attempts < 4) {
          timerId = window.setTimeout(() => {
            rafId = window.requestAnimationFrame(tryScroll);
          }, 80);
        }
      };

      rafId = window.requestAnimationFrame(tryScroll);
      return () => {
        if (timerId !== undefined) window.clearTimeout(timerId);
        if (rafId !== undefined) window.cancelAnimationFrame(rafId);
      };
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function ShellLayout() {
  const { pathname } = useLocation();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <RouteErrorBoundary key={pathname}>
          <Suspense fallback={PageFallback}>
            <Outlet />
          </Suspense>
        </RouteErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

function StandaloneRoute({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <RouteErrorBoundary key={pathname}>
      <Suspense fallback={PageFallback}>{children}</Suspense>
    </RouteErrorBoundary>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollManager />
            <Routes>
              <Route element={<ShellLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/dashboard/invitations" element={<InvitationsListPage />} />
                <Route path="/dashboard/create" element={<CreateInvitationPage />} />
                <Route path="/dashboard/invitations/:id/edit" element={<EditInvitationPage />} />
                <Route path="/dashboard/invitations/:id/guests" element={<GuestsPage />} />
                <Route path="/dashboard/invitations/:id/rsvp" element={<RsvpWishesPage />} />
                <Route path="/dashboard/settings" element={<SettingsPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
              </Route>
              <Route
                path="/preview/:id"
                element={
                  <StandaloneRoute>
                    <PreviewInvitationPage />
                  </StandaloneRoute>
                }
              />
              <Route
                path="/:slug"
                element={
                  <StandaloneRoute>
                    <PublicInvitationPage />
                  </StandaloneRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
