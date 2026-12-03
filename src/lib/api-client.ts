/**
 * Cliente HTTP institucional centralizado para el frontend SENA
 * Conecta Next.js con el backend NestJS (http://localhost:4000/api/v1)
 * Ubicación: src/lib/api-client.ts
 */

import { getToken, clearSession } from './auth';
import { GENERIC_ERROR_MESSAGE, isTechnicalMessage } from './error-messages';

export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  timestamp: string;
}

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors?: string[] | null,
    public readonly raw?: any,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');

  const token = getToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  const timeoutController = options.signal ? null : new AbortController();
  const timeoutId = timeoutController ? setTimeout(() => timeoutController.abort(), 15000) : null;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? timeoutController?.signal,
    });
  } catch {
    throw new ApiClientError(503, GENERIC_ERROR_MESSAGE, null, null);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const isJson = response.headers
    .get('content-type')
    ?.includes('application/json');

  let data: any;
  try {
    data = isJson ? await response.json() : await response.text();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // Si la sesión expiró o el token fue revocado (401) y no estamos en login, cerrar sesión
    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      clearSession();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }

    const backendMessage =
      typeof data?.message === 'string' ? data.message : null;
    const message =
      response.status >= 500 ||
      !backendMessage ||
      isTechnicalMessage(backendMessage)
        ? GENERIC_ERROR_MESSAGE
        : backendMessage;

    throw new ApiClientError(
      response.status,
      message,
      null,
      null,
    );
  }

  // Si la respuesta viene envuelta en el interceptor global { success: true, data: T }
  if (data && typeof data === 'object' && 'data' in data && 'success' in data) {
    return data.data as T;
  }

  return data as T;
}

export async function downloadFile(
  endpoint: string,
): Promise<{ blob: Blob; filename: string | null }> {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const headers = new Headers();
  const token = getToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, { method: 'GET', headers });
  } catch {
    throw new ApiClientError(503, GENERIC_ERROR_MESSAGE, null, null);
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearSession();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }

    const isJson = response.headers
      .get('content-type')
      ?.includes('application/json');
    let data: any;
    try {
      data = isJson ? await response.json() : await response.text();
    } catch {
      data = null;
    }
    const backendMessage =
      typeof data?.message === 'string' ? data.message : null;
    const message =
      response.status >= 500 ||
      !backendMessage ||
      isTechnicalMessage(backendMessage)
        ? GENERIC_ERROR_MESSAGE
        : backendMessage;

    throw new ApiClientError(response.status, message, null, null);
  }

  const disposition = response.headers.get('content-disposition');
  const filename =
    disposition?.match(/filename="?([^";]+)"?/i)?.[1] ?? null;

  return { blob: await response.blob(), filename };
}

export const apiClient = {
  get: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, body?: any, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),

  put: <T>(endpoint: string, body?: any, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }),

  patch: <T>(endpoint: string, body?: any, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),

  delete: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
};
