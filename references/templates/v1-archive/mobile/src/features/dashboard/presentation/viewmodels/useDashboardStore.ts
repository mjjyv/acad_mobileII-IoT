import { create } from 'zustand';
import { buildDeviceTopics } from '@/core/config/env';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { type MqttConnectionStatus, mqttService } from '@/core/network/mqttService';
import { deviceRepository } from '../../data/deviceRepository';
import type {
  SceneId,
  SecurityAlert,
  SensorTelemetry,
  SmartHomeDevice,
} from '../../domain/entities';

interface DashboardStore {
  mqttStatus: MqttConnectionStatus;
  mqttError: string | null;
  device: SmartHomeDevice;
  telemetry: SensorTelemetry | null;
  recentAlerts: SecurityAlert[];
  relayPending: boolean;
  armedPending: boolean;
  scenePending: SceneId | null;
  isFetchingLatest: boolean;
  apiError: string | null;
  initRealtime: (params: {
    wsUrl: string;
    username: string;
    password: string;
    deviceCode: string;
  }) => Promise<void>;
  refreshLatest: (deviceCode: string) => Promise<void>;
  toggleRelay: (nextState: boolean) => Promise<void>;
  toggleSecurityArmed: (nextState: boolean) => Promise<void>;
  runScene: (sceneId: SceneId) => Promise<void>;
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
    lastSeenAt: null,
  },
  telemetry: null,
  recentAlerts: [],
  relayPending: false,
  armedPending: false,
  scenePending: null,
  isFetchingLatest: false,
  apiError: null,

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
            lastSeenAt: new Date().toISOString(),
          },
          telemetry: {
            ...payload.sensors,
            door1Open: payload.security.door1Open,
            door2Open: payload.security.door2Open,
            recordedAt: new Date().toISOString(),
          },
          relayPending: false,
          armedPending: false,
        }));
      },
      onRelayState: (relayState) => {
        set((s) => ({
          device: { ...s.device, relayState },
          relayPending: false,
        }));
      },
      onSecurityState: (securityArmed) => {
        set((s) => ({
          device: { ...s.device, securityArmed },
          armedPending: false,
        }));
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
    await get().refreshLatest(deviceCode);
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

  toggleRelay: async (nextState: boolean) => {
    const code = get().device.deviceCode;
    const topics = buildDeviceTopics(code);
    set({ relayPending: true, apiError: null });

    const published = mqttService.publishCommand(
      topics.cmdRelay,
      { relayState: nextState, manualOverride: true },
      1
    );

    if (!published) {
      try {
        await deviceRepository.controlDevice(code, {
          relayState: nextState,
          manualOverride: true,
        });
        set((s) => ({
          device: { ...s.device, relayState: nextState },
          relayPending: false,
        }));
      } catch (err) {
        set({ relayPending: false, apiError: extractApiErrorMessage(err) });
      }
      return;
    }

    // Timeout an toàn nếu ESP32 offline không phản hồi state/relay
    setTimeout(() => {
      if (get().relayPending) {
        set({ relayPending: false });
      }
    }, 5000);
  },

  toggleSecurityArmed: async (nextState: boolean) => {
    const code = get().device.deviceCode;
    const topics = buildDeviceTopics(code);
    set({ armedPending: true, apiError: null });

    const published = mqttService.publishCommand(
      topics.cmdSecurity,
      { securityArmed: nextState },
      1
    );

    if (!published) {
      try {
        await deviceRepository.controlDevice(code, { securityArmed: nextState });
        set((s) => ({
          device: { ...s.device, securityArmed: nextState },
          armedPending: false,
        }));
      } catch (err) {
        set({ armedPending: false, apiError: extractApiErrorMessage(err) });
      }
      return;
    }

    setTimeout(() => {
      if (get().armedPending) {
        set({ armedPending: false });
      }
    }, 5000);
  },

  runScene: async (sceneId: SceneId) => {
    const code = get().device.deviceCode;
    const topics = buildDeviceTopics(code);
    const config: Record<SceneId, { relayState: boolean; manualOverride: boolean; securityArmed: boolean }> = {
      HOME: { relayState: true, manualOverride: true, securityArmed: false },
      AWAY: { relayState: false, manualOverride: false, securityArmed: true },
      NIGHT: { relayState: false, manualOverride: true, securityArmed: true },
    };
    const preset = config[sceneId];

    set({ scenePending: sceneId, apiError: null });

    mqttService.publishCommand(
      topics.cmdRelay,
      { relayState: preset.relayState, manualOverride: preset.manualOverride },
      1
    );
    mqttService.publishCommand(
      topics.cmdSecurity,
      { securityArmed: preset.securityArmed },
      1
    );

    try {
      const res = await deviceRepository.triggerScene(code, sceneId);
      set((s) => ({
        device: {
          ...s.device,
          relayState: res.updatedState.relayState,
          securityArmed: res.updatedState.securityArmed,
        },
        scenePending: null,
      }));
    } catch (err) {
      set({
        scenePending: null,
        apiError: extractApiErrorMessage(err),
      });
    }
  },

  pushLiveAlert: (alert) => {
    set((s) => ({
      recentAlerts: [alert, ...s.recentAlerts].slice(0, 20),
    }));
  },
}));
