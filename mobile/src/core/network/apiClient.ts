import axios, { AxiosError } from 'axios';
import { DEFAULT_CONFIG } from '../config/env';

let authToken: string | null = null;
let unauthorizedHandler: ((reason?: string) => void | Promise<void>) | null = null;
let handlingUnauthorized = false;

export const apiClient = axios.create({
  baseURL: DEFAULT_CONFIG.apiBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function setApiBaseUrl(url: string) {
  apiClient.defaults.baseURL = url.replace(/\/+$/, '');
}

export function setApiAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(handler: ((reason?: string) => void | Promise<void>) | null) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const reqUrl = error.config?.url ?? '';
      const isLoginRequest = reqUrl.includes('/auth/login');
      const isTokenLogout =
        reqUrl.includes('/notifications/token') &&
        (error.config?.method ?? '').toLowerCase() === 'delete';

      if (status === 401 && !isLoginRequest && !isTokenLogout && authToken && !handlingUnauthorized) {
        handlingUnauthorized = true;
        const serverErr = (error.response?.data as { error?: string } | undefined)?.error;
        const reason =
          serverErr && /expired|invalid/i.test(serverErr)
            ? 'Phiên đăng nhập đã hết hạn hoặc không khớp máy chủ. Vui lòng đăng nhập lại.'
            : 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.';
        void Promise.resolve(unauthorizedHandler?.(reason)).finally(() => {
          handlingUnauthorized = false;
        });
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ error?: string; message?: string }>;
    if (axiosErr.response?.data?.error) return axiosErr.response.data.error;
    if (axiosErr.response?.data?.message) return axiosErr.response.data.message;
    if (axiosErr.code === 'ECONNABORTED') return 'Kết nối máy chủ quá thời gian chờ';
    if (!axiosErr.response) return 'Không thể kết nối tới API Server (kiểm tra mạng hoặc URL)';
    return `Lỗi HTTP ${axiosErr.response.status}`;
  }
  if (err instanceof Error) return err.message;
  return 'Đã xảy ra lỗi không xác định';
}
