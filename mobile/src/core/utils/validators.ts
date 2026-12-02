import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Mã PIN Keypad 3x4 phải gồm đúng 4 chữ số');

export const brokerConfigSchema = z.object({
  apiBaseUrl: z
    .string()
    .trim()
    .url('API Base URL không hợp lệ')
    .refine((v) => v.startsWith('http://') || v.startsWith('https://'), {
      message: 'API URL phải bắt đầu bằng http:// hoặc https://',
    }),
  wsUrl: z
    .string()
    .trim()
    .refine((v) => v.startsWith('wss://') || v.startsWith('ws://'), {
      message: 'MQTT URL phải bắt đầu bằng wss:// (khuyên dùng) hoặc ws://',
    }),
  username: z.string().trim().min(1, 'Thiếu MQTT username'),
});

export const ruleThresholdSchema = z
  .object({
    metric: z.enum(['pm25', 'soil_moisture', 'temperature', 'ups_voltage', 'gas_ppm']),
    operator: z.enum(['GT', 'LT', 'EQ']),
    thresholdValue: z.number(),
    actionType: z.enum(['RELAY_ON', 'RELAY_OFF', 'PUSH_ALERT']),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const limits: Record<typeof data.metric, [number, number]> = {
      pm25: [0, 500],
      soil_moisture: [0, 100],
      temperature: [-20, 80],
      ups_voltage: [0, 24],
      gas_ppm: [0, 1000],
    };
    const [min, max] = limits[data.metric];
    if (data.thresholdValue < min || data.thresholdValue > max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Ngưỡng ${data.metric} phải nằm trong khoảng [${min}..${max}]`,
        path: ['thresholdValue'],
      });
    }
  });

export const lightModeSchema = z.enum(['WARM', 'NEUTRAL', 'COOL']);

export const mqttTelemetrySchema = z.object({
  deviceCode: z.string().min(1),
  sensors: z.object({
    temperature: z.number(),
    humidity: z.number(),
    pm25: z.number(),
    soilMoisture: z.number(),
    distanceCm: z.number(),
    upsVoltage: z.number(),
    gasPpm: z.number().default(0),
  }),
  security: z.object({
    door1Open: z.boolean(),
    door2Open: z.boolean(),
    securityArmed: z.boolean(),
  }),
  light: z
    .object({
      on: z.boolean(),
      brightness: z.number().min(0).max(100),
      mode: lightModeSchema.default('NEUTRAL'),
    })
    .optional(),
  relayState: z.boolean(),
  shadePercent: z.number().min(0).max(100).optional(),
});

export const mqttAlertSchema = z.object({
  deviceCode: z.string().min(1),
  alertType: z.string().min(1),
  severity: z.string().default('HIGH'),
  message: z.string().min(1),
});

export const mqttRelayStateSchema = z.object({
  relayState: z.boolean(),
});

export const mqttSecurityStateSchema = z.object({
  securityArmed: z.boolean(),
});

export const mqttLightStateSchema = z.object({
  lightOn: z.boolean(),
  brightness: z.number().min(0).max(100),
  mode: lightModeSchema.default('NEUTRAL'),
});

export const mqttShadeStateSchema = z.object({
  shadePercent: z.number().min(0).max(100),
});
