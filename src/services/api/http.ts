import axios, { AxiosError, AxiosInstance } from 'axios';

const FALLBACK_API_URL = 'https://safereport-be.onrender.com';
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const http: AxiosInstance = axios.create({
  baseURL: FALLBACK_API_URL,
  timeout: 80_000,
});

export type ApiError = Error & {
  status?: number;
  code?: string;
  endpoint?: string;
  details?: unknown;
  isCanceled: boolean;
};

export function toApiError(err: unknown): ApiError {
  type ErrorPayload = { message?: string; [k: string]: unknown };
  const ax = err as AxiosError<ErrorPayload>;

  const message =
    ax.response?.data?.message ??
    ax.message ??
    (typeof err === 'object' && err && 'toString' in err ? String(err) : 'Request error');

  const e = new Error(message) as ApiError;
  e.status = ax.response?.status;
  e.code = ax.code;
  e.endpoint = ax.config?.url;
  e.details = ax.response?.data;
  e.isCanceled = ax.code === 'ERR_CANCELED' || axios.isCancel(err);

  if (err instanceof Error && err.stack) e.stack = err.stack;

  return e;
}

http.interceptors.response.use(
  res => res,
  err => Promise.reject(toApiError(err)),
);

export function isCanceledError(e: unknown): e is ApiError {
  return !!(e && typeof e === 'object' && (e as any).isCanceled === true);
}

/**
 * - Considera "online" se QUALQUER resposta HTTP chegar (200/401/404/405/500…).
 * - Usa HEAD primeiro; se falhar por erro de rede/timeout, tenta GET.
 */
(function pickBaseURL() {
  if (!API_URL) return;

  const normalize = (u: string) => u.replace(/\/+$/, '');
  const ensureProtocol = (u: string) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);

  const apiUrl = normalize(ensureProtocol(API_URL));
  const fallbackApiUrl = normalize(FALLBACK_API_URL);

  if (apiUrl === fallbackApiUrl) {
    http.defaults.baseURL = fallbackApiUrl;
    if (__DEV__) console.log('[http] Base URL (fallback):', http.defaults.baseURL);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  const probe = async () => {
    try {
      await fetch(apiUrl, { method: 'HEAD', signal: controller.signal });
      return true;
    } catch {
      try {
        await fetch(apiUrl, { method: 'GET', signal: controller.signal });
        return true;
      } catch {
        return false;
      }
    }
  };

  probe()
    .then(reachable => {
      if (reachable) {
        http.defaults.baseURL = apiUrl;
      }
    })
    .catch(() => {
      // silencioso: mantém fallback
    })
    .finally(() => {
      clearTimeout(timeout);
      if (__DEV__) console.log('[http] Base URL resolvida:', http.defaults.baseURL);
    });
})();
