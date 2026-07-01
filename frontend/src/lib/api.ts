import {
  AuthTokens,
  AuthUser,
  backupSessionForImpersonation,
  clearAuth,
  getAccessToken,
  getRefreshToken,
  storeAuth,
} from "./auth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  const res = await fetch(apiUrl("/auth/refresh"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: refresh }),
  });
  if (!res.ok) {
    clearAuth();
    return null;
  }
  const data = await res.json();
  const userRes = await fetch(apiUrl("/auth/me"), {
    headers: { Authorization: `Bearer ${data.accessToken}` },
  });
  if (!userRes.ok) {
    clearAuth();
    return null;
  }
  const user = (await userRes.json()) as AuthUser;
  storeAuth(
    { accessToken: data.accessToken, refreshToken: data.refreshToken },
    user
  );
  return data.accessToken as string;
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res = await fetch(apiUrl(path), { ...init, headers });

  if (res.status === 401 && getRefreshToken()) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(apiUrl(path), { ...init, headers });
    }
  }
  return res;
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const res = await fetch(apiUrl("/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? "Login failed");
  }
  const tokens = (await res.json()) as AuthTokens & {
    accessToken: string;
    refreshToken: string;
  };
  const me = await fetch(apiUrl("/auth/me"), {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  const user = (await me.json()) as AuthUser;
  storeAuth(
    { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
    user
  );
  return user;
}

export async function register(input: {
  email: string;
  password: string;
  fullName: string;
  orgName: string;
}): Promise<AuthUser> {
  const res = await fetch(apiUrl("/auth/register"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      fullName: input.fullName,
      orgName: input.orgName,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? "Registration failed");
  }
  const tokens = await res.json();
  const me = await fetch(apiUrl("/auth/me"), {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  const user = (await me.json()) as AuthUser;
  storeAuth(
    { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
    user
  );
  return user;
}

export async function demoLogin(): Promise<AuthUser> {
  const res = await fetch(apiUrl("/auth/demo-login"), { method: "POST" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? "Demo login failed");
  }
  const tokens = await res.json();
  const me = await fetch(apiUrl("/auth/me"), {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  const user = (await me.json()) as AuthUser;
  storeAuth(
    { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
    user
  );
  return user;
}

export async function fetchDevInfo(): Promise<{
  available: boolean;
  admin?: { email: string; password: string; role: string; note: string };
  mockUser?: { email: string; password: string; role: string; note: string };
}> {
  const res = await fetch(apiUrl("/auth/dev-info"));
  if (!res.ok) return { available: false };
  return res.json();
}

export async function fetchDemoInfo(): Promise<{
  available: boolean;
  email?: string;
  password?: string;
  orgName?: string;
  plan?: string;
}> {
  const res = await fetch(apiUrl("/auth/demo-info"));
  if (!res.ok) return { available: false };
  return res.json();
}

export async function impersonateUser(userId: string): Promise<AuthUser> {
  const res = await apiFetch(`/admin/users/${userId}/impersonate`, { method: "POST" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? "Failed to open user dashboard");
  }
  const data = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
  };
  backupSessionForImpersonation();
  storeAuth(
    { accessToken: data.accessToken, refreshToken: data.refreshToken },
    data.user
  );
  return data.user;
}

export async function logout(): Promise<void> {
  const refresh = getRefreshToken();
  if (refresh) {
    await fetch(apiUrl("/auth/logout"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    });
  }
  clearAuth();
}

export async function downloadAuditExport(format: "markdown" | "pdf"): Promise<void> {
  const res = await apiFetch(`/audit/export?format=${format}`);
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = format === "pdf" ? "regforge-audit.pdf" : "regforge-audit.md";
  anchor.click();
  URL.revokeObjectURL(url);
}
