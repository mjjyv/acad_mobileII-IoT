import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Admin123!', 10);
  const keypadPinHash = await bcrypt.hash('2580', 10);

  const user = await prisma.user.upsert({
    where: { email: 'admin@smarthome.local' },
    update: {},
    create: {
      email: 'admin@smarthome.local',
      passwordHash,
      fullName: 'SmartHome Owner',
    },
  });

  const device = await prisma.device.upsert({
    where: { deviceCode: process.env.DEFAULT_DEVICE_CODE || 'ESP32_SH_01' },
    update: {},
    create: {
      userId: user.id,
      deviceCode: process.env.DEFAULT_DEVICE_CODE || 'ESP32_SH_01',
      mqttUsername: 'esp32_sh_01',
      keypadPinHash,
      relayState: false,
      securityArmed: true,
      isOnline: false,
    },
  });

  const existingRulesCount = await prisma.automationRule.count({
    where: { deviceId: device.id },
  });

  if (existingRulesCount === 0) {
    await prisma.automationRule.createMany({
      data: [
        {
          deviceId: device.id,
          metric: 'pm25',
          operator: 'GT',
          thresholdValue: 150,
          actionType: 'PUSH_ALERT',
          isActive: true,
        },
        {
          deviceId: device.id,
          metric: 'ups_voltage',
          operator: 'LT',
          thresholdValue: 3.3,
          actionType: 'PUSH_ALERT',
          isActive: true,
        },
        {
          deviceId: device.id,
          metric: 'soil_moisture',
          operator: 'LT',
          thresholdValue: 30,
          actionType: 'RELAY_ON',
          isActive: true,
        },
        {
          deviceId: device.id,
          metric: 'gas_ppm',
          operator: 'GT',
          thresholdValue: 600,
          actionType: 'PUSH_ALERT',
          isActive: true,
        },
      ],
    });
  } else {
    const hasGasRule = await prisma.automationRule.findFirst({
      where: { deviceId: device.id, metric: 'gas_ppm' },
    });
    if (!hasGasRule) {
      await prisma.automationRule.create({
        data: {
          deviceId: device.id,
          metric: 'gas_ppm',
          operator: 'GT',
          thresholdValue: 600,
          actionType: 'PUSH_ALERT',
          isActive: true,
        },
      });
    }
  }

  const totalRules = await prisma.automationRule.count({ where: { deviceId: device.id } });
  console.log(
    `[SEED] Ready: user=${user.email}, device=${device.deviceCode}, rules=${totalRules}`
  );
}

main()
  .catch((err) => {
    console.error('[SEED] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
