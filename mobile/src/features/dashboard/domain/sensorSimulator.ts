import type {
  ChartMetricKey,
  SecurityAlert,
  SensorHistoryPoint,
  SensorTelemetry,
} from './entities';

export interface ActiveSpike {
  metric: ChartMetricKey;
  targetValue: number;
  ticksRemaining: number;
  label: string;
  alertType: string;
  severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
}

export interface SimulationTickResult {
  telemetry: SensorTelemetry;
  relayState: boolean;
  activeSpike: ActiveSpike | null;
  newAlert: SecurityAlert | null;
  cooldownTicks: number;
}

interface MetricSimConfig {
  baseline: number;
  stepSize: number;
  pullRate: number;
  min: number;
  max: number;
  decimals: number;
}

const SIM_CONFIGS: Record<ChartMetricKey, MetricSimConfig> = {
  temperature: { baseline: 28.2, stepSize: 0.45, pullRate: 0.16, min: 18, max: 48, decimals: 1 },
  humidity: { baseline: 63, stepSize: 1.8, pullRate: 0.16, min: 20, max: 95, decimals: 0 },
  soilMoisture: { baseline: 54, stepSize: 2.2, pullRate: 0.14, min: 5, max: 98, decimals: 0 },
  gasPpm: { baseline: 245, stepSize: 18, pullRate: 0.18, min: 100, max: 990, decimals: 0 },
  pm25: { baseline: 44, stepSize: 7, pullRate: 0.16, min: 8, max: 450, decimals: 0 },
  upsVoltage: { baseline: 3.92, stepSize: 0.035, pullRate: 0.18, min: 2.6, max: 4.2, decimals: 2 },
  distanceCm: { baseline: 132, stepSize: 9, pullRate: 0.16, min: 8, max: 350, decimals: 0 },
};

interface SpikeScenario {
  metric: ChartMetricKey;
  label: string;
  alertType: string;
  severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  range: [number, number];
  durationTicks: number;
  buildMessage: (val: number) => string;
}

const SPIKE_SCENARIOS: SpikeScenario[] = [
  {
    metric: 'gasPpm',
    label: 'Rò rỉ Gas / Khói (MQ2)',
    alertType: 'GAS_LEAK',
    severity: 'CRITICAL',
    range: [690, 920],
    durationTicks: 4,
    buildMessage: (v) => `[Mô phỏng] Đột biến khí Gas MQ2 đạt ${Math.round(v)} ppm (> 600 ppm)!`,
  },
  {
    metric: 'pm25',
    label: 'Bụi mịn PM2.5 tăng vọt',
    alertType: 'HIGH_PM25',
    severity: 'HIGH',
    range: [185, 295],
    durationTicks: 4,
    buildMessage: (v) => `[Mô phỏng] Bụi mịn PM2.5 tăng đột biến lên ${Math.round(v)} µg/m³!`,
  },
  {
    metric: 'upsVoltage',
    label: 'Sụt áp nguồn dự phòng UPS',
    alertType: 'POWER_LOSS',
    severity: 'HIGH',
    range: [2.85, 3.16],
    durationTicks: 4,
    buildMessage: (v) => `[Mô phỏng] Nguồn dự phòng UPS tụt xuống ${v.toFixed(2)} V (< 3.30 V)!`,
  },
  {
    metric: 'soilMoisture',
    label: 'Đất khô nhanh (kích bơm Hysteresis)',
    alertType: 'SOIL_DRY',
    severity: 'MEDIUM',
    range: [17, 25],
    durationTicks: 4,
    buildMessage: (v) =>
      `[Mô phỏng] Độ ẩm đất giảm sâu còn ${Math.round(v)}% (< 30%), tự động bật Relay bơm.`,
  },
  {
    metric: 'temperature',
    label: 'Sốc nhiệt môi trường',
    alertType: 'HIGH_TEMP',
    severity: 'HIGH',
    range: [39.4, 43.2],
    durationTicks: 4,
    buildMessage: (v) => `[Mô phỏng] Nhiệt độ phòng tăng đột ngột lên ${v.toFixed(1)} °C (> 38 °C)!`,
  },
  {
    metric: 'distanceCm',
    label: 'Vật cản tiến sát vùng gần',
    alertType: 'PROXIMITY',
    severity: 'MEDIUM',
    range: [18, 38],
    durationTicks: 3,
    buildMessage: (v) =>
      `[Mô phỏng] Radar HC-SR04 ghi nhận vật thể ở khoảng cách ${Math.round(v)} cm (< 50 cm).`,
  },
];

