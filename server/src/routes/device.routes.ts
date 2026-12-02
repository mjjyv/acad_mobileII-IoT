import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { redisCache } from '../config/redis';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { mqttService } from '../services/mqtt.service';

export const deviceRouter = Router();

deviceRouter.use(requireAuth);

async function getOwnedDevice(deviceCode: string, userId: string) {
  const device = await prisma.device.findFirst({
    where: { deviceCode, userId },
  });
  if (!device) {
    throw new AppError(404, `Device ${deviceCode} not found`);
  }
  return device;
}

deviceRouter.get('/devices/:code/latest', async (req, res, next) => {
  try {
    const code = req.params.code;
    const device = await getOwnedDevice(code, req.user!.userId);

    const cached = await redisCache.get(`device:${code}:latest`);
    if (cached) {
      res.json(JSON.parse(cached));
      return;
    }

    const latestLog = await prisma.sensorLog.findFirst({
      where: { deviceId: device.id },
      orderBy: { recordedAt: 'desc' },
    });

    res.json({
      deviceCode: device.deviceCode,
      isOnline: device.isOnline,
      relayState: device.relayState,
      securityArmed: device.securityArmed,
      lastSeenAt: device.lastSeenAt?.toISOString() ?? null,
      sensors: latestLog
        ? {
            temperature: latestLog.temperature,
            humidity: latestLog.humidity,
            pm25: latestLog.pm25,
            soilMoisture: latestLog.soilMoisture,
            distanceCm: latestLog.distanceCm,
            upsVoltage: latestLog.upsVoltage,
          }
        : null,
      security: latestLog
        ? {
            door1Open: latestLog.door1Open,
            door2Open: latestLog.door2Open,
            securityArmed: device.securityArmed,
          }
        : null,
      recordedAt: latestLog?.recordedAt.toISOString() ?? null,
    });
  } catch (err) {
    next(err);
  }
});

