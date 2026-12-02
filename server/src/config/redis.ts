import Redis, { RedisOptions } from 'ioredis';
import { env } from './env';

function buildRedisOptions(): RedisOptions {
  const url = new URL(env.REDIS_URL);
  const useTls = url.protocol === 'rediss:';

  return {
    host: url.hostname,
    port: Number(url.port || (useTls ? 6379 : 6379)),
    username: url.username ? decodeURIComponent(url.username) : undefined,
    password: url.password ? decodeURIComponent(url.password) : undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    ...(useTls ? { tls: {} } : {}),
  };
}

export const bullmqConnection: RedisOptions = buildRedisOptions();

export const redisCache = new Redis(buildRedisOptions());

redisCache.on('connect', () => {
  console.log('[REDIS] Connected');
});

redisCache.on('error', (err) => {
  console.error('[REDIS] Error:', err.message);
});
