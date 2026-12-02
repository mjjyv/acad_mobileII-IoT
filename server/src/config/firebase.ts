import admin from 'firebase-admin';
import { env } from './env';

let initialized = false;

export function getMessaging(): admin.messaging.Messaging | null {
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    return null;
  }

  if (!initialized && admin.apps.length === 0) {
    const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
    initialized = true;
    console.log('[FIREBASE] Admin SDK initialized');
  }

  return admin.apps.length > 0 ? admin.messaging() : null;
}
