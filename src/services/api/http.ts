import axios, { AxiosError, AxiosInstance } from 'axios';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://safereport-be.onrender.com';

export type ApiError = Error & {
  status?: number;
  code?: string;
  endpoint?: string;
  details?: unknown;
  isCanceled: boolean;
};

export const http: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 80_000,
});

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
