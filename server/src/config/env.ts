import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  MQTT_BROKER_URL: z.string().min(1, 'MQTT_BROKER_URL is required'),
  MQTT_WS_URL: z
    .string()
    .default('wss://yfdc22a2.ala.asia-southeast1.emqxsl.com:8084/mqtt'),
  MQTT_BACKEND_USER: z.string().min(1, 'MQTT_BACKEND_USER is required'),
  MQTT_BACKEND_PASS: z.string().min(1, 'MQTT_BACKEND_PASS is required'),
  DEFAULT_DEVICE_CODE: z.string().default('ESP32_SH_01'),
  FIREBASE_PROJECT_ID: z.string().optional().default(''),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(''),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('[ENV] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
