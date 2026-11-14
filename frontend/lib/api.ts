import { logout } from './auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type RequestOptions = RequestInit & { token?: string; raw?: boolean };

/**
 * Thin fetch wrapper. JSON by default; pass `raw: true` to get the Response
 * back untouched (needed for binary downloads, including files of type application/json).
 * A 401 on an authenticated request clears the session and returns to /login.
 */
export async function api(path: string, options: RequestOptions = {}): Promise<any> {
  const { token, raw, ...init } = options;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    if (res.status === 401 && token && typeof window !== 'undefined') {
      logout();
      window.location.href = '/login';
    }
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  if (raw) return res;
  return (res.headers.get('content-type') || '').includes('application/json') ? res.json() : res;
}

export { API_URL };
