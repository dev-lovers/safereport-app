import axios, { AxiosError, AxiosInstance } from 'axios';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://safereport-be.onrender.com';

export const http: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export type ApiError = Error & {
  status?: number;
  code?: string;
  endpoint?: string;
  details?: unknown;
  isCanceled?: boolean;
};

function normalizeAxiosError(error: unknown): ApiError {
  const axErr = error as AxiosError;

  const message =
    (axErr.response?.data as any)?.message || (axErr as any)?.message || 'Request error';

  const e = new Error(message) as ApiError;
  e.status = axErr.response?.status;
  e.code = (axErr as any)?.code;
  e.endpoint = axErr.config?.url;
  e.details = axErr.response?.data;
  e.isCanceled = e.code === 'ERR_CANCELED' || axios.isCancel(error);
  return e;
}

http.interceptors.response.use(
  response => response,
  (err: unknown) => Promise.reject(normalizeAxiosError(err)),
);

export function isCanceledError(e: unknown): e is ApiError {
  return !!(e && typeof e === 'object' && (e as any).isCanceled === true);
}
