import { apiClient } from '@/core/network/apiClient';
import type {
  LightMode,
  SensorTelemetry,
  SmartHomeDevice,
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
};
