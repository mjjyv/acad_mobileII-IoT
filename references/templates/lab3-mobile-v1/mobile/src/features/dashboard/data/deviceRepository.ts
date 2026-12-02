import { apiClient } from '@/core/network/apiClient';
import type {
  AccessLogItem,
  AutomationRule,
  SceneId,
  SensorTelemetry,
  SmartHomeDevice,
} from '../domain/entities';

export interface LatestDeviceResponse {
  deviceCode: string;
  isOnline: boolean;
  relayState: boolean;
  securityArmed: boolean;
  lastSeenAt: string | null;
  sensors: {
    temperature: number;
    humidity: number;
    pm25: number;
    soilMoisture: number;
    distanceCm: number;
    upsVoltage: number;
  } | null;
  security: {
    door1Open: boolean;
    door2Open: boolean;
    securityArmed: boolean;
  } | null;
  recordedAt: string | null;
}

export interface HistoryItemDto {
  id: string;
  temperature: number;
  humidity: number;
  pm25: number;
  soilMoisture: number;
  distanceCm: number;
  upsVoltage: number;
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
        lastSeenAt: d.lastSeenAt,
      },
      telemetry:
        d.sensors && d.security
          ? {
              ...d.sensors,
              door1Open: d.security.door1Open,
              door2Open: d.security.door2Open,
              recordedAt: d.recordedAt || new Date().toISOString(),
            }
          : null,
    };
  },

  async getHistory(deviceCode: string, limit = 30): Promise<HistoryItemDto[]> {
    const res = await apiClient.get<{ items: HistoryItemDto[] }>('/sensors/history', {
      params: { deviceCode, limit },
    });
    return res.data.items;
  },

  async controlDevice(
    deviceCode: string,
    payload: { relayState?: boolean; manualOverride?: boolean; securityArmed?: boolean }
  ) {
    const res = await apiClient.post(`/devices/${deviceCode}/control`, payload);
    return res.data;
  },

  async getAccessLogs(deviceCode: string, limit = 50): Promise<AccessLogItem[]> {
    const res = await apiClient.get<{ items: AccessLogItem[] }>(
      `/devices/${deviceCode}/access-logs`,
      { params: { limit } }
    );
    return res.data.items;
  },

  async getRules(deviceCode: string): Promise<AutomationRule[]> {
    const res = await apiClient.get<{ items: AutomationRule[] }>(`/devices/${deviceCode}/rules`);
    return res.data.items;
  },

  async updateRule(
    deviceCode: string,
    ruleId: string,
    payload: Partial<Pick<AutomationRule, 'thresholdValue' | 'isActive' | 'operator' | 'actionType'>>
  ): Promise<AutomationRule> {
    const res = await apiClient.put<AutomationRule>(
      `/devices/${deviceCode}/rules/${ruleId}`,
      payload
    );
    return res.data;
  },

  async createRule(
    deviceCode: string,
    payload: Omit<AutomationRule, 'id' | 'deviceId'>
  ): Promise<AutomationRule> {
    const res = await apiClient.post<AutomationRule>(`/devices/${deviceCode}/rules`, payload);
    return res.data;
  },

  async updatePin(deviceCode: string, pinCode: string): Promise<void> {
    await apiClient.put(`/devices/${deviceCode}/pin`, { pinCode });
  },

  async deleteRule(deviceCode: string, ruleId: string): Promise<void> {
    await apiClient.delete(`/devices/${deviceCode}/rules/${ruleId}`);
  },

  async triggerScene(deviceCode: string, sceneId: SceneId) {
    const res = await apiClient.post<{
      deviceCode: string;
      sceneId: SceneId;
      updatedState: { relayState: boolean; securityArmed: boolean };
    }>(`/devices/${deviceCode}/scenes/${sceneId}`);
    return res.data;
  },
};
