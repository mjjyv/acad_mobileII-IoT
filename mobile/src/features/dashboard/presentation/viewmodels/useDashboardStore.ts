import { create } from 'zustand';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { type MqttConnectionStatus, mqttService } from '@/core/network/mqttService';
import { deviceRepository } from '../../data/deviceRepository';
import type {
  AutomationRule,
  CreateRulePayload,
  SecurityAlert,
  SensorTelemetry,
  SmartHomeDevice,
  UpdateRulePayload,
} from '../../domain/entities';

interface DashboardStore {
  mqttStatus: MqttConnectionStatus;
  mqttError: string | null;
  device: SmartHomeDevice;
  telemetry: SensorTelemetry | null;
  recentAlerts: SecurityAlert[];
  isFetchingLatest: boolean;
  apiError: string | null;
  rules: AutomationRule[];
  rulesLoading: boolean;
  rulesError: string | null;
  initRealtime: (params: {
    wsUrl: string;
    username: string;
    password: string;
    deviceCode: string;
  }) => Promise<void>;
  refreshLatest: (deviceCode: string) => Promise<void>;
  fetchRules: (deviceCode: string) => Promise<void>;
  addRule: (deviceCode: string, payload: CreateRulePayload) => Promise<AutomationRule>;
  editRule: (
    deviceCode: string,
    ruleId: string,
    payload: UpdateRulePayload
  ) => Promise<AutomationRule>;
  removeRule: (deviceCode: string, ruleId: string) => Promise<void>;
  pushLiveAlert: (alert: SecurityAlert) => void;
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  mqttStatus: 'DISCONNECTED',
  mqttError: null,
  device: {
    deviceCode: 'ESP32_SH_01',
    isOnline: false,
    relayState: false,
    securityArmed: true,
    lightOn: false,
    lightBrightness: 80,
    lightMode: 'NEUTRAL',
    shadePercent: 0,
    lastSeenAt: null,
  },
  telemetry: null,
  recentAlerts: [],
  isFetchingLatest: false,
  apiError: null,
  rules: [],
  rulesLoading: false,
  rulesError: null,

  initRealtime: async ({ wsUrl, username, password, deviceCode }) => {
    set((s) => ({
      device: { ...s.device, deviceCode },
    }));

    mqttService.setListeners({
      onStatusChange: (mqttStatus, errMsg) => {
        set({ mqttStatus, mqttError: errMsg ?? null });
      },
      onDeviceLwt: (isOnline) => {
        set((s) => ({
          device: {
            ...s.device,
            isOnline,
            lastSeenAt: new Date().toISOString(),
          },
        }));
      },
      onTelemetry: (payload) => {
        set((s) => ({
          device: {
            ...s.device,
            deviceCode: payload.deviceCode,
            isOnline: true,
            relayState: payload.relayState,
            securityArmed: payload.security.securityArmed,
            lightOn: payload.light?.on ?? s.device.lightOn,
            lightBrightness: payload.light?.brightness ?? s.device.lightBrightness,
            lightMode: payload.light?.mode ?? s.device.lightMode,
            shadePercent: payload.shadePercent ?? s.device.shadePercent,
            lastSeenAt: new Date().toISOString(),
          },
          telemetry: {
            ...payload.sensors,
            door1Open: payload.security.door1Open,
            door2Open: payload.security.door2Open,
            recordedAt: new Date().toISOString(),
          },
        }));
      },
      onRelayState: (relayState) => {
        set((s) => ({ device: { ...s.device, relayState } }));
      },
      onSecurityState: (securityArmed) => {
        set((s) => ({ device: { ...s.device, securityArmed } }));
      },
      onLightState: (light) => {
        set((s) => ({
          device: {
            ...s.device,
            lightOn: light.lightOn,
            lightBrightness: light.brightness,
            lightMode: light.mode,
          },
        }));
      },
      onShadeState: (shadePercent) => {
        set((s) => ({ device: { ...s.device, shadePercent } }));
      },
      onAlert: (alert) => {
        get().pushLiveAlert({
          alertType: alert.alertType,
          severity: alert.severity,
          message: alert.message,
          createdAt: new Date().toISOString(),
        });
      },
    });

    mqttService.connect({ wsUrl, username, password, deviceCode });
    await Promise.all([get().refreshLatest(deviceCode), get().fetchRules(deviceCode)]);
  },

  refreshLatest: async (deviceCode: string) => {
    set({ isFetchingLatest: true, apiError: null });
    try {
      const { device, telemetry } = await deviceRepository.getLatest(deviceCode);
      set({
        device,
        telemetry: telemetry ?? get().telemetry,
        isFetchingLatest: false,
      });
    } catch (err) {
      set({
        isFetchingLatest: false,
        apiError: extractApiErrorMessage(err),
      });
    }
  },

  fetchRules: async (deviceCode: string) => {
    set({ rulesLoading: true, rulesError: null });
    try {
      const rules = await deviceRepository.getRules(deviceCode);
      set({ rules, rulesLoading: false });
    } catch (err) {
      set({
        rulesLoading: false,
        rulesError: extractApiErrorMessage(err),
      });
    }
  },

  addRule: async (deviceCode, payload) => {
    const created = await deviceRepository.createRule(deviceCode, payload);
    set((s) => ({ rules: [...s.rules, created] }));
    return created;
  },

  editRule: async (deviceCode, ruleId, payload) => {
    const updated = await deviceRepository.updateRule(deviceCode, ruleId, payload);
    set((s) => ({
      rules: s.rules.map((r) => (r.id === ruleId ? updated : r)),
    }));
    return updated;
  },

  removeRule: async (deviceCode, ruleId) => {
    await deviceRepository.deleteRule(deviceCode, ruleId);
    set((s) => ({
      rules: s.rules.filter((r) => r.id !== ruleId),
    }));
  },

  pushLiveAlert: (alert) => {
    set((s) => ({
      recentAlerts: [alert, ...s.recentAlerts].slice(0, 20),
    }));
  },
}));
