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

function isExpoPushToken(token: string): boolean {
  return token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[');
}

async function dispatchExpoPushBatch(
  tokens: string[],
  title: string,
  body: string,
  data: Record<string, string>,
  channelId: string
): Promise<string[]> {
  const invalidTokens: string[] = [];
  const messages = tokens.map((to) => ({
    to,
    title,
    body,
    data,
    sound: 'default',
    priority: 'high',
    channelId,
  }));

  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    if (!res.ok) {
      console.warn(`[PUSH-EXPO] HTTP ${res.status} from exp.host`);
      return invalidTokens;
    }

    const parsed = (await res.json()) as {
      data?: { status?: string; details?: { error?: string } }[];
    };
    parsed.data?.forEach((ticket, idx) => {
      if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
        invalidTokens.push(tokens[idx]);
      }
    });
  } catch (err) {
    console.warn(
      '[PUSH-EXPO] Delivery error:',
      err instanceof Error ? err.message : String(err)
    );
  }

  return invalidTokens;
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
        console.log(`[PUSH] No active device tokens for user=${userId}; skipping`);
        return;
      }

      const channelId = data.channelId || 'safety_critical';
      const enrichedData = {
        ...data,
        timestamp: String(Math.floor(Date.now() / 1000)),
      };

      const expoTokens = activeTokens.map((t) => t.token).filter(isExpoPushToken);
      const nativeTokens = activeTokens.map((t) => t.token).filter((t) => !isExpoPushToken(t));
      const invalidTokens: string[] = [];

      for (const batch of chunkArray(expoTokens, 100)) {
        const bad = await dispatchExpoPushBatch(batch, title, body, enrichedData, channelId);
        invalidTokens.push(...bad);
      }

      if (nativeTokens.length > 0 && messaging) {
        for (const tokens of chunkArray(nativeTokens, 500)) {
          const response = await messaging.sendEachForMulticast({
            tokens,
            notification: { title, body },
            data: enrichedData,
            android: {
              priority: 'high',
              notification: {
                channelId,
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
        }
      } else if (nativeTokens.length > 0 && !messaging) {
        console.warn('[PUSH] Native FCM tokens found but Firebase Admin not configured');
      }

      if (invalidTokens.length > 0) {
        await prisma.userFcmToken.updateMany({
          where: { token: { in: invalidTokens } },
          data: { isActive: false },
        });
        console.log(`[PUSH] Pruned ${invalidTokens.length} invalid token(s)`);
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

  console.log('[PUSH] BullMQ worker started (Expo Push + Firebase FCM)');
  return pushWorker;
}

export async function enqueuePushAlert(payload: PushAlertPayload): Promise<void> {
  await pushQueue.add('alert', payload);
}

export async function stopPushWorker(): Promise<void> {
  if (pushWorker) {
    await pushWorker.close();
    pushWorker = null;
  }
}
