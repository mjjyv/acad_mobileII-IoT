import { apiClient } from '@/core/network/apiClient';
import type {
  AccessLogItem,
  AutomationRule,
  CreateRulePayload,
  LightMode,
  SceneId,
  SensorHistoryPoint,
  SensorTelemetry,
  SmartHomeDevice,
  UpdateRulePayload,
} from '../domain/entities';

export interface LatestDeviceResponse {
  deviceCode: string;
  isOnline: boolean;
  relayState: boolean;
  securityArmed: boolean;
  light?: {
    on: boolean;
    brightness: number;
    mode: LightMode;
  };
  shadePercent?: number;
  lastSeenAt: string | null;
  sensors: {
    temperature: number;
    humidity: number;
    pm25: number;
    soilMoisture: number;
    distanceCm: number;
    upsVoltage: number;
    gasPpm?: number;
  } | null;
  security: {
    door1Open: boolean;
    door2Open: boolean;
    securityArmed: boolean;
  } | null;
  recordedAt: string | null;
}

interface RawHistoryItem {
  id: string;
  temperature: number;
  humidity: number;
  pm25: number;
  soilMoisture: number;
  distanceCm: number;
  upsVoltage: number;
  gasPpm?: number;
  door1Open: boolean;
  door2Open: boolean;
  recordedAt: string;
}

export const deviceRepository = {
  async getLatest(deviceCode: string): Promise<{
    device: SmartHomeDevice;
    telemetry: SensorTelemetry | null;
  }> {
    const res = await apiClient.get<LatestDeviceResponse>(`/devices/${deviceCode}/latest`);
    const d = res.data;
    return {
      device: {
        deviceCode: d.deviceCode,
        isOnline: d.isOnline,
        relayState: d.relayState,
        securityArmed: d.securityArmed,
        lightOn: d.light?.on ?? false,
        lightBrightness: d.light?.brightness ?? 80,
        lightMode: d.light?.mode ?? 'NEUTRAL',
        shadePercent: d.shadePercent ?? 0,
        lastSeenAt: d.lastSeenAt,
      },
      telemetry:
        d.sensors && d.security
          ? {
              ...d.sensors,
              gasPpm: d.sensors.gasPpm ?? 0,
              door1Open: d.security.door1Open,
              door2Open: d.security.door2Open,
              recordedAt: d.recordedAt || new Date().toISOString(),
            }
          : null,
    };
  },

  async getHistory(deviceCode: string, limit = 30): Promise<SensorHistoryPoint[]> {
    const res = await apiClient.get<{ items: RawHistoryItem[] }>('/sensors/history', {
      params: { deviceCode, limit },
    });
    return res.data.items.map((item) => ({
      ...item,
      gasPpm: item.gasPpm ?? 0,
    }));
  },

  async getRules(deviceCode: string): Promise<AutomationRule[]> {
    const res = await apiClient.get<{ items: AutomationRule[] }>(`/devices/${deviceCode}/rules`);
    return res.data.items;
  },

  async createRule(deviceCode: string, payload: CreateRulePayload): Promise<AutomationRule> {
    const res = await apiClient.post<AutomationRule>(`/devices/${deviceCode}/rules`, payload);
    return res.data;
  },

  async updateRule(
    deviceCode: string,
    ruleId: string,
    payload: UpdateRulePayload
  ): Promise<AutomationRule> {
    const res = await apiClient.put<AutomationRule>(
      `/devices/${deviceCode}/rules/${ruleId}`,
      payload
    );
    return res.data;
  },

  async deleteRule(deviceCode: string, ruleId: string): Promise<void> {
    await apiClient.delete(`/devices/${deviceCode}/rules/${ruleId}`);
  },

  async controlDevice(
    deviceCode: string,
    payload: {
      relayState?: boolean;
      manualOverride?: boolean;
      securityArmed?: boolean;
      lightOn?: boolean;
      lightBrightness?: number;
      lightMode?: LightMode;
      shadePercent?: number;
    }
  ): Promise<{
    deviceCode: string;
    updatedState: {
      relayState: boolean;
      securityArmed: boolean;
      light?: {
        on: boolean;
        brightness: number;
        mode: LightMode;
      };
      shadePercent?: number;
    };
    syncStatus: string;
  }> {
    const res = await apiClient.post(`/devices/${deviceCode}/control`, payload);
    return res.data;
  },

  async runScene(
    deviceCode: string,
    sceneId: SceneId
  ): Promise<{
    deviceCode: string;
    sceneId: SceneId;
    updatedState: {
      relayState: boolean;
      securityArmed: boolean;
      light: {
        on: boolean;
        brightness: number;
        mode: LightMode;
      };
      shadePercent: number;
    };
    syncStatus: string;
  }> {
    const res = await apiClient.post(`/devices/${deviceCode}/scenes/${sceneId}`);
    return res.data;
  },

  async getAccessLogs(deviceCode: string, limit = 50): Promise<AccessLogItem[]> {
    const res = await apiClient.get<{ items: AccessLogItem[] }>(
      `/devices/${deviceCode}/access-logs`,
      { params: { limit } }
    );
    return res.data.items;
  },

  async updatePin(deviceCode: string, pinCode: string): Promise<void> {
    await apiClient.put(`/devices/${deviceCode}/pin`, { pinCode });
  },
};
