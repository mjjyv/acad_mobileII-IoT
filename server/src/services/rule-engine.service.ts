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
  subtopic: 'cmd/relay' | 'cmd/security' | 'cmd/light' | 'cmd/shade' | 'alerts',
  payload: Record<string, unknown>
) => void;

const METRIC_META: Record<
  string,
  { label: string; unit: string; severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' }
> = {
  gas_ppm: { label: 'Khí Gas / Khói (MQ2)', unit: 'ppm', severity: 'CRITICAL' },
  ups_voltage: { label: 'Nguồn dự phòng UPS', unit: 'V', severity: 'CRITICAL' },
  pm25: { label: 'Bụi mịn PM2.5', unit: 'µg/m³', severity: 'HIGH' },
  temperature: { label: 'Nhiệt độ phòng', unit: '°C', severity: 'HIGH' },
  soil_moisture: { label: 'Độ ẩm đất', unit: '%', severity: 'MEDIUM' },
};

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

function operatorSymbol(operator: string): string {
  if (operator === 'GT') return '>';
  if (operator === 'LT') return '<';
  return '=';
}

const TEMP_SAFETY_ALERT_THRESHOLD = 38;
const TEMP_SAFETY_RECOVER_THRESHOLD = 34;

export async function clearRuleEvaluationCache(ruleId: string): Promise<void> {
  await Promise.all([
    redisCache.del(`rule:cooldown:${ruleId}`),
    redisCache.del(`rule:state:${ruleId}`),
  ]);
}

export async function markEdgeTempAlertReceived(deviceId: string): Promise<void> {
  await Promise.all([
    redisCache.set(`safety:temp:state:${deviceId}`, '1', 'EX', 300),
    redisCache.set(`safety:temp:cooldown:${deviceId}`, '1', 'EX', 60),
  ]);
}

/**
 * Evaluates all active rules right after a rule is created/updated so a user
 * lowering a threshold below the current sensor reading sees immediate feedback.
 */
export async function evaluateLatestSnapshotForDevice(
  device: Device,
  publishCommand: PublishCommandFn
): Promise<void> {
  if (!device.isOnline) return;

  const latest = await prisma.sensorLog.findFirst({
    where: { deviceId: device.id },
    orderBy: { recordedAt: 'desc' },
  });
  if (!latest) return;

  await evaluateTelemetryRules(
    device,
    {
      temperature: latest.temperature,
      humidity: latest.humidity,
      pm25: latest.pm25,
      soilMoisture: latest.soilMoisture,
      distanceCm: latest.distanceCm,
      upsVoltage: latest.upsVoltage,
      gasPpm: latest.gasPpm,
    },
    publishCommand
  );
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
    if (val === null) continue;

    const stateKey = `rule:state:${rule.id}`;
    const cooldownKey = `rule:cooldown:${rule.id}`;

    if (!matchesCondition(val, rule.operator, rule.thresholdValue)) {
      // Phục hồi trạng thái Normal ngay khi cảm biến quay về ngưỡng an toàn
      await redisCache.del(stateKey);
      continue;
    }

    const inCooldown = await redisCache.get(cooldownKey);
    if (inCooldown) {
      continue;
    }

    const meta = METRIC_META[rule.metric] ?? {
      label: rule.metric,
      unit: '',
      severity: 'HIGH' as const,
    };
    const channelId =
      meta.severity === 'CRITICAL' || meta.severity === 'HIGH'
        ? 'safety_critical'
        : 'rule_warning';

    await Promise.all([
      redisCache.set(cooldownKey, '1', 'EX', 60),
      redisCache.set(stateKey, 'TRIGGERED', 'EX', 300),
    ]);

    const bodyText = `${meta.label} đạt ${val} ${meta.unit} (vi phạm luật ${operatorSymbol(rule.operator)} ${rule.thresholdValue} ${meta.unit}).`;

    if (rule.actionType === 'PUSH_ALERT') {
      const accessLog = await prisma.accessLog.create({
        data: {
          deviceId: device.id,
          eventType: 'RULE_TRIGGERED',
          isSuccess: false,
          description: bodyText,
        },
      });

      publishCommand(device.deviceCode, 'alerts', {
        deviceCode: device.deviceCode,
        alertType: 'RULE_TRIGGERED',
        severity: meta.severity,
        message: bodyText,
        source: 'server',
      });

      await enqueuePushAlert({
        userId: device.userId,
        title: `[CẢNH BÁO LUẬT · ${meta.severity}] ${device.deviceCode}`,
        body: bodyText,
        data: {
          alertType: 'RULE_TRIGGERED',
          severity: meta.severity,
          message: bodyText,
          channelId,
          deviceCode: device.deviceCode,
          metric: rule.metric,
          alertId: accessLog.id.toString(),
          createdAt: accessLog.createdAt.toISOString(),
          screen: 'AlertDetail',
        },
      });
    } else if (rule.actionType === 'RELAY_ON' && !device.relayState) {
      publishCommand(device.deviceCode, 'cmd/relay', {
        relayState: true,
        manualOverride: false,
      });
      if (rule.metric === 'soil_moisture') {
        await redisCache.set(`pump:auto_on:${device.id}`, '1', 'EX', 3600);
      }
      await prisma.accessLog.create({
        data: {
          deviceId: device.id,
          eventType: 'RULE_TRIGGERED',
          isSuccess: true,
          description: `${bodyText} → Tự động BẬT Relay tải.`,
        },
      });
    } else if (rule.actionType === 'RELAY_OFF' && device.relayState) {
      publishCommand(device.deviceCode, 'cmd/relay', {
        relayState: false,
        manualOverride: false,
      });
      await redisCache.del(`pump:auto_on:${device.id}`);
      await prisma.accessLog.create({
        data: {
          deviceId: device.id,
          eventType: 'RULE_TRIGGERED',
          isSuccess: true,
          description: `${bodyText} → Tự động TẮT Relay tải.`,
        },
      });
    }
  }

  // Hysteresis tự động tắt Bơm tưới / Relay khi độ ẩm đất >= 45%
  const hasCustomSoilOffRule = rules.some(
    (r) => r.metric === 'soil_moisture' && r.actionType === 'RELAY_OFF'
  );
  if (!hasCustomSoilOffRule && sensors.soilMoisture >= 45 && device.relayState && !device.securityArmed) {
    const prevSoilRaw = await redisCache.get(`soil:last:${device.id}`);
    const prevSoil = prevSoilRaw !== null ? Number(prevSoilRaw) : null;
    const autoPumpWasOn = Boolean(await redisCache.get(`pump:auto_on:${device.id}`));
    const crossedWet = prevSoil !== null && prevSoil < 45;

    if (autoPumpWasOn || crossedWet) {
      publishCommand(device.deviceCode, 'cmd/relay', {
        relayState: false,
        manualOverride: false,
      });
      await Promise.all([
        redisCache.del(`pump:auto_on:${device.id}`),
        prisma.device.update({
          where: { id: device.id },
          data: { relayState: false },
        }),
        redisCache.del(`device:${device.deviceCode}:latest`),
        prisma.accessLog.create({
          data: {
            deviceId: device.id,
            eventType: 'RULE_TRIGGERED',
            isSuccess: true,
            description: `Độ ẩm đất đạt ${sensors.soilMoisture}% (≥ 45%) → Tự động TẮT Bơm tưới / Relay.`,
          },
        }),
      ]);
    }
  }
  await redisCache.set(`soil:last:${device.id}`, String(sensors.soilMoisture), 'EX', 1800);

  // Fallback cảnh báo an toàn mặc định cho Nhiệt độ phòng (> 38 °C) nếu chưa có luật người dùng
  const hasCustomTempRule = rules.some((r) => r.metric === 'temperature');
  if (!hasCustomTempRule) {
    const tempStateKey = `safety:temp:state:${device.id}`;
    const tempCooldownKey = `safety:temp:cooldown:${device.id}`;

    if (sensors.temperature <= TEMP_SAFETY_RECOVER_THRESHOLD) {
      await redisCache.del(tempStateKey);
    } else if (sensors.temperature > TEMP_SAFETY_ALERT_THRESHOLD) {
      const alreadyActive = await redisCache.get(tempStateKey);
      if (!alreadyActive) {
        const acquired = await redisCache.set(tempCooldownKey, '1', 'EX', 60, 'NX');
        if (acquired === 'OK') {
          await redisCache.set(tempStateKey, '1', 'EX', 300);
          const message = `Nhiệt độ phòng đạt ${sensors.temperature.toFixed(1)} °C (> ${TEMP_SAFETY_ALERT_THRESHOLD} °C)!`;
          const accessLog = await prisma.accessLog.create({
            data: {
              deviceId: device.id,
              eventType: 'HIGH_TEMP',
              isSuccess: false,
              description: message,
            },
          });

          publishCommand(device.deviceCode, 'alerts', {
            deviceCode: device.deviceCode,
            alertType: 'HIGH_TEMP',
            severity: 'HIGH',
            message,
            source: 'server',
          });

          await enqueuePushAlert({
            userId: device.userId,
            title: `[NHIỆT ĐỘ · HIGH] ${device.deviceCode}`,
            body: message,
            data: {
              alertType: 'HIGH_TEMP',
              severity: 'HIGH',
              message,
              channelId: 'safety_critical',
              deviceCode: device.deviceCode,
              metric: 'temperature',
              alertId: accessLog.id.toString(),
              createdAt: accessLog.createdAt.toISOString(),
              screen: 'AlertDetail',
            },
          });
        }
      }
    }
  }
}
