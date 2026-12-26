import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  getStandaloneUrl,
  handleFirestoreError,
  isEmbeddedIframe,
  OperationType,
  signInWithGooglePopup,
} from '../firebase';
import type { UserProfile } from '../types/invitation';
import { DEFAULT_WHATSAPP_MESSAGE } from '../utils/whatsapp';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isDeactivated: boolean;
  popupFallbackUrl: string | null;
  clearPopupFallback: () => void;
  login: () => Promise<User | null>;
  logout: () => Promise<void>;
  requireAuth: () => Promise<User | null>;
  refreshProfile: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  isDeactivated: false,
  popupFallbackUrl: null,
  clearPopupFallback: () => {},
  login: async () => null,
  logout: async () => {},
  requireAuth: async () => null,
  refreshProfile: async () => {},
  getIdToken: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [popupFallbackUrl, setPopupFallbackUrl] = useState<string | null>(() =>
    isEmbeddedIframe() ? getStandaloneUrl() : null
  );
  const inFlightProfileRef = useRef<Map<string, Promise<void>>>(new Map());

  const ensureUserProfile = useCallback(async (firebaseUser: User) => {
    const existing = inFlightProfileRef.current.get(firebaseUser.uid);
    if (existing) {
      await existing;
      return;
    }
    const task = (async () => {
      const ref = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
          return;
        }
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          name: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pengguna').slice(0, 120),
          email: (firebaseUser.email || '').slice(0, 320),
          photoURL: (firebaseUser.photoURL || '').slice(0, 2048),
          organization: '',
          defaultWhatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
          role: 'user',
          isActive: true,
          createdAt: serverTimestamp() as unknown as UserProfile['createdAt'],
          updatedAt: serverTimestamp() as unknown as UserProfile['updatedAt'],
        };
        await setDoc(ref, newProfile);
        setProfile({ ...newProfile, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      } finally {
        inFlightProfileRef.current.delete(firebaseUser.uid);
      }
    })();
    inFlightProfileRef.current.set(firebaseUser.uid, task);
    await task;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await ensureUserProfile(firebaseUser);
        } catch {
          // error already logged via handleFirestoreError
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [ensureUserProfile]);

  const login = useCallback(async (): Promise<User | null> => {
    try {
      const cred = await signInWithGooglePopup();
      setPopupFallbackUrl(isEmbeddedIframe() ? getStandaloneUrl() : null);
      await ensureUserProfile(cred.user);
      showToast('Login berhasil. Selamat datang!', 'success');
      return cred.user;
    } catch (err: unknown) {
      const code = (err as { code?: string; message?: string })?.code || '';
      const msg = (err as { message?: string })?.message || '';
      if (msg === 'REDIRECTING_LOCALHOST') return null;
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setPopupFallbackUrl(getStandaloneUrl());
        showToast('Jendela login diblokir atau ditutup. Buka di tab browser untuk melanjutkan.', 'error');
        return null;
      }
      showToast('Gagal login dengan Google. Silakan coba lagi.', 'error');
      return null;
    }
  }, [ensureUserProfile, showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    showToast('Anda telah logout.', 'info');
  }, [showToast]);

  const requireAuth = useCallback(async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    return login();
  }, [login]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (snap.exists()) setProfile(snap.data() as UserProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${auth.currentUser.uid}`);
    }
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified);
  const isDeactivated = Boolean(profile && profile.isActive === false);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isDeactivated,
        popupFallbackUrl,
        clearPopupFallback: () => setPopupFallbackUrl(null),
        login,
        logout,
        requireAuth,
        refreshProfile,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
