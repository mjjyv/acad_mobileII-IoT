import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { DEFAULT_CONFIG } from '@/core/config/env';
import {
  apiClient,
  extractApiErrorMessage,
  setApiAuthToken,
  setApiBaseUrl,
  setUnauthorizedHandler,
} from '@/core/network/apiClient';
import { mqttService } from '@/core/network/mqttService';
import { unregisterDevicePushToken } from '@/core/services/pushNotificationService';

const STORAGE_KEY = 'smarthome_auth_v1';

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
    if (typeof globalThis.atob === 'function') {
      return globalThis.atob(padded);
    }
    let output = '';
    for (let i = 0; i < padded.length; i += 4) {
      const c1 = BASE64_CHARS.indexOf(padded[i]);
      const c2 = BASE64_CHARS.indexOf(padded[i + 1]);
      const c3 = BASE64_CHARS.indexOf(padded[i + 2]);
      const c4 = BASE64_CHARS.indexOf(padded[i + 3]);
      if (c1 < 0 || c2 < 0 || c3 < 0 || c4 < 0) return null;
      const n = (c1 << 18) | (c2 << 12) | ((c3 & 63) << 6) | (c4 & 63);
      output += String.fromCharCode((n >> 16) & 255);
      if (c3 !== 64) output += String.fromCharCode((n >> 8) & 255);
      if (c4 !== 64) output += String.fromCharCode(n & 255);
    }
    return output;
  } catch {
    return null;
  }
}

function isJwtExpired(token: string, skewSeconds = 30): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return true;
  const decoded = decodeBase64Url(parts[1]);
  if (!decoded) return true;
  try {
    const payload = JSON.parse(decoded) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    const nowSec = Math.floor(Date.now() / 1000);
    return payload.exp <= nowSec + skewSeconds;
  } catch {
    return true;
  }
}

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

interface PersistedAuthState {
  accessToken: string | null;
  user: AuthUser | null;
  deviceCode: string;
  apiBaseUrl: string;
  mqttWsUrl: string;
  mqttUser: string;
  mqttPass: string;
}

