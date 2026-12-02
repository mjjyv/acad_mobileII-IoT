import axios, { AxiosError } from 'axios';
import { DEFAULT_CONFIG } from '../config/env';

let authToken: string | null = null;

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

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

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
