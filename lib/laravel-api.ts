/**
 * Laravel API client for CareSync backend.
 * Set NEXT_PUBLIC_LARAVEL_API_URL in .env (e.g. http://localhost:8000/api).
 */

const getBaseUrl = () =>
  typeof window !== 'undefined'
    ? process.env.NEXT_PUBLIC_LARAVEL_API_URL || ''
    : process.env.NEXT_PUBLIC_LARAVEL_API_URL || '';

export function getLaravelApiUrl(): string {
  return getBaseUrl().replace(/\/$/, '');
}

/** Base URL without /api for serving public assets (e.g. uploaded logo). No symlink required. */
export function getLaravelBaseUrl(): string {
  return getLaravelApiUrl().replace(/\/api\/?$/, '') || getLaravelApiUrl();
}

export interface LaravelUser {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string | null;
  hospital_id?: number | null;
  roles?: Array<{ id: number; name: string; slug: string }>;
  permissions?: string[];
}

export interface LoginResponse {
  token: string;
  user: LaravelUser;
}

export async function login(
  email: string,
  password: string
): Promise<LoginResponse> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) {
    throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set. Add it to .env.local (e.g. http://127.0.0.1:8000/api)');
  }
  const url = `${baseUrl}/login`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || data.errors?.email?.[0] || 'Login failed';
    throw new Error(msg);
  }
  // Laravel returns { message, data: { user, token, token_type } }
  const payload = data.data ?? data;
  return {
    token: payload.token ?? data.token,
    user: payload.user ?? data.user,
  };
}

export async function fetchUser(token: string): Promise<LaravelUser> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set');
  const url = `${baseUrl}/user`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error('Failed to fetch user');
  const data = await res.json();
  return data.data ?? data;
}

export async function register(
  name: string,
  email: string,
  password: string,
  password_confirmation: string
): Promise<LoginResponse> {
  const url = `${getLaravelApiUrl()}/register`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      name,
      email,
      password,
      password_confirmation,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.errors?.email?.[0] || 'Registration failed');
  }
  const payload = data.data ?? data;
  return {
    token: payload.token ?? data.token,
    user: payload.user ?? data.user,
  };
}

export async function logout(token: string): Promise<void> {
  const url = `${getLaravelApiUrl()}/logout`;
  await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
}
