import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_CONFIG } from '@/core/config/env';
import { apiClient, extractApiErrorMessage, setApiAuthToken, setApiBaseUrl } from '@/core/network/apiClient';
import { mqttService } from '@/core/network/mqttService';
import { registerDevicePushToken, unregisterDevicePushToken } from '@/core/services/pushNotificationService';

const STORAGE_KEY = 'smarthome_auth_v1';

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
  hydrated: boolean;
  isLoading: boolean;
  error: string | null;
  fcmToken: string | null;
  hydrate: () => Promise<void>;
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
  }) => Promise<void>;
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
  hydrated: false,
  isLoading: false,
  error: null,
  fcmToken: null,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedAuthState>;
        const apiBaseUrl = parsed.apiBaseUrl || DEFAULT_CONFIG.apiBaseUrl;
        setApiBaseUrl(apiBaseUrl);
        if (parsed.accessToken) {
          setApiAuthToken(parsed.accessToken);
        }
        set({
          accessToken: parsed.accessToken ?? null,
          user: parsed.user ?? null,
          deviceCode: parsed.deviceCode || DEFAULT_CONFIG.deviceCode,
          apiBaseUrl,
          mqttWsUrl: parsed.mqttWsUrl || DEFAULT_CONFIG.mqttWsUrl,
          mqttUser: parsed.mqttUser || DEFAULT_CONFIG.mqttUser,
          mqttPass: parsed.mqttPass || DEFAULT_CONFIG.mqttPass,
          hydrated: true,
        });
        return;
      }
    } catch {
      // Dùng cấu hình mặc định nếu storage lỗi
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
        mqttPass: mqttPass !== undefined ? mqttPass : get().mqttPass,
      };

      await savePersisted(nextState);
      set({ ...nextState, isLoading: false, error: null });

      const pushToken = await registerDevicePushToken();
      if (pushToken) {
        set({ fcmToken: pushToken });
      }
      return true;
    } catch (err) {
      set({ isLoading: false, error: extractApiErrorMessage(err) });
      return false;
    }
  },

  updateSettings: async (params) => {
    const s = get();
    setApiBaseUrl(params.apiBaseUrl.trim());
    const nextState: PersistedAuthState = {
      accessToken: s.accessToken,
      user: s.user,
      deviceCode: params.deviceCode.trim() || DEFAULT_CONFIG.deviceCode,
      apiBaseUrl: params.apiBaseUrl.trim(),
      mqttWsUrl: params.mqttWsUrl.trim(),
      mqttUser: params.mqttUser.trim(),
      mqttPass: params.mqttPass,
    };
    await savePersisted(nextState);
    set(nextState);
  },

  logout: async () => {
    const { fcmToken, apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, deviceCode } = get();
    await unregisterDevicePushToken(fcmToken);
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
    set({ accessToken: null, user: null, fcmToken: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