function gaussianLikeNoise(): number {
  return Math.random() - Math.random();
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundTo(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

/**
 * Mean-Reverting Random Walk (discrete Ornstein-Uhlenbeck step):
 * pulls smoothly back toward `targetOverride` during a spike, otherwise toward `cfg.baseline`.
 */
function stepRandomWalk(
  current: number,
  metric: ChartMetricKey,
  targetOverride?: number
): number {
  const cfg = SIM_CONFIGS[metric];
  const anchor = targetOverride ?? cfg.baseline;
  const pull = targetOverride !== undefined ? 0.58 : cfg.pullRate;
  const jitter = cfg.stepSize * gaussianLikeNoise();
  const next = current + pull * (anchor - current) + jitter;
  return roundTo(clamp(next, cfg.min, cfg.max), cfg.decimals);
}

export function createBaselineTelemetry(): SensorTelemetry {
  return {
    temperature: SIM_CONFIGS.temperature.baseline,
    humidity: SIM_CONFIGS.humidity.baseline,
    pm25: SIM_CONFIGS.pm25.baseline,
    soilMoisture: SIM_CONFIGS.soilMoisture.baseline,
    distanceCm: SIM_CONFIGS.distanceCm.baseline,
    upsVoltage: SIM_CONFIGS.upsVoltage.baseline,
    gasPpm: SIM_CONFIGS.gasPpm.baseline,
    door1Open: false,
    door2Open: false,
    recordedAt: new Date().toISOString(),
  };
}

export function createSpikeEvent(forcedMetric?: ChartMetricKey): ActiveSpike {
  const pool = forcedMetric
    ? SPIKE_SCENARIOS.filter((s) => s.metric === forcedMetric)
    : SPIKE_SCENARIOS;
  const scenario = pool[Math.floor(Math.random() * pool.length)] ?? SPIKE_SCENARIOS[0];
  const [low, high] = scenario.range;
  const cfg = SIM_CONFIGS[scenario.metric];
  const targetValue = roundTo(low + Math.random() * (high - low), cfg.decimals);

  return {
    metric: scenario.metric,
    targetValue,
    ticksRemaining: scenario.durationTicks,
    label: scenario.label,
    alertType: scenario.alertType,
    severity: scenario.severity,
    message: scenario.buildMessage(targetValue),
  };
}

/**
 * Generates an initial smooth Random Walk warm-up sequence ending around `seed`
 * so hover sparklines immediately display natural micro-fluctuations rather than a flat line.
 */
export function generateSimulatedWarmupSeries(
  seed: SensorTelemetry | null,
  points = 20
): SensorHistoryPoint[] {
  const now = Date.now();
  let cursor = createBaselineTelemetry();

  if (seed) {
    cursor = {
      ...seed,
      gasPpm: seed.gasPpm > 600 ? SIM_CONFIGS.gasPpm.baseline : seed.gasPpm,
    };
  }

  const series: SensorHistoryPoint[] = [];
  for (let i = 0; i < points; i++) {
    cursor = {
      ...cursor,
      temperature: stepRandomWalk(cursor.temperature, 'temperature'),
      humidity: stepRandomWalk(cursor.humidity, 'humidity'),
      pm25: stepRandomWalk(cursor.pm25, 'pm25'),
      gasPpm: stepRandomWalk(cursor.gasPpm, 'gasPpm'),
      soilMoisture: stepRandomWalk(cursor.soilMoisture, 'soilMoisture'),
      upsVoltage: stepRandomWalk(cursor.upsVoltage, 'upsVoltage'),
      distanceCm: stepRandomWalk(cursor.distanceCm, 'distanceCm'),
      recordedAt: new Date(now - (points - 1 - i) * 2500).toISOString(),
    };
    series.push({
      id: `sim-init-${i}`,
      ...cursor,
    });
  }
  return series;
}

export function advanceSimulationTick(params: {
  currentTelemetry: SensorTelemetry | null;
  currentRelay: boolean;
  activeSpike: ActiveSpike | null;
  cooldownTicks: number;
  allowAutoSpikes: boolean;
}): SimulationTickResult {
  const base = params.currentTelemetry ?? createBaselineTelemetry();
  let nextSpike = params.activeSpike;
  let newAlert: SecurityAlert | null = null;
  let nextCooldown = Math.max(0, params.cooldownTicks - 1);

  if (nextSpike) {
    const remaining = nextSpike.ticksRemaining - 1;
    nextSpike = remaining > 0 ? { ...nextSpike, ticksRemaining: remaining } : null;
    if (!nextSpike) {
      nextCooldown = 4;
    }
  } else if (params.allowAutoSpikes && nextCooldown === 0 && Math.random() < 0.22) {
    nextSpike = createSpikeEvent();
    newAlert = {
      alertType: nextSpike.alertType,
      severity: nextSpike.severity,
      message: nextSpike.message,
      createdAt: new Date().toISOString(),
    };
  }

  const targetFor = (metric: ChartMetricKey) =>
    nextSpike && nextSpike.metric === metric ? nextSpike.targetValue : undefined;

  const nextSoil = stepRandomWalk(base.soilMoisture, 'soilMoisture', targetFor('soilMoisture'));
  let nextRelay = params.currentRelay;
  if (nextSoil < 30) nextRelay = true;
  else if (nextSoil >= 45) nextRelay = false;

  const nextTelemetry: SensorTelemetry = {
    temperature: stepRandomWalk(base.temperature, 'temperature', targetFor('temperature')),
    humidity: stepRandomWalk(base.humidity, 'humidity', targetFor('humidity')),
    pm25: stepRandomWalk(base.pm25, 'pm25', targetFor('pm25')),
    gasPpm: stepRandomWalk(base.gasPpm, 'gasPpm', targetFor('gasPpm')),
    soilMoisture: nextSoil,
    upsVoltage: stepRandomWalk(base.upsVoltage, 'upsVoltage', targetFor('upsVoltage')),
    distanceCm: stepRandomWalk(base.distanceCm, 'distanceCm', targetFor('distanceCm')),
    door1Open: base.door1Open,
    door2Open: base.door2Open,
    recordedAt: new Date().toISOString(),
  };

  return {
    telemetry: nextTelemetry,
    relayState: nextRelay,
    activeSpike: nextSpike,
    newAlert,
    cooldownTicks: nextCooldown,
  };
}
