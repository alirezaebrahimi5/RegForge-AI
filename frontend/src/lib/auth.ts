export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  orgId: string;
  isPlatformAdmin?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

const ACCESS_KEY = "regforge_access_token";
const REFRESH_KEY = "regforge_refresh_token";
const USER_KEY = "regforge_user";
const IMPERSONATOR_KEY = "regforge_impersonator_session";

interface StoredSession {
  tokens: AuthTokens;
  user: AuthUser;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function storeAuth(tokens: AuthTokens, user: AuthUser): void {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
  clearImpersonatorSession();
}

export function backupSessionForImpersonation(): void {
  if (typeof window === "undefined") return;
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();
  const user = getStoredUser();
  if (!accessToken || !refreshToken || !user) return;
  sessionStorage.setItem(
    IMPERSONATOR_KEY,
    JSON.stringify({ tokens: { accessToken, refreshToken }, user })
  );
}

export function isImpersonating(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(sessionStorage.getItem(IMPERSONATOR_KEY));
}

export function getImpersonatorSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(IMPERSONATOR_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function restoreImpersonatorSession(): boolean {
  if (typeof window === "undefined") return false;
  const backup = getImpersonatorSession();
  if (!backup) return false;
  storeAuth(backup.tokens, backup.user);
  sessionStorage.removeItem(IMPERSONATOR_KEY);
  return true;
}

export function clearImpersonatorSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(IMPERSONATOR_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken());
}
