import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';

const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const InvitationsListPage = lazy(() => import('./pages/InvitationsListPage').then((m) => ({ default: m.InvitationsListPage })));
const CreateInvitationPage = lazy(() => import('./pages/CreateInvitationPage').then((m) => ({ default: m.CreateInvitationPage })));
const EditInvitationPage = lazy(() => import('./pages/EditInvitationPage').then((m) => ({ default: m.EditInvitationPage })));
const GuestsPage = lazy(() => import('./pages/GuestsPage').then((m) => ({ default: m.GuestsPage })));
const RsvpWishesPage = lazy(() => import('./pages/RsvpWishesPage').then((m) => ({ default: m.RsvpWishesPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const PreviewInvitationPage = lazy(() => import('./pages/PreviewInvitationPage').then((m) => ({ default: m.PreviewInvitationPage })));
const PublicInvitationPage = lazy(() => import('./pages/PublicInvitationPage').then((m) => ({ default: m.PublicInvitationPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));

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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Suspense fallback={PageFallback}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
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
                  <Suspense fallback={PageFallback}>
                    <PreviewInvitationPage />
                  </Suspense>
                }
              />
              <Route
                path="/:slug"
                element={
                  <Suspense fallback={PageFallback}>
                    <PublicInvitationPage />
                  </Suspense>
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
