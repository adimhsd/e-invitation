import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { InvitationsListPage } from './pages/InvitationsListPage';
import { CreateInvitationPage } from './pages/CreateInvitationPage';
import { EditInvitationPage } from './pages/EditInvitationPage';
import { GuestsPage } from './pages/GuestsPage';
import { RsvpWishesPage } from './pages/RsvpWishesPage';
import { SettingsPage } from './pages/SettingsPage';
import { PreviewInvitationPage } from './pages/PreviewInvitationPage';
import { PublicInvitationPage } from './pages/PublicInvitationPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>{children}</main>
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
            <Routes>
              <Route path="/" element={<ShellLayout><LandingPage /></ShellLayout>} />
              <Route path="/login" element={<ShellLayout><AuthPage mode="login" /></ShellLayout>} />
              <Route path="/register" element={<ShellLayout><AuthPage mode="register" /></ShellLayout>} />
              <Route path="/dashboard" element={<ShellLayout><DashboardPage /></ShellLayout>} />
              <Route path="/dashboard/invitations" element={<ShellLayout><InvitationsListPage /></ShellLayout>} />
              <Route path="/dashboard/create" element={<ShellLayout><CreateInvitationPage /></ShellLayout>} />
              <Route path="/dashboard/invitations/:id/edit" element={<ShellLayout><EditInvitationPage /></ShellLayout>} />
              <Route path="/dashboard/invitations/:id/guests" element={<ShellLayout><GuestsPage /></ShellLayout>} />
              <Route path="/dashboard/invitations/:id/rsvp" element={<ShellLayout><RsvpWishesPage /></ShellLayout>} />
              <Route path="/dashboard/settings" element={<ShellLayout><SettingsPage /></ShellLayout>} />
              <Route path="/admin" element={<ShellLayout><AdminDashboardPage /></ShellLayout>} />
              <Route path="/preview/:id" element={<PreviewInvitationPage />} />
              <Route path="/:slug" element={<PublicInvitationPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
