import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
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

export interface CachedNavUser {
  uid: string;
  displayName: string;
  photoURL: string;
  isAdmin: boolean;
}

const AUTH_HINT_KEY = 'e_inv_auth_hint';
const STRICT_HTTPS_RE = /^https:\/\/([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}([/?][A-Za-z0-9._~:/?#[\]@!$&*+,=%-]*)?$/;

function sanitizeHttpsPhoto(url?: string | null): string {
  const clean = typeof url === 'string' ? url.trim() : '';
  return clean && clean.length <= 2048 && STRICT_HTTPS_RE.test(clean) ? clean : '';
}

function readCachedNavUser(): CachedNavUser | null {
  try {
    const raw = localStorage.getItem(AUTH_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.displayName !== 'string'
    ) {
      return null;
    }
    return {
      uid: parsed.uid.slice(0, 128),
      displayName: parsed.displayName.slice(0, 120),
      photoURL: sanitizeHttpsPhoto(parsed.photoURL),
      isAdmin: Boolean(parsed.isAdmin),
    };
  } catch {
    return null;
  }
}

function writeCachedNavUser(hint: CachedNavUser | null) {
  try {
    if (!hint) localStorage.removeItem(AUTH_HINT_KEY);
    else localStorage.setItem(AUTH_HINT_KEY, JSON.stringify(hint));
  } catch {
    // ignore storage errors
  }
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  cachedNavUser: CachedNavUser | null;
  loading: boolean;
  adminLoading: boolean;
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
  cachedNavUser: null,
  loading: true,
  adminLoading: false,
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
  const [cachedNavUser, setCachedNavUser] = useState<CachedNavUser | null>(() => readCachedNavUser());
  const [loading, setLoading] = useState(true);
  const [adminLoading, setAdminLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [popupFallbackUrl, setPopupFallbackUrl] = useState<string | null>(() =>
    isEmbeddedIframe() ? getStandaloneUrl() : null
  );
  const inFlightProfileRef = useRef<Map<string, Promise<void>>>(new Map());
  const sessionReqIdRef = useRef(0);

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
        if (!firebaseUser.emailVerified) return;
        const safeName = (firebaseUser.displayName || '').trim() || (firebaseUser.email?.split('@')[0] || '').trim() || 'Pengguna';
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          name: safeName.slice(0, 120),
          email: (firebaseUser.email || '').slice(0, 320),
          photoURL: sanitizeHttpsPhoto(firebaseUser.photoURL),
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

  const syncAdminSession = useCallback(async (firebaseUser: User) => {
    const reqId = ++sessionReqIdRef.current;
    setAdminLoading(true);
    try {
      const token = await firebaseUser.getIdToken();
      let resp = await fetch('/api/auth/session', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.status === 401) {
        const freshToken = await firebaseUser.getIdToken(true);
        resp = await fetch('/api/auth/session', {
          headers: { Authorization: `Bearer ${freshToken}` },
        });
      }
      if (sessionReqIdRef.current !== reqId) return;
      const safeName = (firebaseUser.displayName || '').trim() || (firebaseUser.email?.split('@')[0] || '').trim() || 'Pengguna';
      const safePhoto = sanitizeHttpsPhoto(firebaseUser.photoURL);
      if (!resp.ok) {
        console.warn('Admin session sync failed:', resp.status);
        setIsAdmin(false);
        const hint: CachedNavUser = {
          uid: firebaseUser.uid,
          displayName: safeName.slice(0, 120),
          photoURL: safePhoto,
          isAdmin: false,
        };
        setCachedNavUser(hint);
        writeCachedNavUser(hint);
        return;
      }
      const data = await resp.json().catch(() => ({}));
      if (sessionReqIdRef.current !== reqId) return;
      const verifiedAdmin = Boolean(data?.isAdmin);
      setIsAdmin(verifiedAdmin);
      const hint: CachedNavUser = {
        uid: firebaseUser.uid,
        displayName: safeName.slice(0, 120),
        photoURL: safePhoto,
        isAdmin: verifiedAdmin,
      };
      setCachedNavUser(hint);
      writeCachedNavUser(hint);
    } catch {
      if (sessionReqIdRef.current === reqId) setIsAdmin(false);
    } finally {
      if (sessionReqIdRef.current === reqId) setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const prev = readCachedNavUser();
        const safeName = (firebaseUser.displayName || '').trim() || (firebaseUser.email?.split('@')[0] || '').trim() || 'Pengguna';
        const hint: CachedNavUser = {
          uid: firebaseUser.uid,
          displayName: safeName.slice(0, 120),
          photoURL: sanitizeHttpsPhoto(firebaseUser.photoURL),
          isAdmin: Boolean(prev && prev.uid === firebaseUser.uid && prev.isAdmin),
        };
        setIsAdmin(false);
        setAdminLoading(true);
        setCachedNavUser(hint);
        writeCachedNavUser(hint);
        setLoading(false);
        void ensureUserProfile(firebaseUser)
          .catch(() => {})
          .finally(() => {
            void syncAdminSession(firebaseUser);
          });
      } else {
        sessionReqIdRef.current += 1;
        setIsAdmin(false);
        setAdminLoading(false);
        setProfile(null);
        setCachedNavUser(null);
        writeCachedNavUser(null);
        setLoading(false);
      }
    });
    return () => unsub();
  }, [ensureUserProfile, syncAdminSession]);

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
      console.error('Google Sign-In error:', code, msg);
      if (code === 'auth/network-request-failed') {
        showToast('Koneksi ke layanan login Google gagal. Periksa jaringan Anda lalu coba lagi.', 'error');
        return null;
      }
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
    sessionReqIdRef.current += 1;
    setIsAdmin(false);
    setAdminLoading(false);
    setProfile(null);
    setCachedNavUser(null);
    writeCachedNavUser(null);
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

  const isDeactivated = Boolean(profile && profile.isActive === false);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        cachedNavUser,
        loading,
        adminLoading,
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
