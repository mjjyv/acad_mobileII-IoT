import { Queue, Worker, Job } from 'bullmq';
import { bullmqConnection } from '../config/redis';
import { prisma } from '../config/prisma';
import { getMessaging } from '../config/firebase';

export interface PushAlertPayload {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export const pushQueue = new Queue<PushAlertPayload>('push-notifications', {
  connection: bullmqConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

let pushWorker: Worker<PushAlertPayload> | null = null;

export function startPushWorker(): Worker<PushAlertPayload> {
  if (pushWorker) return pushWorker;

  pushWorker = new Worker<PushAlertPayload>(
    'push-notifications',
    async (job: Job<PushAlertPayload>) => {
      const { userId, title, body, data = {} } = job.data;
      const messaging = getMessaging();

      const activeTokens = await prisma.userFcmToken.findMany({
        where: { userId, isActive: true },
        select: { token: true },
      });

      if (activeTokens.length === 0) {
        console.log(`[PUSH] No active FCM tokens for user=${userId}; skipping`);
        return;
      }

      if (!messaging) {
        console.warn('[PUSH] Firebase Admin not configured; job skipped');
        return;
      }

      const batches = chunkArray(
        activeTokens.map((t) => t.token),
        500
      );

      for (const tokens of batches) {
        const response = await messaging.sendEachForMulticast({
          tokens,
          notification: { title, body },
          data: {
            ...data,
            timestamp: String(Math.floor(Date.now() / 1000)),
          },
          android: {
            priority: 'high',
            notification: {
              channelId: 'smarthome_critical_alerts',
              sound: 'default',
            },
          },
          apns: {
            headers: { 'apns-priority': '10' },
            payload: {
              aps: {
                sound: 'default',
                badge: 1,
              },
            },
          },
        });

        const invalidTokens: string[] = [];
        response.responses.forEach((res, idx) => {
          if (!res.success && res.error) {
            const code = res.error.code;
            if (
              code === 'messaging/registration-token-not-registered' ||
              code === 'messaging/invalid-registration-token'
            ) {
              invalidTokens.push(tokens[idx]);
            }
          }
        });

        if (invalidTokens.length > 0) {
          await prisma.userFcmToken.updateMany({
            where: { token: { in: invalidTokens } },
            data: { isActive: false },
          });
          console.log(`[PUSH] Pruned ${invalidTokens.length} invalid FCM token(s)`);
        }
      }
    },
    {
      connection: bullmqConnection,
      stalledInterval: 60000,
      drainDelay: 10,
    }
  );

  pushWorker.on('failed', (job, err) => {
    console.error(`[PUSH] Job ${job?.id} failed:`, err.message);
  });

  console.log('[PUSH] BullMQ worker started');
  return pushWorker;
}

export async function stopPushWorker(): Promise<void> {
  if (pushWorker) {
    await pushWorker.close();
    pushWorker = null;
  }
  await pushQueue.close();
}

export async function enqueuePushAlert(payload: PushAlertPayload): Promise<void> {
  await pushQueue.add('send-alert', payload);
}
