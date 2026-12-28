import axios from 'axios';
import type { ApiErrorBody } from '../types/api';

let csrfToken: string | null = null;
let csrfHeaderName = 'X-CSRF-TOKEN';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function refreshCsrfToken(): Promise<void> {
  const { data } = await api.get<{ token: string; headerName: string }>('/auth/csrf');
  csrfToken = data.token;
  csrfHeaderName = data.headerName || 'X-CSRF-TOKEN';
}

export function clearCsrfToken(): void {
  csrfToken = null;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    if (!csrfToken) {
      await refreshCsrfToken();
    }
    if (csrfToken) {
      config.headers.set(csrfHeaderName, csrfToken);
    }
  }
  return config;
});

export function extractApiError(error: unknown): { code: string; message: string; status: number } {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const body = error.response?.data as Partial<ApiErrorBody> | undefined;
    if (body?.message) {
      return { code: body.code || 'ERROR', message: body.message, status };
    }
    if (status === 401) return { code: 'UNAUTHENTICATED', message: 'Please sign in to continue.', status };
    if (status === 403) return { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.', status };
    if (status === 404) return { code: 'NOT_FOUND', message: 'The requested record was not found.', status };
    if (status === 409) return { code: 'CONFLICT', message: 'This action conflicts with the current state.', status };
    return { code: 'NETWORK_ERROR', message: 'Unable to reach the server. Please try again.', status };
  }
  return { code: 'UNKNOWN', message: 'An unexpected error occurred.', status: 0 };
}
