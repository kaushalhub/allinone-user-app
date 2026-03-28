const fallbackBaseUrl = 'http://172.20.10.4:9090';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || fallbackBaseUrl).replace(/\/+$/, '');

/** Hosts saved by admin uploads that only work on the dev machine, not on a physical device. */
const MEDIA_URL_REPLACE_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2']);

/**
 * Banner/service images from the API often store `http://127.0.0.1:9090/uploads/...`.
 * Phones treat 127.0.0.1 as the device itself, so images never load. Rewrite to the same
 * base URL used for API calls (`EXPO_PUBLIC_API_BASE_URL`).
 */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (url == null || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/')) {
    return `${API_BASE_URL}${trimmed}`;
  }

  try {
    const u = new URL(trimmed);
    if (MEDIA_URL_REPLACE_HOSTS.has(u.hostname.toLowerCase())) {
      return `${API_BASE_URL}${u.pathname}${u.search}${u.hash}`;
    }
    return trimmed;
  } catch {
    if (/^uploads\//i.test(trimmed)) {
      return `${API_BASE_URL}/${trimmed}`;
    }
    return trimmed;
  }
}

const DEFAULT_TIMEOUT_MS = 25_000;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string;
  body?: unknown;
  timeoutMs?: number;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error(
        `Request timed out (${timeoutMs / 1000}s). Check backend is running and set EXPO_PUBLIC_API_BASE_URL to your machine IP (not localhost on a real device).`
      );
    }
    throw new Error(
      e instanceof Error ? e.message : 'Network error — check Wi‑Fi and API URL in src/config/api.ts'
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const data = (await response.json().catch(() => ({}))) as { message?: string } & T;
  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }
  return data;
}
