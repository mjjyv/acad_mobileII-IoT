import { Device } from '@prisma/client';
import { prisma } from '../config/prisma';
import { redisCache } from '../config/redis';
import { enqueuePushAlert } from '../queues/push.queue';

export interface TelemetrySensorsInput {
  temperature: number;
  humidity: number;
  pm25: number;
  soilMoisture: number;
  distanceCm: number;
  upsVoltage: number;
  gasPpm?: number;
}

type PublishCommandFn = (
  deviceCode: string,
  subtopic: 'cmd/relay' | 'cmd/security' | 'cmd/light' | 'cmd/shade',
  payload: Record<string, unknown>
) => void;

function getMetricValue(sensors: TelemetrySensorsInput, metric: string): number | null {
  switch (metric) {
    case 'pm25':
      return sensors.pm25;
    case 'soil_moisture':
      return sensors.soilMoisture;
    case 'temperature':
      return sensors.temperature;
    case 'ups_voltage':
      return sensors.upsVoltage;
    case 'gas_ppm':
      return sensors.gasPpm ?? null;
    default:
      return null;
  }
}

function matchesCondition(value: number, operator: string, threshold: number): boolean {
  switch (operator) {
    case 'GT':
      return value > threshold;
    case 'LT':
      return value < threshold;
    case 'EQ':
      return Math.abs(value - threshold) < 0.001;
    default:
      return false;
  }
}

export async function evaluateTelemetryRules(
  device: Device,
  sensors: TelemetrySensorsInput,
  publishCommand: PublishCommandFn
): Promise<void> {
  const rules = await prisma.automationRule.findMany({
    where: { deviceId: device.id, isActive: true },
  });

  for (const rule of rules) {
    const val = getMetricValue(sensors, rule.metric);
    if (val === null || !matchesCondition(val, rule.operator, rule.thresholdValue)) {
      continue;
    }

    const cooldownKey = `rule:cooldown:${rule.id}`;
    const inCooldown = await redisCache.get(cooldownKey);
    if (inCooldown) {
      continue;
    }

    await redisCache.set(cooldownKey, '1', 'EX', 60);

    if (rule.actionType === 'PUSH_ALERT') {
      await enqueuePushAlert({
        userId: device.userId,
        title: `[CẢNH BÁO TỰ ĐỘNG] ${device.deviceCode}`,
        body: `Chỉ số ${rule.metric} = ${val} vi phạm ngưỡng (${rule.operator} ${rule.thresholdValue}).`,
        data: {
          alertType: 'RULE_TRIGGERED',
          deviceCode: device.deviceCode,
          metric: rule.metric,
          screen: 'AlertDetail',
        },
      });
    } else if (rule.actionType === 'RELAY_ON' && !device.relayState) {
      publishCommand(device.deviceCode, 'cmd/relay', {
        relayState: true,
        manualOverride: false,
      });
    } else if (rule.actionType === 'RELAY_OFF' && device.relayState) {
      publishCommand(device.deviceCode, 'cmd/relay', {
        relayState: false,
        manualOverride: false,
      });
    }
  }
}
