export interface SensorTelemetry {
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

export interface SmartHomeDevice {
  deviceCode: string;
  isOnline: boolean;
  relayState: boolean;
  securityArmed: boolean;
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
  metric: 'pm25' | 'soil_moisture' | 'temperature' | 'ups_voltage';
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
  return pm25 > 100;
}

export function isSoilDry(soilMoisture: number): boolean {
  return soilMoisture < 30;
}

export function isUpsLow(upsVoltage: number): boolean {
  return upsVoltage < 10.5;
}
