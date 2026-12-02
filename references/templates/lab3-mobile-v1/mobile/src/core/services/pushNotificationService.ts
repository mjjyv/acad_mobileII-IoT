import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { apiClient } from '../network/apiClient';
import { navigateToAlertDetail } from '../../navigation/navigationRef';

export const CRITICAL_CHANNEL_ID = 'smarthome_critical_alerts';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export interface PushListenersCleanup {
  remove: () => void;
}

function handleNotificationData(
  rawData: Record<string, unknown> | undefined,
  fallbackTitle?: string | null,
  fallbackBody?: string | null
) {
  const alertType = String(rawData?.alertType || fallbackTitle || 'SECURITY_ALERT');
  const severity = String(rawData?.severity || 'HIGH');
  const message = String(
    rawData?.message || fallbackBody || 'Phát hiện sự kiện an ninh hoặc môi trường bất thường.'
  );
  const createdAt = String(rawData?.createdAt || new Date().toISOString());
  const deviceCode = String(rawData?.deviceCode || 'ESP32_SH_01');

  navigateToAlertDetail({
    alertType,
    severity,
    message,
    createdAt,
    deviceCode,
  });
}

export async function configureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CRITICAL_CHANNEL_ID, {
    name: 'Cảnh báo An ninh & Khẩn cấp',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 300, 200, 300],
    lightColor: '#EF4444',
    sound: 'default',
  });
}

export async function registerDevicePushToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  try {
    await configureAndroidNotificationChannel();

    if (!Device.isDevice) {
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    // Lấy native device push token (FCM/APNs) nếu chạy Dev Build; fallback Expo token
    let tokenValue: string | null = null;
    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      tokenValue = String(deviceToken.data);
    } catch {
      const expoToken = await Notifications.getExpoPushTokenAsync();
      tokenValue = expoToken.data;
    }

    if (tokenValue && tokenValue.length >= 10) {
      await apiClient.post('/notifications/token', {
        token: tokenValue,
        platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
      });
    }
    return tokenValue;
  } catch {
    return null;
  }
}

export async function unregisterDevicePushToken(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await apiClient.delete('/notifications/token', { data: { token } });
  } catch {
    // Bỏ qua lỗi mạng khi logout
  }
}

export function setupThreeStatePushListeners(
  onForegroundAlert?: (title: string, body: string) => void
): PushListenersCleanup {
  if (Platform.OS === 'web') {
    return { remove: () => {} };
  }

  // 1. Foreground: app đang mở
  const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
    const title = notification.request.content.title || 'Cảnh báo SmartHome';
    const body = notification.request.content.body || '';
    onForegroundAlert?.(title, body);
  });

  // 2. Background: người dùng chạm vào thông báo để mở app
  const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
    const content = response.notification.request.content;
    handleNotificationData(
      content.data as Record<string, unknown> | undefined,
      content.title,
      content.body
    );
  });

  // 3. Terminated (Killed): kiểm tra thông báo đã khởi chạy app từ trạng thái tắt hẳn
  void Notifications.getLastNotificationResponseAsync().then((lastResponse) => {
    if (!lastResponse) return;
    const content = lastResponse.notification.request.content;
    setTimeout(() => {
      handleNotificationData(
        content.data as Record<string, unknown> | undefined,
        content.title,
        content.body
      );
    }, 400);
  });

  return {
    remove: () => {
      receivedSub.remove();
      responseSub.remove();
    },
  };
}

export async function triggerLocalTestAlert(deviceCode: string): Promise<void> {
  if (Platform.OS === 'web') {
    navigateToAlertDetail({
      alertType: 'INTRUSION_DETECTED',
      severity: 'CRITICAL',
      message: 'Cảnh báo thử nghiệm Push Notification + Deep Link (Web Preview).',
      deviceCode,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  await configureAndroidNotificationChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🚨 Cảnh báo Khẩn cấp SmartHome',
      body: `Phát hiện bất thường tại ${deviceCode} — chạm để xem chi tiết.`,
      data: {
        alertType: 'INTRUSION_DETECTED',
        severity: 'CRITICAL',
        message: 'Cảnh báo thử nghiệm 3 trạng thái Push Notification + Deep Link.',
        deviceCode,
        createdAt: new Date().toISOString(),
      },
      ...(Platform.OS === 'android' ? { channelId: CRITICAL_CHANNEL_ID } : {}),
    },
    trigger: null,
  });
}
