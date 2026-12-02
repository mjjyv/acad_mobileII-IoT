export type LightMode = 'WARM' | 'NEUTRAL' | 'COOL';
export type SceneId = 'HOME' | 'AWAY' | 'NIGHT';

export type ChartMetricKey =
  | 'temperature'
  | 'humidity'
  | 'pm25'
  | 'gasPpm'
  | 'soilMoisture'
  | 'upsVoltage'
  | 'distanceCm';

export type ThresholdLevel = 'normal' | 'warning' | 'danger';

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

export interface SensorHistoryPoint extends SensorTelemetry {
  id: string;
}

export type TrendHistoryMap = Record<ChartMetricKey, number[]>;

export function createEmptyTrendMap(): TrendHistoryMap {
  return {
    temperature: [],
    humidity: [],
    pm25: [],
    gasPpm: [],
    soilMoisture: [],
    upsVoltage: [],
    distanceCm: [],
  };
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

export type RuleMetric = AutomationRule['metric'];

export interface AutomationRule {
  id: string;
  deviceId: string;
  metric: 'pm25' | 'soil_moisture' | 'temperature' | 'ups_voltage' | 'gas_ppm';
  operator: 'GT' | 'LT' | 'EQ';
  thresholdValue: number;
  actionType: 'RELAY_ON' | 'RELAY_OFF' | 'PUSH_ALERT';
  isActive: boolean;
}

export type CreateRulePayload = Omit<AutomationRule, 'id' | 'deviceId'>;
export type UpdateRulePayload = Partial<CreateRulePayload>;

export interface SecurityAlert {
  alertType: string;
  severity: string;
  message: string;
  createdAt: string;
}

export interface MetricAssessment {
  level: ThresholdLevel;
  statusLabel: string;
  ruleCaption: string;
  progressRatio: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function isAirPolluted(pm25: number): boolean {
  return pm25 > 150;
}

export function isAirWarning(pm25: number): boolean {
  return pm25 > 100 && pm25 <= 150;
}

export function isGasDanger(gasPpm: number): boolean {
  return gasPpm > 600;
}

export function isGasWarning(gasPpm: number): boolean {
  return gasPpm >= 450 && gasPpm <= 600;
}

export function isSoilDry(soilMoisture: number): boolean {
  return soilMoisture < 30;
}

export function isSoilRecovering(soilMoisture: number): boolean {
  return soilMoisture >= 30 && soilMoisture < 45;
}

export function isUpsLow(upsVoltage: number): boolean {
  return upsVoltage < 3.3;
}

export function isUpsRecovering(upsVoltage: number): boolean {
  return upsVoltage >= 3.3 && upsVoltage < 3.6;
}

export function isTempHigh(temperature: number): boolean {
  return temperature > 38;
}

export function isObjectNear(distanceCm: number): boolean {
  return distanceCm > 0 && distanceCm < 50;
}

export function assessTemperature(value: number): MetricAssessment {
  const high = isTempHigh(value);
  return {
    level: high ? 'danger' : value > 33 ? 'warning' : 'normal',
    statusLabel: high ? 'Nóng bất thường' : value > 33 ? 'Hơi cao' : 'Ổn định',
    ruleCaption: 'Ngưỡng an toàn ≤ 38 °C',
    progressRatio: clamp01(value / 50),
  };
}

export function assessHumidity(value: number): MetricAssessment {
  const dry = value < 30;
  const humid = value > 85;
  return {
    level: dry || humid ? 'warning' : 'normal',
    statusLabel: dry ? 'Không khí khô' : humid ? 'Độ ẩm cao' : 'Dễ chịu',
    ruleCaption: 'Vùng thoải mái 30–85 %',
    progressRatio: clamp01(value / 100),
  };
}

export function assessSoilMoisture(value: number): MetricAssessment {
  if (isSoilDry(value)) {
    return {
      level: 'warning',
      statusLabel: 'Đất khô · Tự bật bơm',
      ruleCaption: 'Hysteresis: bật < 30% · tắt ≥ 45%',
      progressRatio: clamp01(value / 100),
    };
  }
  return {
    level: 'normal',
    statusLabel: isSoilRecovering(value) ? 'Đang hồi ẩm' : 'Đủ ẩm',
    ruleCaption: 'Hysteresis: bật < 30% · tắt ≥ 45%',
    progressRatio: clamp01(value / 100),
  };
}

export function assessPm25(value: number): MetricAssessment {
  if (isAirPolluted(value)) {
    return {
      level: 'danger',
      statusLabel: 'Ô nhiễm cao',
      ruleCaption: 'Cảnh báo khi > 150 µg/m³',
      progressRatio: clamp01(value / 300),
    };
  }
  if (isAirWarning(value)) {
    return {
      level: 'warning',
      statusLabel: 'Bụi tăng nhẹ',
      ruleCaption: 'Cảnh báo khi > 150 µg/m³',
      progressRatio: clamp01(value / 300),
    };
  }
  return {
    level: 'normal',
    statusLabel: 'Trong lành',
    ruleCaption: 'Ngưỡng an toàn ≤ 150 µg/m³',
    progressRatio: clamp01(value / 300),
  };
}

export function assessGasPpm(value: number): MetricAssessment {
  if (isGasDanger(value)) {
    return {
      level: 'danger',
      statusLabel: 'Rò rỉ Gas / Khói',
      ruleCaption: 'Báo động > 600 ppm (hồi ≤ 450)',
      progressRatio: clamp01(value / 1000),
    };
  }
  if (isGasWarning(value)) {
    return {
      level: 'warning',
      statusLabel: 'Tăng nhẹ',
      ruleCaption: 'Báo động > 600 ppm (hồi ≤ 450)',
      progressRatio: clamp01(value / 1000),
    };
  }
  return {
    level: 'normal',
    statusLabel: 'An toàn',
    ruleCaption: 'Ngưỡng an toàn ≤ 600 ppm',
    progressRatio: clamp01(value / 1000),
  };
}

export function assessUpsVoltage(value: number): MetricAssessment {
  if (isUpsLow(value)) {
    return {
      level: 'danger',
      statusLabel: 'Mất lưới / Pin yếu',
      ruleCaption: 'Cảnh báo < 3.30 V (hồi ≥ 3.60 V)',
      progressRatio: clamp01(value / 4.2),
    };
  }
  if (isUpsRecovering(value)) {
    return {
      level: 'warning',
      statusLabel: 'Đang nạp lại',
      ruleCaption: 'Cảnh báo < 3.30 V (hồi ≥ 3.60 V)',
      progressRatio: clamp01(value / 4.2),
    };
  }
  return {
    level: 'normal',
    statusLabel: 'Nguồn ổn định',
    ruleCaption: 'Dải chuẩn 3.30–4.20 V',
    progressRatio: clamp01(value / 4.2),
  };
}

export function assessDistance(value: number): MetricAssessment {
  if (isObjectNear(value)) {
    return {
      level: 'warning',
      statusLabel: 'Có vật cản gần',
      ruleCaption: 'Cảnh báo vùng gần < 50 cm',
      progressRatio: clamp01(value / 400),
    };
  }
  return {
    level: 'normal',
    statusLabel: 'Thông thoáng',
    ruleCaption: 'Cảnh báo vùng gần < 50 cm',
    progressRatio: clamp01(value / 400),
  };
}