const historyQuerySchema = z.object({
  deviceCode: z.string().min(1).default(env.DEFAULT_DEVICE_CODE),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

deviceRouter.get('/sensors/history', async (req, res, next) => {
  try {
    const { deviceCode, from, to, limit } = historyQuerySchema.parse(req.query);
    const device = await getOwnedDevice(deviceCode, req.user!.userId);

    const logs = await prisma.sensorLog.findMany({
      where: {
        deviceId: device.id,
        recordedAt: {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(to) } : {}),
        },
      },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });

    res.json({
      deviceCode: device.deviceCode,
      count: logs.length,
      items: logs.map((l) => ({
        id: l.id.toString(),
        temperature: l.temperature,
        humidity: l.humidity,
        pm25: l.pm25,
        soilMoisture: l.soilMoisture,
        distanceCm: l.distanceCm,
        upsVoltage: l.upsVoltage,
        door1Open: l.door1Open,
        door2Open: l.door2Open,
        recordedAt: l.recordedAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

deviceRouter.get('/devices/:code/access-logs', async (req, res, next) => {
  try {
    const limitSchema = z.coerce.number().int().min(1).max(200).default(50);
    const limit = limitSchema.parse(req.query.limit ?? 50);
    const device = await getOwnedDevice(req.params.code, req.user!.userId);

    const logs = await prisma.accessLog.findMany({
      where: { deviceId: device.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    res.json({
      deviceCode: device.deviceCode,
      count: logs.length,
      items: logs.map((l) => ({
        id: l.id.toString(),
        eventType: l.eventType,
        isSuccess: l.isSuccess,
        description: l.description,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

const controlSchema = z
  .object({
    relayState: z.boolean().optional(),
    manualOverride: z.boolean().optional(),
    securityArmed: z.boolean().optional(),
  })
  .refine(
    (data) => data.relayState !== undefined || data.securityArmed !== undefined,
    { message: 'At least one of relayState or securityArmed must be provided' }
  );

deviceRouter.post('/devices/:code/control', async (req, res, next) => {
  try {
    const body = controlSchema.parse(req.body);
    const device = await getOwnedDevice(req.params.code, req.user!.userId);

    if (body.relayState !== undefined) {
      mqttService.publishCommand(device.deviceCode, 'cmd/relay', {
        relayState: body.relayState,
        manualOverride: body.manualOverride ?? true,
      });
    }

    if (body.securityArmed !== undefined) {
      mqttService.publishCommand(device.deviceCode, 'cmd/security', {
        securityArmed: body.securityArmed,
      });
    }

    const updated = await prisma.device.update({
      where: { id: device.id },
      data: {
        ...(body.relayState !== undefined ? { relayState: body.relayState } : {}),
        ...(body.securityArmed !== undefined ? { securityArmed: body.securityArmed } : {}),
      },
    });

    await prisma.accessLog.create({
      data: {
        deviceId: device.id,
        eventType: 'REMOTE_CTRL',
        isSuccess: true,
        description: `Điều khiển từ xa: relay=${updated.relayState}, armed=${updated.securityArmed}`,
      },
    });

    await redisCache.del(`device:${device.deviceCode}:latest`);

    res.json({
      deviceCode: updated.deviceCode,
      updatedState: {
        relayState: updated.relayState,
        securityArmed: updated.securityArmed,
      },
      syncStatus: mqttService.isConnected() ? 'PUBLISHED_TO_BROKER' : 'BROKER_DISCONNECTED',
    });
  } catch (err) {
    next(err);
  }
});

const sceneParamSchema = z.enum(['HOME', 'AWAY', 'NIGHT']);

const SCENE_PRESETS = {
  HOME: {
    label: 'Về nhà',
    relayState: true,
    manualOverride: true,
    securityArmed: false,
  },
  AWAY: {
    label: 'Ra ngoài',
    relayState: false,
    manualOverride: false,
    securityArmed: true,
  },
  NIGHT: {
    label: 'Ban đêm',
    relayState: false,
    manualOverride: true,
    securityArmed: true,
  },
} as const;

deviceRouter.post('/devices/:code/scenes/:sceneId', async (req, res, next) => {
  try {
    const parsedScene = sceneParamSchema.safeParse(req.params.sceneId.toUpperCase());
    if (!parsedScene.success) {
      throw new AppError(400, 'Invalid sceneId. Allowed values: HOME, AWAY, NIGHT');
    }

    const sceneId = parsedScene.data;
    const preset = SCENE_PRESETS[sceneId];
    const device = await getOwnedDevice(req.params.code, req.user!.userId);

    mqttService.publishCommand(device.deviceCode, 'cmd/relay', {
      relayState: preset.relayState,
      manualOverride: preset.manualOverride,
    });
    mqttService.publishCommand(device.deviceCode, 'cmd/security', {
      securityArmed: preset.securityArmed,
    });

    const [updated] = await prisma.$transaction([
      prisma.device.update({
        where: { id: device.id },
        data: {
          relayState: preset.relayState,
          securityArmed: preset.securityArmed,
        },
      }),
      prisma.accessLog.create({
        data: {
          deviceId: device.id,
          eventType: 'SCENE_RUN',
          isSuccess: true,
          description: `Kích hoạt kịch bản "${preset.label}" (${sceneId}): relay=${preset.relayState}, armed=${preset.securityArmed}`,
        },
      }),
    ]);

    await redisCache.del(`device:${device.deviceCode}:latest`);

    res.json({
      deviceCode: updated.deviceCode,
      sceneId,
      updatedState: {
        relayState: updated.relayState,
        securityArmed: updated.securityArmed,
      },
      syncStatus: mqttService.isConnected() ? 'PUBLISHED_TO_BROKER' : 'BROKER_DISCONNECTED',
    });
  } catch (err) {
    next(err);
  }
});

const ruleSchema = z.object({
  metric: z.enum(['pm25', 'soil_moisture', 'temperature', 'ups_voltage']),
  operator: z.enum(['GT', 'LT', 'EQ']),
  thresholdValue: z.number(),
  actionType: z.enum(['RELAY_ON', 'RELAY_OFF', 'PUSH_ALERT']),
  isActive: z.boolean().default(true),
});

deviceRouter.get('/devices/:code/rules', async (req, res, next) => {
  try {
    const device = await getOwnedDevice(req.params.code, req.user!.userId);
    const rules = await prisma.automationRule.findMany({
      where: { deviceId: device.id },
    });
    res.json({ deviceCode: device.deviceCode, items: rules });
  } catch (err) {
    next(err);
  }
});

deviceRouter.post('/devices/:code/rules', async (req, res, next) => {
  try {
    const body = ruleSchema.parse(req.body);
    const device = await getOwnedDevice(req.params.code, req.user!.userId);
    const rule = await prisma.automationRule.create({
      data: { deviceId: device.id, ...body },
    });
    res.status(201).json(rule);
  } catch (err) {
    next(err);
  }
});

deviceRouter.put('/devices/:code/rules/:ruleId', async (req, res, next) => {
  try {
    const body = ruleSchema.partial().parse(req.body);
    const device = await getOwnedDevice(req.params.code, req.user!.userId);

    const existing = await prisma.automationRule.findFirst({
      where: { id: req.params.ruleId, deviceId: device.id },
    });
    if (!existing) {
      throw new AppError(404, 'Rule not found');
    }

    const updated = await prisma.automationRule.update({
      where: { id: existing.id },
      data: body,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

deviceRouter.delete('/devices/:code/rules/:ruleId', async (req, res, next) => {
  try {
    const device = await getOwnedDevice(req.params.code, req.user!.userId);
    const existing = await prisma.automationRule.findFirst({
      where: { id: req.params.ruleId, deviceId: device.id },
    });
    if (!existing) {
      throw new AppError(404, 'Rule not found');
    }

    await prisma.automationRule.delete({
      where: { id: existing.id },
    });

    res.json({ deleted: true, id: existing.id });
  } catch (err) {
    next(err);
  }
});

const updatePinSchema = z.object({
  pinCode: z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits'),
});

deviceRouter.put('/devices/:code/pin', async (req, res, next) => {
  try {
    const { pinCode } = updatePinSchema.parse(req.body);
    const device = await getOwnedDevice(req.params.code, req.user!.userId);
    const keypadPinHash = await bcrypt.hash(pinCode, 10);

    await prisma.$transaction([
      prisma.device.update({
        where: { id: device.id },
        data: { keypadPinHash },
      }),
      prisma.accessLog.create({
        data: {
          deviceId: device.id,
          eventType: 'REMOTE_CTRL',
          isSuccess: true,
          description: 'Cập nhật mã PIN Keypad 3x4 từ xa',
        },
      }),
    ]);

    res.json({ deviceCode: device.deviceCode, status: 'pin_updated' });
  } catch (err) {
    next(err);
  }
});
