import mqtt, { MqttClient } from 'mqtt';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { redisCache } from '../config/redis';
import { enqueuePushAlert } from '../queues/push.queue';
import { evaluateTelemetryRules, markEdgeTempAlertReceived } from './rule-engine.service';

const telemetrySchema = z.object({
  deviceCode: z.string().min(1),
  sensors: z.object({
    temperature: z.number(),
    humidity: z.number(),
    pm25: z.number().int(),
    soilMoisture: z.number().int(),
    distanceCm: z.number(),
    upsVoltage: z.number(),
    gasPpm: z.number().int().default(0),
  }),
  security: z.object({
    door1Open: z.boolean(),
    door2Open: z.boolean(),
    securityArmed: z.boolean(),
  }),
  light: z
    .object({
      on: z.boolean(),
      brightness: z.number().int().min(0).max(100),
      mode: z.enum(['WARM', 'NEUTRAL', 'COOL']).default('NEUTRAL'),
    })
    .optional(),
  relayState: z.boolean(),
  shadePercent: z.number().int().min(0).max(100).optional(),
});

const alertSchema = z.object({
  deviceCode: z.string().min(1),
  alertType: z.string().min(1),
  severity: z.string().default('HIGH'),
  message: z.string().min(1),
  source: z.string().optional(),
});

const keypadReqSchema = z.object({
  deviceCode: z.string().min(1),
  pinCode: z.string().regex(/^\d{4}$/),
});

const relayStateSchema = z.object({ relayState: z.boolean() });
const securityStateSchema = z.object({ securityArmed: z.boolean() });
const lightStateSchema = z.object({
  lightOn: z.boolean(),
  brightness: z.number().int().min(0).max(100),
  mode: z.enum(['WARM', 'NEUTRAL', 'COOL']).default('NEUTRAL'),
});
const shadeStateSchema = z.object({
  shadePercent: z.number().int().min(0).max(100),
});

class MqttService {
  private client: MqttClient | null = null;
  private connected = false;

  start(): void {
    if (this.client) return;

    this.client = mqtt.connect(env.MQTT_BROKER_URL, {
      clientId: `backend_${process.pid}_${Math.random().toString(16).slice(2, 6)}`,
      username: env.MQTT_BACKEND_USER,
      password: env.MQTT_BACKEND_PASS,
      reconnectPeriod: 3000,
      keepalive: 30,
      clean: true,
    });

    this.client.on('connect', () => {
      this.connected = true;
      console.log(`[MQTT] Connected to ${env.MQTT_BROKER_URL}`);
      const topics = [
        'smarthome/+/status',
        'smarthome/+/telemetry',
        'smarthome/+/alerts',
        'smarthome/+/state/+',
        'smarthome/+/keypad/request',
      ];
      this.client?.subscribe(topics, { qos: 1 }, (err) => {
        if (err) {
          console.error('[MQTT] Subscribe error:', err.message);
        } else {
          console.log('[MQTT] Subscribed to device topics (QoS 1)');
        }
      });
    });

    this.client.on('reconnect', () => {
      console.log('[MQTT] Reconnecting...');
    });

    this.client.on('close', () => {
      this.connected = false;
    });

    this.client.on('error', (err) => {
      console.error('[MQTT] Error:', err.message);
    });

    this.client.on('message', (topic, payloadBuffer) => {
      void this.handleMessage(topic, payloadBuffer.toString('utf8'));
    });
  }

