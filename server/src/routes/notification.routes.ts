import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth.middleware';

export const notificationRouter = Router();

const tokenSchema = z.object({
  token: z.string().min(10),
  platform: z.enum(['ANDROID', 'IOS']).default('ANDROID'),
});

notificationRouter.post('/token', requireAuth, async (req, res, next) => {
  try {
    const { token, platform } = tokenSchema.parse(req.body);
    const userId = req.user!.userId;

    await prisma.userFcmToken.upsert({
      where: { token },
      update: { userId, platform, isActive: true },
      create: { userId, token, platform, isActive: true },
    });

    res.json({ status: 'registered', platform });
  } catch (err) {
    next(err);
  }
});

notificationRouter.delete('/token', requireAuth, async (req, res, next) => {
  try {
    const bodySchema = z.object({ token: z.string().min(10) });
    const { token } = bodySchema.parse(req.body);
    const userId = req.user!.userId;

    await prisma.userFcmToken.updateMany({
      where: { userId, token },
      data: { isActive: false },
    });

    res.json({ status: 'deactivated' });
  } catch (err) {
    next(err);
  }
});
