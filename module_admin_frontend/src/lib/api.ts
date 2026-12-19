import type {
  CurrentUser,
  HealthResponse,
  LogEntry,
  ModelMember,
  TokenResponse,
  User,
} from '../types/api';

const TOKEN_KEY = 'admin_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}

/**
 * Base de la API.
 * - Por defecto, mismo origen: en dev Vite hace proxy de /auth, /admin, /user…
 *   hacia el backend; en producción el panel se monta junto a la API.
 * - VITE_API_BASE permite apuntar a un backend externo (p. ej. http://localhost:8000).
 */
export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

type QueryValue = string | number | boolean | undefined | null;

function queryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : '';
}

function extractDetail(status: number, payload: unknown): string {
  if (payload && typeof payload === 'object' && 'detail' in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => (item && typeof item === 'object' && 'msg' in item ? String((item as { msg: unknown }).msg) : JSON.stringify(item)))
        .join(', ');
    }
    return JSON.stringify(detail);
  }
  if (typeof payload === 'string' && payload) return payload;
  return `Error ${status}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const body = init.body;
  if (body && typeof body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(API_BASE + path, { ...init, headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ApiError(
      0,
      `No se pudo conectar con la API (${API_BASE || 'mismo origen'}). ${reason}`.trim(),
    );
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, extractDetail(response.status, payload));
  }

  return payload as T;
}

export interface UserListParams {
  limit?: number;
  offset?: number;
  active?: boolean;
}

export interface LogListParams {
  offset?: number;
  limit?: number;
  wordKey?: string;
}

export interface UserUpdatePayload {
  name?: string;
  active?: boolean;
}

export const api = {
  async login(email: string, password: string): Promise<TokenResponse> {
    const body = new URLSearchParams({ email, password });
    const raw = await request<{
      accessToken?: string;
      access_token?: string;
      tokenType?: string;
      token_type?: string;
    }>('/auth/login', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    const accessToken = raw.accessToken ?? raw.access_token ?? '';
    const tokenType = raw.tokenType ?? raw.token_type ?? 'bearer';
    if (!accessToken) {
      throw new ApiError(500, 'El servidor no devolvió un token de acceso.');
    }
    return { accessToken, tokenType };
  },

  me(): Promise<CurrentUser> {
    return request<CurrentUser>('/auth/me');
  },

  health(): Promise<HealthResponse> {
    return request<HealthResponse>('/health');
  },

  listUsers(params: UserListParams = {}): Promise<User[]> {
    return request<User[]>(`/admin/users${queryString({ ...params })}`);
  },

  getUser(id: string): Promise<User> {
    return request<User>(`/admin/users/${encodeURIComponent(id)}`);
  },

  updateUser(id: string, payload: UserUpdatePayload): Promise<User> {
    return request<User>(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteUser(id: string): Promise<void> {
    return request<void>(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  models(refresh = false): Promise<ModelMember[]> {
    return request<ModelMember[]>(`/admin/${queryString({ refresh: refresh || undefined })}`);
  },

  logs(params: LogListParams = {}): Promise<LogEntry[]> {
    const body = new URLSearchParams();
    body.set('offset', String(params.offset ?? 0));
    body.set('limit', String(params.limit ?? 50));
    // El modelo de filtro usa alias camelCase, pero se acepta también snake_case.
    body.set('word_key', params.wordKey ?? '');
    body.set('wordKey', params.wordKey ?? '');
    return request<LogEntry[]>('/admin/logs', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
};
