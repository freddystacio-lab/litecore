import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { login, logout, type LoginInput } from '../api/vetlite-api';
import {
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
  type AuthSession,
} from './auth-storage';
import { SESSION_EXPIRED_EVENT } from '../api/client';

type AuthContextValue = {
  clearSession: () => void;
  dismissSessionNotice: () => void;
  isAuthenticated: boolean;
  session: AuthSession | null;
  sessionNotice: string | null;
  signIn: (input: LoginInput) => Promise<AuthSession>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadStoredSession(),
  );
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const clearSession = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const dismissSessionNotice = useCallback(() => setSessionNotice(null), []);

  useEffect(() => {
    function handleSessionExpired() {
      clearStoredSession();
      setSession(null);
      setSessionNotice(
        'Tu sesion expiro o dejo de ser valida. Inicia sesion nuevamente.',
      );
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () =>
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  const signIn = useCallback(async (input: LoginInput) => {
    const nextSession = await login(input);
    saveStoredSession(nextSession);
    setSession(nextSession);
    setSessionNotice(null);
    return nextSession;
  }, []);

  const signOut = useCallback(async () => {
    const token = session?.accessToken;

    try {
      if (token) {
        await logout(token);
      }
    } catch {
      // Local logout must still complete if the API rejects an expired token.
    } finally {
      clearStoredSession();
      setSession(null);
    }
  }, [session?.accessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      clearSession,
      dismissSessionNotice,
      isAuthenticated: Boolean(session?.accessToken),
      session,
      sessionNotice,
      signIn,
      signOut,
    }),
    [clearSession, dismissSessionNotice, session, sessionNotice, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }

  return context;
}
