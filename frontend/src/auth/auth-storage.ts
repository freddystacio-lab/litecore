import type { LoginResponse } from '../api/vetlite-api';

const STORAGE_KEY = 'vetlite.auth.v1';

export type AuthSession = LoginResponse;

export function loadStoredSession(): AuthSession | null {
  try {
    const rawSession = window.localStorage.getItem(STORAGE_KEY);
    return rawSession ? (JSON.parse(rawSession) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: AuthSession) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession() {
  window.localStorage.removeItem(STORAGE_KEY);
}
