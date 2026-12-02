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

export interface DynamicRuleThreshold {
  threshold: number;
  operator: AutomationRule['operator'];
  actionType: AutomationRule['actionType'];
  fromRule: true;
}

export interface ResolvedThresholds {
  temperature?: DynamicRuleThreshold;
  pm25?: DynamicRuleThreshold;
  gasPpm?: DynamicRuleThreshold;
  soilMoisture?: DynamicRuleThreshold;
  upsVoltage?: DynamicRuleThreshold;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function formatOp(op: AutomationRule['operator']): string {
  if (op === 'GT') return '>';
  if (op === 'LT') return '<';
  return '=';
}

export function matchesRuleCondition(
  value: number,
  operator: AutomationRule['operator'],
  threshold: number
): boolean {
  if (operator === 'GT') return value > threshold;
  if (operator === 'LT') return value < threshold;
  return Math.abs(value - threshold) < 0.001;
}

export function resolveMetricRuleThresholds(rules: AutomationRule[]): ResolvedThresholds {
  const resolved: ResolvedThresholds = {};
  const metricMap: Record<RuleMetric, keyof ResolvedThresholds> = {
    temperature: 'temperature',
    pm25: 'pm25',
    gas_ppm: 'gasPpm',
    soil_moisture: 'soilMoisture',
    ups_voltage: 'upsVoltage',
  };

  for (const rule of rules) {
    if (!rule.isActive) continue;
    const targetKey = metricMap[rule.metric];
    if (!resolved[targetKey] || rule.actionType === 'PUSH_ALERT') {
      resolved[targetKey] = {
        threshold: rule.thresholdValue,
        operator: rule.operator,
        actionType: rule.actionType,
        fromRule: true,
      };
    }
  }
  return resolved;
}

export function isAirPolluted(pm25: number, rule?: DynamicRuleThreshold): boolean {
  return rule ? matchesRuleCondition(pm25, rule.operator, rule.threshold) : pm25 > 150;
}

export function isAirWarning(pm25: number, rule?: DynamicRuleThreshold): boolean {
  if (rule) return false;
  return pm25 > 100 && pm25 <= 150;
}

export function isGasDanger(gasPpm: number, rule?: DynamicRuleThreshold): boolean {
  return rule ? matchesRuleCondition(gasPpm, rule.operator, rule.threshold) : gasPpm > 600;
}

export function isGasWarning(gasPpm: number, rule?: DynamicRuleThreshold): boolean {
  if (rule) return false;
  return gasPpm >= 450 && gasPpm <= 600;
}

export function isSoilDry(soilMoisture: number, rule?: DynamicRuleThreshold): boolean {
  return rule
    ? matchesRuleCondition(soilMoisture, rule.operator, rule.threshold)
    : soilMoisture < 30;
}

export function isSoilRecovering(soilMoisture: number, rule?: DynamicRuleThreshold): boolean {
  if (rule) return false;
  return soilMoisture >= 30 && soilMoisture < 45;
}

export function isUpsLow(upsVoltage: number, rule?: DynamicRuleThreshold): boolean {
  return rule
    ? matchesRuleCondition(upsVoltage, rule.operator, rule.threshold)
    : upsVoltage < 3.3;
}

export function isUpsRecovering(upsVoltage: number, rule?: DynamicRuleThreshold): boolean {
  if (rule) return false;
  return upsVoltage >= 3.3 && upsVoltage < 3.6;
}

export function isTempHigh(temperature: number, rule?: DynamicRuleThreshold): boolean {
  return rule
    ? matchesRuleCondition(temperature, rule.operator, rule.threshold)
    : temperature > 38;
}

export function isObjectNear(distanceCm: number): boolean {
  return distanceCm > 0 && distanceCm < 50;
}

export function assessTemperature(value: number, rule?: DynamicRuleThreshold): MetricAssessment {
  const high = isTempHigh(value, rule);
  const scaleMax = Math.max(50, (rule?.threshold ?? 38) * 1.3);
  if (rule) {
    return {
      level: high ? 'danger' : 'normal',
      statusLabel: high ? 'Vượt ngưỡng luật' : 'Đạt chuẩn luật',
      ruleCaption: `Theo luật: ${formatOp(rule.operator)} ${rule.threshold} °C`,
      progressRatio: clamp01(value / scaleMax),
    };
  }
  return {
    level: high ? 'danger' : value > 33 ? 'warning' : 'normal',
    statusLabel: high ? 'Nóng bất thường' : value > 33 ? 'Hơi cao' : 'Ổn định',
    ruleCaption: 'Mặc định: ≤ 38 °C',
    progressRatio: clamp01(value / scaleMax),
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

export function assessSoilMoisture(value: number, rule?: DynamicRuleThreshold): MetricAssessment {
  const violated = isSoilDry(value, rule);
  if (rule) {
    return {
      level: violated ? 'warning' : 'normal',
      statusLabel: violated ? 'Chạm ngưỡng luật' : 'Đủ ẩm theo luật',
      ruleCaption: `Theo luật: ${formatOp(rule.operator)} ${rule.threshold} %`,
      progressRatio: clamp01(value / 100),
    };
  }
  if (violated) {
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

export function assessPm25(value: number, rule?: DynamicRuleThreshold): MetricAssessment {
  const polluted = isAirPolluted(value, rule);
  const scaleMax = Math.max(300, (rule?.threshold ?? 150) * 1.5);
  if (rule) {
    return {
      level: polluted ? 'danger' : 'normal',
      statusLabel: polluted ? 'Vượt ngưỡng luật' : 'Trong chuẩn luật',
      ruleCaption: `Theo luật: ${formatOp(rule.operator)} ${rule.threshold} µg/m³`,
      progressRatio: clamp01(value / scaleMax),
    };
  }
  if (polluted) {
    return {
      level: 'danger',
      statusLabel: 'Ô nhiễm cao',
      ruleCaption: 'Mặc định: > 150 µg/m³',
      progressRatio: clamp01(value / scaleMax),
    };
  }
  if (isAirWarning(value)) {
    return {
      level: 'warning',
      statusLabel: 'Bụi tăng nhẹ',
      ruleCaption: 'Mặc định: > 150 µg/m³',
      progressRatio: clamp01(value / scaleMax),
    };
  }
  return {
    level: 'normal',
    statusLabel: 'Trong lành',
    ruleCaption: 'Mặc định: ≤ 150 µg/m³',
    progressRatio: clamp01(value / scaleMax),
  };
}

export function assessGasPpm(value: number, rule?: DynamicRuleThreshold): MetricAssessment {
  const danger = isGasDanger(value, rule);
  const scaleMax = Math.max(1000, (rule?.threshold ?? 600) * 1.4);
  if (rule) {
    return {
      level: danger ? 'danger' : 'normal',
      statusLabel: danger ? 'Vượt ngưỡng luật' : 'An toàn theo luật',
      ruleCaption: `Theo luật: ${formatOp(rule.operator)} ${rule.threshold} ppm`,
      progressRatio: clamp01(value / scaleMax),
    };
  }
  if (danger) {
    return {
      level: 'danger',
      statusLabel: 'Rò rỉ Gas / Khói',
      ruleCaption: 'Báo động > 600 ppm (hồi ≤ 450)',
      progressRatio: clamp01(value / scaleMax),
    };
  }
  if (isGasWarning(value)) {
    return {
      level: 'warning',
      statusLabel: 'Tăng nhẹ',
      ruleCaption: 'Báo động > 600 ppm (hồi ≤ 450)',
      progressRatio: clamp01(value / scaleMax),
    };
  }
  return {
    level: 'normal',
    statusLabel: 'An toàn',
    ruleCaption: 'Mặc định: ≤ 600 ppm',
    progressRatio: clamp01(value / scaleMax),
  };
}

export function assessUpsVoltage(value: number, rule?: DynamicRuleThreshold): MetricAssessment {
  const low = isUpsLow(value, rule);
  if (rule) {
    return {
      level: low ? 'danger' : 'normal',
      statusLabel: low ? 'Vi phạm ngưỡng luật' : 'Nguồn đạt luật',
      ruleCaption: `Theo luật: ${formatOp(rule.operator)} ${rule.threshold} V`,
      progressRatio: clamp01(value / 4.2),
    };
  }
  if (low) {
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
