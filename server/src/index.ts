import { env } from './config/env';
import { prisma } from './config/prisma';
import { redisCache } from './config/redis';
import { getMessaging } from './config/firebase';
import { createApp } from './app';
import { mqttService } from './services/mqtt.service';
import { startPushWorker, stopPushWorker } from './queues/push.queue';

async function bootstrap() {
  getMessaging();
  startPushWorker();
  mqttService.start();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[SERVER] Listening on http://localhost:${env.PORT}`);
    console.log(`[SWAGGER] Docs at http://localhost:${env.PORT}/api-docs`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[SERVER] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await mqttService.stop();
      await stopPushWorker();
      await redisCache.quit();
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[SERVER] Bootstrap error:', err);
  process.exit(1);
});