interface AuthStore extends PersistedAuthState {
  pushToken: string | null;
  hydrated: boolean;
  isLoading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  setPushToken: (token: string | null) => void;
  login: (params: {
    email: string;
    password: string;
    apiBaseUrl?: string;
    mqttWsUrl?: string;
    mqttUser?: string;
    mqttPass?: string;
  }) => Promise<boolean>;
  updateSettings: (params: {
    apiBaseUrl: string;
    mqttWsUrl: string;
    mqttUser: string;
    mqttPass: string;
    deviceCode: string;
  }) => Promise<{ requireReauth: boolean }>;
  handleSessionExpired: (reason?: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

async function savePersisted(state: PersistedAuthState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  accessToken: null,
  user: null,
  deviceCode: DEFAULT_CONFIG.deviceCode,
  apiBaseUrl: DEFAULT_CONFIG.apiBaseUrl,
  mqttWsUrl: DEFAULT_CONFIG.mqttWsUrl,
  mqttUser: DEFAULT_CONFIG.mqttUser,
  mqttPass: DEFAULT_CONFIG.mqttPass,
  pushToken: null,
  hydrated: false,
  isLoading: false,
  error: null,

  setPushToken: (pushToken) => set({ pushToken }),

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedAuthState>;
        const apiBaseUrl = parsed.apiBaseUrl || DEFAULT_CONFIG.apiBaseUrl;
        setApiBaseUrl(apiBaseUrl);

        const rawToken = parsed.accessToken ?? null;
        const tokenExpired = rawToken ? isJwtExpired(rawToken) : false;
        const validToken = tokenExpired ? null : rawToken;
        const validUser = tokenExpired ? null : (parsed.user ?? null);

        setApiAuthToken(validToken);

        const hydratedState: PersistedAuthState = {
          accessToken: validToken,
          user: validUser,
          deviceCode: parsed.deviceCode || DEFAULT_CONFIG.deviceCode,
          apiBaseUrl,
          mqttWsUrl: parsed.mqttWsUrl || DEFAULT_CONFIG.mqttWsUrl,
          mqttUser: parsed.mqttUser || DEFAULT_CONFIG.mqttUser,
          mqttPass: parsed.mqttPass || DEFAULT_CONFIG.mqttPass,
        };

        if (tokenExpired) {
          await savePersisted(hydratedState);
        }

        set({
          ...hydratedState,
          error: tokenExpired ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : null,
          hydrated: true,
        });
        return;
      }
    } catch {
      // Dùng cấu hình mặc định nếu đọc AsyncStorage lỗi
    }
    setApiBaseUrl(DEFAULT_CONFIG.apiBaseUrl);
    set({ hydrated: true });
  },

  login: async ({ email, password, apiBaseUrl, mqttWsUrl, mqttUser, mqttPass }) => {
    set({ isLoading: true, error: null });
    const nextApiUrl = (apiBaseUrl || get().apiBaseUrl).trim();
    setApiBaseUrl(nextApiUrl);

    try {
      const res = await apiClient.post<{
        accessToken: string;
        user: AuthUser;
        deviceCode: string;
        mqtt?: { wsUrl?: string; username?: string };
      }>('/auth/login', { email, password });

      const data = res.data;
      setApiAuthToken(data.accessToken);

      const nextState: PersistedAuthState = {
        accessToken: data.accessToken,
        user: data.user,
        deviceCode: data.deviceCode || DEFAULT_CONFIG.deviceCode,
        apiBaseUrl: nextApiUrl,
        mqttWsUrl: (mqttWsUrl || data.mqtt?.wsUrl || get().mqttWsUrl).trim(),
        mqttUser: (mqttUser || data.mqtt?.username || get().mqttUser).trim(),
        mqttPass: mqttPass !== undefined ? mqttPass.trim() : get().mqttPass,
      };

      await savePersisted(nextState);
      set({ ...nextState, isLoading: false, error: null });
      return true;
    } catch (err) {
      set({ isLoading: false, error: extractApiErrorMessage(err) });
      return false;
    }
  },

  updateSettings: async (params) => {
    const s = get();
    const nextApiUrl = params.apiBaseUrl.trim();
    const apiChanged = normalizeUrl(nextApiUrl) !== normalizeUrl(s.apiBaseUrl);
    setApiBaseUrl(nextApiUrl);

    if (apiChanged) {
      mqttService.disconnect();
      setApiAuthToken(null);
    }

    const nextState: PersistedAuthState = {
      accessToken: apiChanged ? null : s.accessToken,
      user: apiChanged ? null : s.user,
      deviceCode: params.deviceCode.trim() || DEFAULT_CONFIG.deviceCode,
      apiBaseUrl: nextApiUrl,
      mqttWsUrl: params.mqttWsUrl.trim(),
      mqttUser: params.mqttUser.trim(),
      mqttPass: params.mqttPass.trim(),
    };
    await savePersisted(nextState);
    set({
      ...nextState,
      ...(apiChanged
        ? {
            pushToken: null,
            error: 'Đã đổi địa chỉ API Server. Vui lòng đăng nhập lại.',
          }
        : {}),
    });
    return { requireReauth: apiChanged };
  },

  handleSessionExpired: async (reason) => {
    const { apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, deviceCode, accessToken } = get();
    if (!accessToken) return;
    mqttService.disconnect();
    setApiAuthToken(null);
    await savePersisted({
      accessToken: null,
      user: null,
      deviceCode,
      apiBaseUrl,
      mqttWsUrl,
      mqttUser,
      mqttPass,
    });
    set({
      accessToken: null,
      user: null,
      pushToken: null,
      error: reason || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    });
  },

  logout: async () => {
    const { apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, deviceCode, pushToken } = get();
    await unregisterDevicePushToken(pushToken);
    mqttService.disconnect();
    setApiAuthToken(null);
    await savePersisted({
      accessToken: null,
      user: null,
      deviceCode,
      apiBaseUrl,
      mqttWsUrl,
      mqttUser,
      mqttPass,
    });
    set({ accessToken: null, user: null, pushToken: null, error: null });
  },

  clearError: () => set({ error: null }),
}));

setUnauthorizedHandler((reason) => useAuthStore.getState().handleSessionExpired(reason));
