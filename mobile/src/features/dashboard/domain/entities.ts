export type LightMode = 'WARM' | 'NEUTRAL' | 'COOL';
export type SceneId = 'HOME' | 'AWAY' | 'NIGHT';

export interface SensorTelemetry {
  temperature: number;
  humidity: number;
  pm25: number;
  soilMoisture: number;
  distanceCm: number;
  upsVoltage: number;
  gasPpm: number;
  door1Open: boolean;
  door2Open: boolean;
  recordedAt: string;
}

export interface SmartHomeDevice {
  deviceCode: string;
  isOnline: boolean;
  relayState: boolean;
  securityArmed: boolean;
  lightOn: boolean;
  lightBrightness: number;
  lightMode: LightMode;
  shadePercent: number;
  lastSeenAt: string | null;
}

export interface AccessLogItem {
  id: string;
  eventType: string;
  isSuccess: boolean;
  description: string;
  createdAt: string;
}

export interface AutomationRule {
  id: string;
  deviceId: string;
  metric: 'pm25' | 'soil_moisture' | 'temperature' | 'ups_voltage' | 'gas_ppm';
  operator: 'GT' | 'LT' | 'EQ';
  thresholdValue: number;
  actionType: 'RELAY_ON' | 'RELAY_OFF' | 'PUSH_ALERT';
  isActive: boolean;
}

export interface SecurityAlert {
  alertType: string;
  severity: string;
  message: string;
  createdAt: string;
}

export function isAirPolluted(pm25: number): boolean {
  return pm25 > 150;
}

export function isGasDanger(gasPpm: number): boolean {
  return gasPpm > 600;
}

export function isSoilDry(soilMoisture: number): boolean {
  return soilMoisture < 30;
}

export function isUpsLow(upsVoltage: number): boolean {
  return upsVoltage < 3.3;
}

export function isTempHigh(temperature: number): boolean {
  return temperature > 38;
}

export function isObjectNear(distanceCm: number): boolean {
  return distanceCm > 0 && distanceCm < 50;
}