  async stop(): Promise<void> {
    if (!this.client) return;
    await new Promise<void>((resolve) => {
      this.client?.end(false, {}, () => resolve());
    });
    this.client = null;
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  publishCommand = (
    deviceCode: string,
    subtopic:
      | 'cmd/relay'
      | 'cmd/security'
      | 'cmd/light'
      | 'cmd/shade'
      | 'keypad/response'
      | 'alerts',
    payload: Record<string, unknown>
  ): void => {
    if (!this.client || !this.connected) {
      console.warn(`[MQTT] Cannot publish to ${deviceCode}/${subtopic}: disconnected`);
      return;
    }
    const topic = `smarthome/${deviceCode}/${subtopic}`;
    this.client.publish(topic, JSON.stringify(payload), { qos: 1, retain: false });
  };

  private async handleMessage(topic: string, rawPayload: string): Promise<void> {
    const parts = topic.split('/');
    if (parts.length < 3 || parts[0] !== 'smarthome') return;

    const deviceCode = parts[1];
    const subtopic = parts.slice(2).join('/');

    try {
      if (subtopic === 'status') {
        const isOnline = rawPayload.trim() === 'online';
        await prisma.device.updateMany({
          where: { deviceCode },
          data: { isOnline, lastSeenAt: new Date() },
        });
        await redisCache.del(`device:${deviceCode}:latest`);
        return;
      }

      let json: unknown;
      try {
        json = JSON.parse(rawPayload);
      } catch {
        console.warn(`[MQTT] Invalid JSON on ${topic}`);
        return;
      }

      const device = await prisma.device.findUnique({ where: { deviceCode } });
      if (!device) {
        console.warn(`[MQTT] Unknown device ${deviceCode}`);
        return;
      }

      if (subtopic === 'telemetry') {
        const parsed = telemetrySchema.safeParse(json);
        if (!parsed.success) return;
        const { sensors, security, light, relayState, shadePercent } = parsed.data;

        const [log, updatedDevice] = await prisma.$transaction([
          prisma.sensorLog.create({
            data: {
              deviceId: device.id,
              temperature: sensors.temperature,
              humidity: sensors.humidity,
              pm25: sensors.pm25,
              soilMoisture: sensors.soilMoisture,
              distanceCm: sensors.distanceCm,
              upsVoltage: sensors.upsVoltage,
              gasPpm: sensors.gasPpm,
              door1Open: security.door1Open,
              door2Open: security.door2Open,
            },
          }),
          prisma.device.update({
            where: { id: device.id },
            data: {
              isOnline: true,
              relayState,
              securityArmed: security.securityArmed,
              ...(light
                ? {
                    lightOn: light.on,
                    lightBrightness: light.brightness,
                    lightMode: light.mode,
                  }
                : {}),
              ...(shadePercent !== undefined ? { shadePercent } : {}),
              lastSeenAt: new Date(),
            },
          }),
        ]);

        const latestSnapshot = {
          deviceCode,
          isOnline: true,
          relayState,
          securityArmed: security.securityArmed,
          light: {
            on: updatedDevice.lightOn,
            brightness: updatedDevice.lightBrightness,
            mode: updatedDevice.lightMode,
          },
          shadePercent: updatedDevice.shadePercent,
          lastSeenAt: updatedDevice.lastSeenAt?.toISOString() ?? log.recordedAt.toISOString(),
          sensors,
          security,
          recordedAt: log.recordedAt.toISOString(),
        };
        await redisCache.set(`device:${deviceCode}:latest`, JSON.stringify(latestSnapshot), 'EX', 300);

        await evaluateTelemetryRules(
          updatedDevice,
          sensors,
          this.publishCommand,
          security.securityArmed && (security.door1Open || security.door2Open)
        );
        return;
      }

      if (subtopic === 'alerts') {
        const parsed = alertSchema.safeParse(json);
        if (!parsed.success) return;
        const { alertType, severity, message, source } = parsed.data;
        if (source === 'server' || alertType === 'RULE_TRIGGERED') {
          return;
        }
        if (alertType === 'HIGH_TEMP') {
          await markEdgeTempAlertReceived(device.id);
        }

        const accessLog = await prisma.accessLog.create({
          data: {
            deviceId: device.id,
            eventType: alertType,
            isSuccess: false,
            description: message,
          },
        });

        await enqueuePushAlert({
          userId: device.userId,
          title: `[CẢNH BÁO ${severity}] ${deviceCode}`,
          body: message,
          data: {
            alertType,
            severity,
            message,
            channelId: 'safety_critical',
            deviceCode,
            alertId: accessLog.id.toString(),
            createdAt: accessLog.createdAt.toISOString(),
            screen: 'AlertDetail',
          },
        });
        return;
      }

      if (subtopic === 'state/relay') {
        const parsed = relayStateSchema.safeParse(json);
        if (!parsed.success) return;
        await prisma.device.update({
          where: { id: device.id },
          data: { relayState: parsed.data.relayState, lastSeenAt: new Date() },
        });
        await redisCache.del(`device:${deviceCode}:latest`);
        return;
      }

      if (subtopic === 'state/security') {
        const parsed = securityStateSchema.safeParse(json);
        if (!parsed.success) return;
        await prisma.device.update({
          where: { id: device.id },
          data: { securityArmed: parsed.data.securityArmed, lastSeenAt: new Date() },
        });
        await redisCache.del(`device:${deviceCode}:latest`);
        return;
      }

      if (subtopic === 'state/light') {
        const parsed = lightStateSchema.safeParse(json);
        if (!parsed.success) return;
        await prisma.device.update({
          where: { id: device.id },
          data: {
            lightOn: parsed.data.lightOn,
            lightBrightness: parsed.data.brightness,
            lightMode: parsed.data.mode,
            lastSeenAt: new Date(),
          },
        });
        await redisCache.del(`device:${deviceCode}:latest`);
        return;
      }

      if (subtopic === 'state/shade') {
        const parsed = shadeStateSchema.safeParse(json);
        if (!parsed.success) return;
        await prisma.device.update({
          where: { id: device.id },
          data: {
            shadePercent: parsed.data.shadePercent,
            lastSeenAt: new Date(),
          },
        });
        await redisCache.del(`device:${deviceCode}:latest`);
        return;
      }

      if (subtopic === 'keypad/request') {
        const parsed = keypadReqSchema.safeParse(json);
        if (!parsed.success) {
          this.publishCommand(deviceCode, 'keypad/response', {
            authenticated: false,
            locked: false,
            message: 'INVALID PIN FORMAT',
          });
          return;
        }

        const isValid = await bcrypt.compare(parsed.data.pinCode, device.keypadPinHash);
        const failKey = `keypad:fail:${deviceCode}`;

        if (isValid) {
          await redisCache.del(failKey);
          await prisma.$transaction([
            prisma.accessLog.create({
              data: {
                deviceId: device.id,
                eventType: 'KEYPAD_UNLOCK',
                isSuccess: true,
                description: 'Mở khóa cửa thành công bằng Keypad 3x4',
              },
            }),
            prisma.device.update({
              where: { id: device.id },
              data: { securityArmed: false, relayState: true },
            }),
          ]);

          await redisCache.del(`device:${deviceCode}:latest`);

          this.publishCommand(deviceCode, 'keypad/response', {
            authenticated: true,
            locked: false,
            message: 'ACCESS GRANTED',
          });
        } else {
          const failCount = await redisCache.incr(failKey);
          await redisCache.expire(failKey, 300);

          const isLocked = failCount >= 3;
          const accessLog = await prisma.accessLog.create({
            data: {
              deviceId: device.id,
              eventType: 'KEYPAD_FAIL',
              isSuccess: false,
              description: isLocked
                ? 'Nhập sai mã PIN Keypad 3 lần liên tiếp — Đã khóa 30s!'
                : `Nhập sai mã PIN Keypad (lần ${failCount}/3)`,
            },
          });

          if (isLocked) {
            await redisCache.del(failKey);
            const keypadAlertBody = `Thiết bị ${deviceCode} bị nhập sai mã PIN 3 lần liên tiếp và đã khóa 30s.`;
            await enqueuePushAlert({
              userId: device.userId,
              title: '[CẢNH BÁO AN NINH] Dò mã PIN Keypad!',
              body: keypadAlertBody,
              data: {
                alertType: 'KEYPAD_FAIL',
                severity: 'CRITICAL',
                message: keypadAlertBody,
                channelId: 'safety_critical',
                deviceCode,
                alertId: accessLog.id.toString(),
                createdAt: accessLog.createdAt.toISOString(),
                screen: 'AlertDetail',
              },
            });
          }

          this.publishCommand(deviceCode, 'keypad/response', {
            authenticated: false,
            locked: isLocked,
            message: isLocked ? 'LOCKED 30S' : 'WRONG PIN',
          });
        }
      }
    } catch (err) {
      console.error(`[MQTT] Failed processing ${topic}:`, err);
    }
  }
}

export const mqttService = new MqttService();
